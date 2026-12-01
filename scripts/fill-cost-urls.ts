/**
 * Put a "where to check it" link on every cost and registration line.
 *
 * Run with:
 *   npx tsx scripts/fill-cost-urls.ts [--dry-run]
 *
 * A cost section answers "what does this project cost" and then strands you:
 * fifteen of our thirty-six lines have no amount at all, and filling one in
 * means remembering which of eight consoles owns it and hunting for the
 * billing page inside it. The link is the part that makes the section usable
 * rather than decorative.
 *
 * Matching is by provider first and item text second, because `provider` is
 * the field that actually says whose bill it is — "Vercel" is a provider on
 * four projects and the item text is different every time. Lines that already
 * carry a url are left alone: a hand-written one is more specific than
 * anything a rule can derive, and overwriting it would silently lose the only
 * thing somebody bothered to type.
 *
 * Deliberately not guessed: team- and project-scoped URLs. Vercel's billing
 * page lives under a team slug we do not store, so this writes the account
 * dashboard that lists the projects rather than a link that 404s. A link to
 * the right page one click away beats a confident link to nowhere.
 *
 * Environment variables required:
 * - Firebase Admin credentials (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)
 */

import 'dotenv/config';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env.local') });

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const dryRun = process.argv.includes('--dry-run');

/** provider (lowercased, matched as a prefix) → where that bill is read. */
const BY_PROVIDER: Array<[string, string]> = [
  ['vercel', 'https://vercel.com/dashboard'],
  ['anthropic', 'https://console.anthropic.com/settings/billing'],
  ['openai', 'https://platform.openai.com/settings/organization/billing/overview'],
  ['neon', 'https://console.neon.tech/app/billing'],
  ['render', 'https://dashboard.render.com/billing'],
  ['name.com', 'https://www.name.com/account/domain'],
  ['apple', 'https://developer.apple.com/account'],
  ['okta', 'https://manage.auth0.com/dashboard'],
  ['auth0', 'https://manage.auth0.com/dashboard'],
  ['sendgrid', 'https://app.sendgrid.com/settings/billing'],
  ['ocr.space', 'https://ocr.space/ocrapi'],
];

/**
 * Google is five different consoles depending on what the line is for, so it
 * cannot be resolved from the provider alone. Checked before `BY_PROVIDER`.
 */
const BY_ITEM: Array<[RegExp, string]> = [
  [/chrome web store/i, 'https://chrome.google.com/webstore/devconsole'],
  [/google books/i, 'https://console.cloud.google.com/apis/api/books.googleapis.com/metrics'],
  [/maps|directions/i, 'https://console.cloud.google.com/billing'],
  [/recaptcha/i, 'https://console.cloud.google.com/security/recaptcha'],
  [/weatherkit|apple maps/i, 'https://developer.apple.com/account/resources/services'],
  [/firebase|firestore|cloud functions/i, 'https://console.firebase.google.com/'],
];

function urlFor(item: string, provider?: string): string | null {
  for (const [re, url] of BY_ITEM) if (re.test(item)) return url;
  const p = (provider ?? '').toLowerCase();
  if (!p) return null;
  for (const [prefix, url] of BY_PROVIDER) if (p.startsWith(prefix)) return url;
  return null;
}

async function run() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) throw new Error('Missing Firebase Admin credentials');
  if (!getApps().length) initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });

  const db = getFirestore();
  const snapshot = await db.collection('projects').orderBy('key').get();

  let filled = 0;
  let kept = 0;
  let unmatched = 0;

  for (const doc of snapshot.docs) {
    const data = doc.data() as {
      key?: string;
      costs?: Array<{ item: string; provider?: string; url?: string }>;
      registrations?: Array<{ name: string; registrar?: string; url?: string }>;
    };

    const costs = (data.costs ?? []).map(c => {
      if (c.url) { kept++; return c; }
      const url = urlFor(c.item, c.provider);
      if (!url) { unmatched++; console.log(`  ? ${data.key}: ${c.item} (${c.provider ?? 'без провайдера'})`); return c; }
      filled++;
      return { ...c, url };
    });

    const registrations = (data.registrations ?? []).map(r => {
      if (r.url) { kept++; return r; }
      const url = urlFor(r.name, r.registrar);
      if (!url) { unmatched++; return r; }
      filled++;
      return { ...r, url };
    });

    const changed =
      JSON.stringify(costs) !== JSON.stringify(data.costs ?? []) ||
      JSON.stringify(registrations) !== JSON.stringify(data.registrations ?? []);
    if (!changed) continue;

    console.log(`  ${data.key}: ${costs.filter(c => c.url).length}/${costs.length} строк со ссылкой`);
    if (!dryRun) {
      // Only these two fields. The merge scripts have taught us that a whole
      // document written back is a whole document that can be lost.
      await doc.ref.update({
        costs,
        registrations,
        updatedAt: Timestamp.now(),
        updatedBy: 'fill-cost-urls',
      });
    }
  }

  console.log(`\n  проставлено ${filled}, оставлено как было ${kept}, не опознано ${unmatched}`);
  if (dryRun) console.log('  (--dry-run: ничего не записано)');
}

run()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e.message);
    process.exit(1);
  });
