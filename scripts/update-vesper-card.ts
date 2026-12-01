/**
 * Give Vesper a portfolio card that says what it solves.
 *
 * Run with:
 *   npx tsx scripts/update-vesper-card.ts [--dry-run]
 *
 * It was already on the public site — nine projects are served from
 * `/api/portfolio` and Vesper was the ninth — with an empty `challenge`, an
 * empty `solution` and a `fullDescription` claiming "twelve commits in, the
 * shape is still being decided". The repository is at twenty-seven commits
 * and five of its six phases are built, so the card was describing a project
 * that no longer exists.
 *
 * Everything written here comes from Vesper's own README and docs/ENCRYPTION
 * — the parameters especially, because "encrypted in the browser" is the
 * claim a reader will test and a wrong Argon2id figure is worse than none.
 *
 * Nothing personal goes in. The card describes the shape of the system and
 * the engineering, never its contents: this is the one project whose data is
 * the owner's own life, and the point of the architecture is that the server
 * cannot read it either.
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

const CARD = {
  oneLiner: 'A life planning system whose server cannot read what it stores.',

  fullDescription:
    'A privacy-first personal operating system for long-range planning: an interactive Life Map '
    + 'of a five-year strategy with goals, milestones and dependencies, a timeline, yearly vision '
    + 'boards, finances and analytics, plus a personal layer of places, people and knowledge. '
    + 'Everything personal is encrypted in the browser before it is sent, so the database holds '
    + 'ciphertext and nothing else.',

  challenge:
    'Long-range personal planning falls between two kinds of tool. A notes app can hold the text '
    + 'but cannot show that a goal three years out depends on something started this month — a '
    + 'five-year plan is a graph, and a list flattens it. A planning SaaS can show the graph, but '
    + 'the price is handing over the most personal data a person has: ambitions, finances, '
    + 'relationships, the things not said out loud. The usual compromise is to trust the vendor. '
    + 'The requirement here was to need no trust at all, while still being a real web app with '
    + 'search, charts and sync across devices — which is awkward, because a server that cannot '
    + 'read the data also cannot sort, filter or index it.',

  solution:
    'The data never reaches the server in the clear. A passphrase is stretched with Argon2id '
    + '(64 MiB, t=3) into a key-encryption key that unwraps a random 256-bit data key; every '
    + 'record and every image is sealed with AES-256-GCM under a fresh 96-bit nonce, in the '
    + 'browser, through Web Crypto. A separate recovery key derives a second wrapping key, so a '
    + 'forgotten passphrase is survivable without an escrow that would defeat the point. '
    + 'Firestore rules allow a read only for a verified, allowlisted owner and constrain the '
    + 'exact field names a write may carry, so the storage layer is a dumb safe rather than a '
    + 'trusted one. Everything that needs to understand the data — the Life Map graph, search, '
    + 'the charts — runs client-side after decryption. The AI companion follows the same rule: '
    + 'it proposes a diff, and nothing changes until the diff is accepted, with an audit trail '
    + 'and an undo.',

  results: [
    'Five of six planned phases built in the first week: foundation and encryption, the planning '
      + 'core, the personal layer, the AI companion, and file import from two sibling apps.',
    'No path exists for the server, the vendor or another signed-in account to read a record — '
      + 'enforced twice over, by client-side encryption and by security rules that grant reads '
      + 'only to a verified allowlisted owner.',
    'A forgotten passphrase is recoverable from a separate 256-bit key without the service '
      + 'holding a copy of either.',
  ],

  components: [
    { key: 'web', name: 'Web app', kind: 'web',
      oneLiner: 'Next.js 16 App Router, React 19, the Life Map built on React Flow.' },
    { key: 'crypto', name: 'Encryption layer', kind: 'other',
      oneLiner: 'Argon2id via WebAssembly, AES-256-GCM through Web Crypto, key wrapping and recovery.' },
    { key: 'api', name: 'Server routes', kind: 'api',
      oneLiner: 'Session handling and the AI proxy. Never sees plaintext.' },
    { key: 'rules', name: 'Security rules', kind: 'infra',
      oneLiner: 'Firestore rules: verified email, allowlist, and an exact field whitelist per write.' },
  ],

  technologies: [
    'Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS 4', 'Zustand', 'Zod',
    'React Flow', 'Recharts', 'Firebase Auth', 'Firestore',
    'Web Crypto (AES-256-GCM)', 'Argon2id', 'MapLibre', 'Vercel',
  ],
};

async function run() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) throw new Error('Missing Firebase Admin credentials');
  if (!getApps().length) initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });

  const db = getFirestore();
  const snapshot = await db.collection('projects').where('key', '==', 'vesper').get();
  if (snapshot.empty) throw new Error('No project with key "vesper"');

  const doc = snapshot.docs[0];
  const existing = doc.data();
  const portfolio = existing.portfolio ?? {};

  const update = {
    oneLiner: CARD.oneLiner,
    essence: CARD.fullDescription,
    components: CARD.components,
    portfolio: {
      ...portfolio,
      fullDescription: CARD.fullDescription,
      challenge: CARD.challenge,
      solution: CARD.solution,
      results: CARD.results,
      technologies: CARD.technologies,
    },
    updatedAt: Timestamp.now(),
    updatedBy: 'update-vesper-card',
  };

  console.log(`  было:  "${existing.oneLiner}"`);
  console.log(`  стало: "${CARD.oneLiner}"`);
  console.log(`  challenge: ${portfolio.challenge ? 'был' : 'пусто'} → ${CARD.challenge.length} символов`);
  console.log(`  solution:  ${portfolio.solution ? 'был' : 'пусто'} → ${CARD.solution.length} символов`);
  console.log(`  results:   ${(portfolio.results ?? []).length} → ${CARD.results.length}`);
  console.log(`  компонентов: ${(existing.components ?? []).length} → ${CARD.components.length}`);
  console.log(`  published остаётся: ${portfolio.published}`);

  if (!dryRun) await doc.ref.update(update);
  else console.log('\n  (--dry-run: ничего не записано)');
}

run()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e.message);
    process.exit(1);
  });
