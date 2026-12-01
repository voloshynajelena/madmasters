import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';
import { Timestamp, FieldValue } from 'firebase-admin/firestore';

async function verifyAdmin() {
  const cookieStore = cookies();
  const sessionCookie = cookieStore.get('session')?.value;

  if (!sessionCookie) return null;

  try {
    const auth = getAdminAuth();
    const decodedClaims = await auth.verifySessionCookie(sessionCookie, true);
    return decodedClaims;
  } catch {
    return null;
  }
}

// Validation schemas for update (all fields optional)
const stackComponentSchema = z.object({
  name: z.string(),
  version: z.string().optional(),
  notes: z.string().optional(),
});

/** Same shape as the create endpoint's. The two schemas are duplicated in
 *  this codebase; adding a field to one and not the other means an edit
 *  silently drops what a create accepted. */
const componentSchema = z.object({
  key: z.string(),
  name: z.string(),
  kind: z.enum([
    'web', 'mobile-ios', 'mobile-android', 'mobile-cross',
    'ios-widget', 'ios-live-activity', 'watch', 'browser-extension',
    'api', 'functions', 'cli', 'desktop', 'bot', 'infra', 'other',
  ]),
  oneLiner: z.string().optional(),
  path: z.string().optional(),
  distribution: z.string().optional(),
  notes: z.string().optional(),
  stack: z.object({
    language: z.string().optional(),
    framework: z.string().optional(),
    runtime: z.string().optional(),
    hosting: z.string().optional(),
    notes: z.string().optional(),
  }).optional(),
  environments: z.array(z.object({
    type: z.enum(['DEV', 'STAGE', 'PROD', 'DEMO', 'QA']),
    url: z.string(),
    notes: z.string().optional(),
  })).optional(),
  status: z.enum(['active', 'maintenance', 'paused', 'archived', 'completed']).optional(),
});

const decisionSchema = z.object({
  title: z.string(),
  choice: z.string(),
  rationale: z.string(),
  alternatives: z.string().optional(),
  tradeoffs: z.string().optional(),
  date: z.string().optional(),
});

const riskSchema = z.object({
  title: z.string(),
  area: z.enum(['security', 'privacy', 'reliability', 'cost', 'compliance',
                'maintenance', 'performance', 'vendor']),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  detail: z.string(),
  mitigation: z.string().optional(),
  status: z.enum(['open', 'planned', 'mitigated', 'accepted']),
});

const costSchema = z.object({
  item: z.string(),
  provider: z.string().optional(),
  plan: z.string().optional(),
  // Nullable, not just optional: "we do not know what this costs" is a
  // different fact from "this is free", and an estimate dropped into a budget
  // is worse than a blank.
  amount: z.number().nullable().optional(),
  currency: z.string().optional(),
  period: z.enum(['monthly', 'yearly', 'one-off', 'usage']),
  renewsOn: z.string().optional(),
  url: z.string().optional(),
  notes: z.string().optional(),
});

// Hints for the sign-in screen, never the secret itself. There is no password
// field here on purpose: this collection is readable by every admin and backed
// up with the rest of Firestore, which is not where a password belongs.
const accessSchema = z.object({
  account: z.string().optional(),
  methods: z.array(z.enum(['google', 'apple', 'github', 'email', 'sso'])).optional(),
  vault: z.string().optional(),
  notes: z.string().optional(),
});

const registrationSchema = z.object({
  kind: z.enum(['domain', 'developer-account', 'app-store', 'service', 'trademark', 'other']),
  name: z.string(),
  registrar: z.string().optional(),
  accountEmail: z.string().optional(),
  registeredOn: z.string().optional(),
  expiresOn: z.string().optional(),
  autoRenew: z.boolean().optional(),
  url: z.string().optional(),
  notes: z.string().optional(),
});

const stackSchema = z.object({
  frontend: stackComponentSchema,
  backend: stackComponentSchema,
  database: stackComponentSchema,
  hosting: z.object({ name: z.string(), notes: z.string().optional() }),
  auth: z.object({ name: z.string(), notes: z.string().optional() }),
  cicd: z.object({ name: z.string(), notes: z.string().optional() }).optional(),
  analytics: z.object({ name: z.string(), notes: z.string().optional() }).optional(),
  monitoring: z.object({ name: z.string(), notes: z.string().optional() }).optional(),
  additionalTools: z.array(z.object({
    category: z.string(),
    name: z.string(),
    notes: z.string().optional(),
  })).optional(),
});

const environmentSchema = z.object({
  type: z.enum(['DEV', 'STAGE', 'PROD', 'DEMO', 'QA']),
  url: z.string().url(),
  notes: z.string().optional(),
  healthCheckUrl: z.string().url().optional(),
});

const linkSchema = z.object({
  type: z.enum([
    'REPO', 'JIRA', 'FIGMA', 'SENTRY', 'VERCEL', 'AWS', 'GCP', 'FIREBASE',
    'SUPABASE', 'AUTH', 'DATABASE', 'STORAGE', 'ANALYTICS', 'MONITORING',
    'DOCS', 'WEBSITE', 'SLACK', 'NOTION', 'CONFLUENCE', 'OTHER'
  ]),
  label: z.string().min(1),
  url: z.string().url(),
  notes: z.string().optional(),
});

