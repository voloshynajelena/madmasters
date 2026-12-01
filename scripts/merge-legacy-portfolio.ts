/**
 * Bring the legacy `portfolio` collection into the projects knowledge base.
 *
 * Run with:
 *   npx tsx scripts/merge-legacy-portfolio.ts [--dry-run]
 *
 * There were two lists describing the same kind of thing. `projects` is the
 * one a human maintains and the one the public site already prefers —
 * `public-projects.ts` reads it first and treats `portfolio` as a fallback for
 * whatever has not been moved. What had not been moved was fifteen client
 * sites from the agency years, all hidden, reachable only through a menu item
 * that existed solely for them.
 *
 * This creates a project record for each of those fifteen so that one list
 * rules. It is deliberately additive:
 *
 * - The `portfolio` collection is never written to and never deleted. If this
 *   turns out wrong, the originals are exactly where they were.
 * - A legacy item whose slug or name already matches a project is skipped
 *   rather than merged. Litrlly and Litrlly Kids are both lists' entries
 *   already, and overwriting the maintained record with the legacy one is how
 *   Litrlly ended up described as a reading companion once before.
 * - Nothing is published. Everything arrives `published: false`, whatever the
 *   legacy `hidden` flag said, because a migration that makes pages appear on
 *   a live site is a migration nobody can run calmly. Publishing is a decision
 *   made per project afterwards.
 *
 * `migratedFrom` and `originalId` are carried over, and `legacyId` records
 * which document this came from, so the two can always be matched up again.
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

/** Lowercase, punctuation-free, so "J.O.C.A.S.T.A." and "jocasta" collide. */
const norm = (s: string) => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

const slugify = (s: string) =>
  (s ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** The empty shells the admin form and the public mapper both expect to find. */
const EMPTY_STACK = {
  frontend: { name: '' },
  backend: { name: '' },
  database: { name: '' },
  hosting: { name: '' },
  auth: { name: '' },
};

const EMPTY_INSTRUCTIONS = {
  localSetupMd: '',
  deployMd: '',
  testingMd: '',
  runbookMd: '',
  knownIssuesMd: '',
};

async function run() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) throw new Error('Missing Firebase Admin credentials');
  if (!getApps().length) initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });

  const db = getFirestore();
  const [legacySnap, projectSnap] = await Promise.all([
    db.collection('portfolio').get(),
    db.collection('projects').get(),
  ]);

  // Match on every identifier a project might be known by, because the legacy
  // rows predate the `key` convention entirely.
  const taken = new Set<string>();
  for (const doc of projectSnap.docs) {
    const p = doc.data();
    for (const v of [p.key, p.name, p.portfolio?.slug]) if (v) taken.add(norm(String(v)));
  }

  const now = Timestamp.now();
  let created = 0;
  let skipped = 0;

  for (const doc of legacySnap.docs) {
    const l = doc.data();
    const name: string = l.name ?? doc.id;
    const slug: string = l.slug || slugify(name);

    if (taken.has(norm(name)) || taken.has(norm(slug))) {
      console.log(`  пропуск  ${name} — уже в КБ`);
      skipped++;
      continue;
    }

    const key = slug || slugify(name);
    if (!key) {
      console.log(`  пропуск  ${doc.id} — не из чего сделать ключ`);
      skipped++;
      continue;
    }

    const project = {
      key,
      name,
      // These are finished client work from the agency years, not things being
      // maintained. Saying "active" about all fifteen would be a lie that
      // every status filter then repeats.
      status: 'completed',
      type: 'client',
      client: l.client ?? '',
      oneLiner: (l.description ?? '').slice(0, 200),
      essence: l.fullDescription ?? l.description ?? '',
      tags: [],
      team: [],
      stack: EMPTY_STACK,
      environments: [],
      links: l.liveUrl ? [{ type: 'WEBSITE', label: 'Live site', url: l.liveUrl }] : [],
      instructions: EMPTY_INSTRUCTIONS,
      operations: { pii: 'unknown' },
      portfolio: {
        // Never published by a migration. See the note at the top.
        published: false,
        hidden: true,
        slug,
        categories: l.category ? [l.category] : [],
        thumbnail: l.images?.[0] ?? '',
        images: l.images ?? [],
        industry: l.industry ?? '',
        liveUrl: l.liveUrl ?? '',
        fullDescription: l.fullDescription ?? l.description ?? '',
        challenge: l.challenge ?? '',
        results: l.result ? [l.result] : [],
        order: l.order ?? 0,
      },
      // Where this came from, so the two records can always be matched again.
      legacyId: doc.id,
      migratedFrom: l.migratedFrom ?? 'portfolio',
      originalId: l.originalId ?? doc.id,
      createdAt: l.createdAt ?? now,
      updatedAt: now,
      updatedBy: 'merge-legacy-portfolio',
    };

    console.log(`  создать  ${name.padEnd(20)} key=${key}  изображений: ${(l.images ?? []).length}`);
    if (!dryRun) await db.collection('projects').add(project);
    taken.add(norm(name));
    taken.add(norm(slug));
    created++;
  }

  console.log(`\n  создано ${created}, пропущено ${skipped}, всего в legacy ${legacySnap.size}`);
  console.log('  коллекция portfolio не изменялась.');
  if (dryRun) console.log('  (--dry-run: ничего не записано)');
}

run()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e.message);
    process.exit(1);
  });
