/**
 * Carry over what `merge-legacy-portfolio.ts` left behind.
 *
 * Run with:
 *   npx tsx scripts/backfill-legacy-fields.ts [--dry-run]
 *
 * The merge was written from a field list taken off one sample document, and
 * the sample happened to be one of the thin ones. The richer legacy records
 * also carry `technologies`, `services`, `solution`, `tags`, `year` and an
 * explicit `thumbnail` — and `results`, which the merge read as `result`,
 * singular, so every one of them came across empty.
 *
 * Yudenko is the case that shows the cost: Next.js, GSAP and Tailwind, a
 * stated problem and solution, and three results including a page-load figure.
 * All of it was sitting in a collection the admin no longer links to.
 *
 * Additive, like the merge: only blank fields are filled, so anything edited
 * by hand since survives. The legacy collection is still never written to.
 *
 * What is deliberately not reconstructed is `stack`. A flat list of
 * technologies does not say which is the frontend and which is the database,
 * and a knowledge base that guesses is worse than one that is blank — these
 * are finished client sites, and nobody will be debugging them at 2am.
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

const blank = (v: unknown) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

async function run() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) throw new Error('Missing Firebase Admin credentials');
  if (!getApps().length) initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });

  const db = getFirestore();
  const [projects, legacy] = await Promise.all([
    db.collection('projects').get(),
    db.collection('portfolio').get(),
  ]);

  const byId = new Map(legacy.docs.map(d => [d.id, d.data()]));
  let touched = 0;

  for (const doc of projects.docs) {
    const p = doc.data();
    const source = p.legacyId ? byId.get(p.legacyId) : undefined;
    if (!source) continue;

    const portfolio = { ...(p.portfolio ?? {}) };
    const filled: string[] = [];

    const put = (key: string, value: unknown) => {
      if (blank(value) || !blank(portfolio[key])) return;
      portfolio[key] = value;
      filled.push(key);
    };

    put('technologies', source.technologies);
    put('services', source.services);
    put('solution', source.solution);
    put('results', source.results);
    put('year', source.year);
    // The merge used images[0]. An explicit thumbnail is the one somebody
    // chose, and for several of these it is not the first image.
    if (!blank(source.thumbnail) && portfolio.thumbnail !== source.thumbnail) {
      portfolio.thumbnail = source.thumbnail;
      filled.push('thumbnail');
    }

    const update: Record<string, unknown> = {};
    if (filled.length) update.portfolio = portfolio;
    if (blank(p.tags) && !blank(source.tags)) { update.tags = source.tags; filled.push('tags'); }
    if (blank(p.essence) && !blank(source.fullDescription)) {
      update.essence = source.fullDescription;
      filled.push('essence');
    }

    if (!filled.length) { console.log(`  ${String(p.name).padEnd(16)} — уже полный`); continue; }

    console.log(`  ${String(p.name).padEnd(16)} ${filled.join(', ')}`);
    touched++;
    if (!dryRun) {
      await doc.ref.update({ ...update, updatedAt: Timestamp.now(), updatedBy: 'backfill-legacy-fields' });
    }
  }

  console.log(`\n  дополнено проектов: ${touched}`);
  console.log('  коллекция portfolio не изменялась.');
  if (dryRun) console.log('  (--dry-run: ничего не записано)');
}

run()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e.message);
    process.exit(1);
  });