const instructionsSchema = z.object({
  localSetupMd: z.string(),
  deployMd: z.string(),
  testingMd: z.string(),
  runbookMd: z.string(),
  knownIssuesMd: z.string(),
});

const operationsSchema = z.object({
  sla: z.string().optional(),
  backups: z.string().optional(),
  pii: z.enum(['none', 'low', 'medium', 'high', 'unknown']),
  dataRegion: z.string().optional(),
  secretsLocation: z.string().optional(),
  onCallRotation: z.string().optional(),
  incidentProcess: z.string().optional(),
});

const securitySchema = z.object({
  authMethod: z.string().optional(),
  dataEncryption: z.string().optional(),
  complianceNotes: z.string().optional(),
  lastSecurityReview: z.string().optional(),
  securityContactEmail: z.string().email().optional(),
}).optional();

const projectUpdateSchema = z.object({
  key: z.string().min(1).regex(/^[a-z0-9-]+$/).optional(),
  name: z.string().min(1).optional(),
  client: z.string().optional().nullable(),
  status: z.enum(['active', 'maintenance', 'paused', 'archived', 'completed']).optional(),
  oneLiner: z.string().min(1).optional(),
  essence: z.string().min(1).optional(),
  productUrls: z.array(z.string().url()).optional(),
  owner: z.string().optional().nullable(),
  techLead: z.string().optional().nullable(),
  team: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  stack: stackSchema.optional(),
  components: z.array(componentSchema).optional(),
  decisions: z.array(decisionSchema).optional(),
  risks: z.array(riskSchema).optional(),
  costs: z.array(costSchema).optional(),
  registrations: z.array(registrationSchema).optional(),
  environments: z.array(environmentSchema).optional(),
  links: z.array(linkSchema).optional(),
  instructions: instructionsSchema.optional(),
  operations: operationsSchema.optional(),
  security: securitySchema.nullable(),
  access: accessSchema.optional(),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  showOnDashboard: z.boolean().optional(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
});

function serializeProject(doc: FirebaseFirestore.DocumentSnapshot): Record<string, any> | null {
  const data = doc.data();
  if (!data) return null;

  return {
    id: doc.id,
    ...data,
    startDate: data.startDate?.toDate?.()?.toISOString() || null,
    endDate: data.endDate?.toDate?.()?.toISOString() || null,
    createdAt: data.createdAt?.toDate?.()?.toISOString() || null,
    updatedAt: data.updatedAt?.toDate?.()?.toISOString() || null,
    security: data.security ? {
      ...data.security,
      lastSecurityReview: data.security.lastSecurityReview?.toDate?.()?.toISOString() || null,
    } : null,
    activityLog: data.activityLog?.map((log: any) => ({
      ...log,
      timestamp: log.timestamp?.toDate?.()?.toISOString() || null,
    })) || [],
  };
}

// GET - Get single project
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await verifyAdmin();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const db = getAdminDb();
    const doc = await db.collection('projects').doc(params.id).get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const projectData = doc.data()!;
    let project = serializeProject(doc)!;

    // Check if there's a matching legacy portfolio item
    if (!projectData.portfolio?.published) {
      const portfolioSnapshot = await db.collection('portfolio').get();
      for (const portfolioDoc of portfolioSnapshot.docs) {
        const portfolioData = portfolioDoc.data();
        if (portfolioData.slug === projectData.key || portfolioData.slug === projectData.portfolio?.slug) {
          // Found matching legacy item - mark portfolio as legacy
          project = {
            ...project,
            portfolio: {
              ...(project.portfolio || {}),
              published: true,
              showOnHomepage: portfolioData.showOnHomepage || false,
              isLegacy: true,
            }
          };
          break;
        }
      }
    }

    return NextResponse.json({ project });
  } catch (error) {
    console.error('Error fetching project:', error);
    return NextResponse.json({ error: 'Failed to fetch project' }, { status: 500 });
  }
}

