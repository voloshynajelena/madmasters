/**
 * Read each project's brand colour out of its own logo.
 *
 * Run with:
 *   npx tsx scripts/sample-brand-colours.ts [--dry-run]
 *
 * The dashboard tiles need a colour per project, and the honest source is the
 * mark itself: whatever a logo is mostly made of *is* the brand colour, and
 * picking one by eye means ten small guesses that drift from the products.
 *
 * Sampled rather than parsed, because half the logos are PNG and half are
 * SVG; a browser renders both. Each is drawn at 64×64 on a transparent
 * canvas and the pixels are counted in coarse buckets.
 *
 * What is deliberately ignored:
 * - transparent and near-transparent pixels, which are the padding
 * - greys, which are the background of an app icon rather than its mark —
 *   without this the answer for a white-on-colour logo is "white"
 * - anything darker than mid-grey, which is the plate an icon sits on;
 *   at a lower cutoff Librora's answer was the navy behind its green mark
 *
 * The score is frequency × saturation, so a large pale wash loses to a
 * smaller saturated mark. A logo with no saturated pixel at all keeps a
 * neutral slate instead, which is the right answer for a monochrome mark.
 *
 * Environment variables required:
 * - Firebase Admin credentials (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)
 */

import 'dotenv/config';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

dotenv.config({ path: path.join(__dirname, '../.env.local') });

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { chromium } from 'playwright';

const dryRun = process.argv.includes('--dry-run');
const PUBLIC_DIR = path.join(__dirname, '../public');
const NEUTRAL = '#334155';

/**
 * The sampling runs inside a page that does it to itself.
 *
 * Passing a function to `page.evaluate` goes through tsx first, and what
 * arrives in the browser carries an esbuild `__name` call that does not exist
 * there; passing it as a string ran into Playwright returning undefined for an
 * async arrow in a template literal. A page that reads its own `<img>` tags
 * and writes the answer into the DOM has neither problem, and it is easier to
 * open by hand when a colour looks wrong.
 */
function samplerHtml(files: { key: string; src: string }[]): string {
  return `<!doctype html><meta charset="utf-8"><body>
${files.map(f => `<img id="${f.key}" src="${f.src}">`).join('\n')}
<pre id="out"></pre>
<script>
function sample(img) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  // Fit, do not fill: stretching a wide mark changes which colour dominates.
  const nw = img.naturalWidth || size, nh = img.naturalHeight || size;
  const scale = Math.min(size / nw, size / nh);
  const w = nw * scale, h = nh * scale;
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);

  const d = ctx.getImageData(0, 0, size, size).data;
  const buckets = new Map();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    if (sat < 0.25) continue;   // grey: an icon's backing, not its mark
    // 100, not 40. A dark navy backing like #1e293b is saturated enough to
    // pass the saturation test and numerous enough to win on frequency, which
    // is how Librora's answer came back as the plate behind its green mark
    // rather than the mark. A brand colour people would name is never this dark.
    if (max < 100) continue;
    if (min > 225) continue;    // near-white, same
    const key = (r >> 4) + ',' + (g >> 4) + ',' + (b >> 4);
    const prev = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0, sat: 0 };
    buckets.set(key, { n: prev.n + 1, r: prev.r + r, g: prev.g + g, b: prev.b + b, sat: prev.sat + sat });
  }
  let best = null, bestScore = 0;
  for (const v of buckets.values()) {
    // Frequency times mean saturation: a large pale wash loses to a smaller
    // saturated mark.
    const score = v.n * (v.sat / v.n);
    if (score > bestScore) { bestScore = score; best = v; }
  }
  if (!best) return null;
  const hex = n => Math.round(n / best.n).toString(16).padStart(2, '0');
  return '#' + hex(best.r) + hex(best.g) + hex(best.b);
}

(async () => {
  const out = {};
  for (const img of document.querySelectorAll('img')) {
    try {
      if (!img.complete) await new Promise(r => { img.onload = r; img.onerror = r; });
      out[img.id] = sample(img);
    } catch (e) { out[img.id] = null; }
  }
  document.getElementById('out').textContent = JSON.stringify(out);
})();
</script></body>`;
}

async function run() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) throw new Error('Missing Firebase Admin credentials');
  if (!getApps().length) initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });

  const db = getFirestore();
  const snapshot = await db.collection('projects').where('showOnDashboard', '==', true).get();

  const targets: { key: string; doc: FirebaseFirestore.QueryDocumentSnapshot; name: string }[] = [];
  const files: { key: string; src: string }[] = [];

  for (const doc of snapshot.docs) {
    const data = doc.data();
    const name = String(data.name ?? data.key);
    const thumb: string | undefined = data.portfolio?.thumbnail;
    if (!thumb?.startsWith('/')) { console.log(`  ${name.padEnd(16)} — нет логотипа, пропуск`); continue; }
    const file = path.join(PUBLIC_DIR, thumb);
    if (!fs.existsSync(file)) { console.log(`  ${name.padEnd(16)} — файла нет: ${thumb}`); continue; }
    // Ids are used as DOM ids, and a Firestore id is already safe for that.
    targets.push({ key: doc.id, doc, name });
    files.push({ key: doc.id, src: 'file://' + file });
  }

  const htmlPath = path.join(PUBLIC_DIR, '..', '.brand-sampler.html');
  fs.writeFileSync(htmlPath, samplerHtml(files), 'utf8');

  // Local files are read over file://, so the canvas would be tainted and
  // getImageData would throw without this flag.
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.goto('file://' + htmlPath);
  await page.waitForFunction('document.getElementById("out").textContent.length > 0', null, { timeout: 20_000 });
  const result = JSON.parse(await page.textContent('#out') ?? '{}') as Record<string, string | null>;
  await browser.close();
  fs.unlinkSync(htmlPath);

  for (const t of targets) {
    const colour = result[t.key] ?? null;
    const value = colour ?? NEUTRAL;
    console.log(`  ${t.name.padEnd(16)} ${value}${colour ? '' : '  (нейтральный: насыщенного цвета в марке нет)'}`);
    if (!dryRun) {
      await t.doc.ref.update({ brandColor: value, updatedAt: Timestamp.now(), updatedBy: 'sample-brand-colours' });
    }
  }

  if (dryRun) console.log('\n  (--dry-run: ничего не записано)');
}

run()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e.message);
    process.exit(1);
  });