// PUT - Update project
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await verifyAdmin();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validationResult = projectUpdateSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.flatten() },
        { status: 400 }
      );
    }

    const data = validationResult.data;
    const db = getAdminDb();
    const docRef = db.collection('projects').doc(params.id);

    const doc = await docRef.get();
    if (!doc.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const existingData = doc.data()!;

    // Check for duplicate key if key is being changed
    if (data.key && data.key !== existingData.key) {
      const existingKey = await db.collection('projects')
        .where('key', '==', data.key)
        .get();

      const isDuplicate = existingKey.docs.some(d => d.id !== params.id);
      if (isDuplicate) {
        return NextResponse.json(
          { error: 'A project with this key already exists' },
          { status: 400 }
        );
      }
    }

    const now = Timestamp.now();

    // Build activity log entry
    const changedFields: string[] = [];
    for (const key of Object.keys(data)) {
      if (JSON.stringify(data[key as keyof typeof data]) !== JSON.stringify(existingData[key])) {
        changedFields.push(key);
      }
    }

    const activityEntry = {
      id: `activity_${Date.now()}`,
      action: data.status && data.status !== existingData.status ? 'status_changed' : 'updated',
      field: changedFields.length === 1 ? changedFields[0] : undefined,
      oldValue: data.status !== existingData.status ? existingData.status : undefined,
      newValue: data.status !== existingData.status ? data.status : undefined,
      timestamp: now,
      userId: user.uid,
      userEmail: user.email || 'unknown',
    };

    const updateData: Record<string, unknown> = {
      ...data,
      updatedAt: now,
      updatedBy: user.email || user.uid,
      activityLog: [...(existingData.activityLog || []), activityEntry],
    };

    // Convert date strings to Timestamps
    if (data.startDate) {
      updateData.startDate = Timestamp.fromDate(new Date(data.startDate));
    } else if (data.startDate === null) {
      updateData.startDate = null;
    }

    if (data.endDate) {
      updateData.endDate = Timestamp.fromDate(new Date(data.endDate));
    } else if (data.endDate === null) {
      updateData.endDate = null;
    }

    if (data.security?.lastSecurityReview) {
      updateData.security = {
        ...data.security,
        lastSecurityReview: Timestamp.fromDate(new Date(data.security.lastSecurityReview)),
      };
    }

    await docRef.update(updateData);

    const updatedDoc = await docRef.get();

    return NextResponse.json({
      success: true,
      project: serializeProject(updatedDoc),
    });
  } catch (error) {
    console.error('Error updating project:', error);
    return NextResponse.json({ error: 'Failed to update project' }, { status: 500 });
  }
}

// PATCH - Quick update for specific fields (like portfolio toggle)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await verifyAdmin();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = getAdminDb();
    const docRef = db.collection('projects').doc(params.id);

    const doc = await docRef.get();
    if (!doc.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const existingData = doc.data()!;
    const now = Timestamp.now();

    // Handle portfolio toggle
    if ('portfolio' in body) {
      const existingPortfolio = existingData.portfolio || {};
      const newPortfolio = { ...existingPortfolio, ...body.portfolio };

      // Set publishedAt when first publishing
      if (body.portfolio.published === true && !existingPortfolio.publishedAt) {
        newPortfolio.publishedAt = now;
      }

      // Create activity entry
      const activityEntry = {
        id: `activity_${Date.now()}`,
        action: 'portfolio_updated',
        field: body.portfolio.published !== undefined ? 'portfolio.published' :
               body.portfolio.showOnHomepage !== undefined ? 'portfolio.showOnHomepage' : 'portfolio',
        oldValue: body.portfolio.published !== undefined
          ? String(existingPortfolio.published || false)
          : body.portfolio.showOnHomepage !== undefined
            ? String(existingPortfolio.showOnHomepage || false)
            : undefined,
        newValue: body.portfolio.published !== undefined
          ? String(body.portfolio.published)
          : body.portfolio.showOnHomepage !== undefined
            ? String(body.portfolio.showOnHomepage)
            : undefined,
        timestamp: now,
        userId: user.uid,
        userEmail: user.email || 'unknown',
      };

      await docRef.update({
        portfolio: newPortfolio,
        updatedAt: now,
        updatedBy: user.email || user.uid,
        activityLog: [...(existingData.activityLog || []), activityEntry],
      });
    }

    // Sign-in hints, patched on their own from the dashboard tiles. Validated
    // rather than written straight through, because this is the one field a
    // caller might try to put a password in and the schema is what says there
    // is no field for one.
    if ('access' in body) {
      const parsed = accessSchema.safeParse(body.access ?? {});
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Invalid access hints', detail: parsed.error.issues },
          { status: 400 }
        );
      }
      // Firestore rejects an explicit `undefined`, and an empty hint should
      // clear the field rather than store a husk of empty keys.
      const access = Object.fromEntries(
        Object.entries(parsed.data).filter(([, v]) => v !== undefined && v !== '')
      );
      await docRef.update({
        access: Object.keys(access).length ? access : FieldValue.delete(),
        updatedAt: now,
        updatedBy: user.email || user.uid,
      });
    }

    // The dashboard checkbox, toggled straight from the projects table.
    if ('showOnDashboard' in body) {
      await docRef.update({
        showOnDashboard: Boolean(body.showOnDashboard),
        updatedAt: now,
        updatedBy: user.email || user.uid,
      });
    }

    const updatedDoc = await docRef.get();

    return NextResponse.json({
      success: true,
      project: serializeProject(updatedDoc),
    });
  } catch (error) {
    console.error('Error patching project:', error);
    return NextResponse.json({ error: 'Failed to update project' }, { status: 500 });
  }
}

// DELETE - Delete project
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await verifyAdmin();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const db = getAdminDb();
    const docRef = db.collection('projects').doc(params.id);

    const doc = await docRef.get();
    if (!doc.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    await docRef.delete();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json({ error: 'Failed to delete project' }, { status: 500 });
  }
}
