'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type ProjectStatus = 'active' | 'maintenance' | 'paused' | 'archived' | 'completed';
type ProjectType = 'internal' | 'client';
type EnvironmentType = 'DEV' | 'STAGE' | 'PROD' | 'DEMO' | 'QA';
type LinkType = 'REPO' | 'JIRA' | 'FIGMA' | 'SENTRY' | 'VERCEL' | 'AWS' | 'GCP' | 'FIREBASE' | 'SUPABASE' | 'AUTH' | 'DATABASE' | 'STORAGE' | 'ANALYTICS' | 'MONITORING' | 'DOCS' | 'WEBSITE' | 'SLACK' | 'NOTION' | 'CONFLUENCE' | 'OTHER';
type PIILevel = 'none' | 'low' | 'medium' | 'high' | 'unknown';
type PortfolioCategory = 'web' | 'e-commerce' | 'branding' | 'marketing' | 'mobile';

// Mirrors ComponentKind in src/lib/firebase/types.ts. Declared here because
// this file keeps its own copies of every union rather than importing them.
type ComponentKind =
  | 'web' | 'mobile-ios' | 'mobile-android' | 'mobile-cross'
  | 'ios-widget' | 'ios-live-activity' | 'watch' | 'browser-extension'
  | 'api' | 'functions' | 'cli' | 'desktop' | 'bot' | 'infra' | 'other';

type RiskArea = 'security' | 'privacy' | 'reliability' | 'cost' | 'compliance' | 'maintenance' | 'performance' | 'vendor';
type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';
type RiskStatus = 'open' | 'planned' | 'mitigated' | 'accepted';
type CostPeriod = 'monthly' | 'yearly' | 'one-off' | 'usage';
type RegistrationKind = 'domain' | 'developer-account' | 'app-store' | 'service' | 'trademark' | 'other';
type AccessMethod = 'google' | 'apple' | 'github' | 'email' | 'sso';

const ACCESS_METHODS: AccessMethod[] = ['google', 'apple', 'github', 'email', 'sso'];
const ACCESS_METHOD_LABELS: Record<AccessMethod, string> = {
  google: 'Google',
  apple: 'Apple',
  github: 'GitHub',
  email: 'Email & password',
  sso: 'SSO',
};

const RISK_AREAS: RiskArea[] = ['security', 'privacy', 'reliability', 'cost', 'compliance', 'maintenance', 'performance', 'vendor'];
const RISK_SEVERITIES: RiskSeverity[] = ['low', 'medium', 'high', 'critical'];
const RISK_STATUSES: RiskStatus[] = ['open', 'planned', 'mitigated', 'accepted'];
const COST_PERIODS: CostPeriod[] = ['monthly', 'yearly', 'one-off', 'usage'];
const REGISTRATION_KINDS: RegistrationKind[] = ['domain', 'developer-account', 'app-store', 'service', 'trademark', 'other'];

const COMPONENT_KINDS: { value: ComponentKind; label: string }[] = [
  { value: 'web', label: 'Web app' },
  { value: 'mobile-ios', label: 'iOS app' },
  { value: 'mobile-android', label: 'Android app' },
  { value: 'mobile-cross', label: 'Cross-platform mobile' },
  { value: 'ios-widget', label: 'iOS widget' },
  { value: 'ios-live-activity', label: 'iOS Live Activity' },
  { value: 'watch', label: 'Watch app' },
  { value: 'browser-extension', label: 'Browser extension' },
  { value: 'api', label: 'API' },
  { value: 'functions', label: 'Serverless functions' },
  { value: 'cli', label: 'CLI' },
  { value: 'desktop', label: 'Desktop app' },
  { value: 'bot', label: 'Bot' },
  { value: 'infra', label: 'Infrastructure' },
  { value: 'other', label: 'Other' },
];

interface ProjectFormData {
  key: string;
  name: string;
  client: string;
  status: ProjectStatus;
  type: ProjectType;
  oneLiner: string;
  essence: string;
  productUrls: string[];
  owner: string;
  techLead: string;
  team: string[];
  tags: string[];
  stack: {
    frontend: { name: string; version: string; notes: string };
    backend: { name: string; version: string; notes: string };
    database: { name: string; version: string; notes: string };
    hosting: { name: string; notes: string };
    auth: { name: string; notes: string };
    cicd: { name: string; notes: string };
    analytics: { name: string; notes: string };
    monitoring: { name: string; notes: string };
  };
  components?: Array<{
    key: string;
    name: string;
    kind: ComponentKind;
    path?: string;
    distribution?: string;
    notes?: string;
    stack?: { language?: string; framework?: string; runtime?: string; hosting?: string };
  }>;
  decisions?: Array<{ title: string; choice: string; rationale: string; alternatives?: string; tradeoffs?: string; date?: string }>;
  risks?: Array<{ title: string; area: RiskArea; severity: RiskSeverity; detail: string; mitigation?: string; status: RiskStatus }>;
  costs?: Array<{ item: string; provider?: string; plan?: string; amount?: number | null; currency?: string; period: CostPeriod; renewsOn?: string; url?: string; notes?: string }>;
  registrations?: Array<{ kind: RegistrationKind; name: string; registrar?: string; accountEmail?: string; registeredOn?: string; expiresOn?: string; autoRenew?: boolean; url?: string; notes?: string }>;
  environments: Array<{ type: EnvironmentType; url: string; notes: string }>;
  links: Array<{ type: LinkType; label: string; url: string; notes: string }>;
  instructions: {
    localSetupMd: string;
    deployMd: string;
    testingMd: string;
    runbookMd: string;
    knownIssuesMd: string;
  };
  operations: {
    sla: string;
    backups: string;
    pii: PIILevel;
    dataRegion: string;
    secretsLocation: string;
    onCallRotation: string;
    incidentProcess: string;
  };
  security: {
    authMethod: string;
    dataEncryption: string;
    complianceNotes: string;
  };
  /// Hints for the sign-in screen. There is no password field and there must
  /// not be one — see `ProjectAccess`.
  access: {
    account: string;
    methods: AccessMethod[];
    vault: string;
    notes: string;
  };
  /// Whether it gets a shortcut tile on the admin dashboard.
  showOnDashboard: boolean;
  documentation: {
    envVarsTemplate: string;
    databaseSchema: string;
    apiEndpoints: string;
    seedData: string;
    changelog: string;
    cicdPipeline: string;
  };
  portfolio: {
    published: boolean;
    slug: string;
    categories: PortfolioCategory[];
    thumbnail: string;
    images: string[];
    industry: string;
    year: number;
    services: string[];
    fullDescription: string;
    challenge: string;
    solution: string;
    results: string[];
    testimonial: {
      quote: string;
      author: string;
      role: string;
    } | null;
    order: number;
    hidden: boolean;
    showOnHomepage: boolean;
  };
}

const defaultFormData: ProjectFormData = {
  key: '',
  name: '',
  client: '',
  status: 'active',
  type: 'client',
  oneLiner: '',
  essence: '',
  productUrls: [],
  owner: '',
  techLead: '',
  team: [],
  tags: [],
  stack: {
    frontend: { name: '', version: '', notes: '' },
    backend: { name: '', version: '', notes: '' },
    database: { name: '', version: '', notes: '' },
    hosting: { name: '', notes: '' },
    auth: { name: '', notes: '' },
    cicd: { name: '', notes: '' },
    analytics: { name: '', notes: '' },
    monitoring: { name: '', notes: '' },
  },
  environments: [],
  links: [],
  instructions: {
    localSetupMd: '## Local Setup\n\n',
    deployMd: '## Deployment\n\n',
    testingMd: '## Testing\n\n',
    runbookMd: '## Runbook\n\n',
    knownIssuesMd: '## Known Issues\n\n',
  },
  operations: {
    sla: '',
    backups: '',
    pii: 'unknown',
    dataRegion: '',
    secretsLocation: '',
    onCallRotation: '',
    incidentProcess: '',
  },
  security: {
    authMethod: '',
    dataEncryption: '',
    complianceNotes: '',
  },
  access: {
    account: '',
    methods: [] as AccessMethod[],
    vault: '',
    notes: '',
  },
  showOnDashboard: false,
  documentation: {
    envVarsTemplate: '## Environment Variables\n\n```bash\n# apps/api/.env.example\nDATABASE_URL=\nAPI_KEY=\n\n# apps/web/.env.example\nNEXT_PUBLIC_API_URL=\n```',
    databaseSchema: '## Database Schema\n\nDescribe the database structure, relationships, and any ERD links.',
    apiEndpoints: '## API Endpoints\n\n| Method | Endpoint | Description |\n|--------|----------|-------------|\n| GET | /api/users | List users |',
    seedData: '## Test Users & Seed Data\n\nDescribe test accounts and how to seed the database.',
    changelog: '## Changelog\n\n### v1.0.0\n- Initial release',
    cicdPipeline: '## CI/CD Pipeline\n\nDescribe the GitHub Actions or other CI/CD setup.',
  },
  portfolio: {
    published: false,
    slug: '',
    categories: [],
    thumbnail: '',
    images: [],
    industry: '',
    year: new Date().getFullYear(),
    services: [],
    fullDescription: '',
    challenge: '',
    solution: '',
    results: [],
    testimonial: null,
    order: 0,
    hidden: false,
    showOnHomepage: false,
  },
};

const LINK_TYPES: LinkType[] = ['REPO', 'JIRA', 'FIGMA', 'SENTRY', 'VERCEL', 'AWS', 'GCP', 'FIREBASE', 'SUPABASE', 'AUTH', 'DATABASE', 'STORAGE', 'ANALYTICS', 'MONITORING', 'DOCS', 'WEBSITE', 'SLACK', 'NOTION', 'CONFLUENCE', 'OTHER'];
const ENV_TYPES: EnvironmentType[] = ['DEV', 'STAGE', 'PROD', 'DEMO', 'QA'];
const PII_LEVELS: PIILevel[] = ['none', 'low', 'medium', 'high', 'unknown'];
const TABS = ['overview', 'portfolio', 'stack', 'components', 'decisions', 'risks', 'resources', 'environments', 'links', 'instructions', 'docs', 'operations', 'security'] as const;
const PORTFOLIO_CATEGORIES: PortfolioCategory[] = ['web', 'e-commerce', 'branding', 'marketing', 'mobile'];
type Tab = typeof TABS[number];

interface Props {
  initialData?: Partial<ProjectFormData> & { id?: string };
  mode: 'create' | 'edit';
}

export function ProjectForm({ initialData, mode }: Props) {
  const router = useRouter();
  const [formData, setFormData] = useState<ProjectFormData>({
    ...defaultFormData,
    ...initialData,
    stack: { ...defaultFormData.stack, ...initialData?.stack },
    instructions: { ...defaultFormData.instructions, ...initialData?.instructions },
    operations: { ...defaultFormData.operations, ...initialData?.operations },
    security: { ...defaultFormData.security, ...initialData?.security },
    access: { ...defaultFormData.access, ...initialData?.access },
    showOnDashboard: initialData?.showOnDashboard ?? false,
    documentation: { ...defaultFormData.documentation, ...initialData?.documentation },
    portfolio: { ...defaultFormData.portfolio, ...initialData?.portfolio },
  });
  const [serviceInput, setServiceInput] = useState('');
  const [resultInput, setResultInput] = useState('');
  const [imageInput, setImageInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [tagInput, setTagInput] = useState('');
  const [teamInput, setTeamInput] = useState('');
  const [urlInput, setUrlInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const url = mode === 'create' ? '/api/admin/projects' : `/api/admin/projects/${initialData?.id}`;
      const method = mode === 'create' ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save');
      }

      router.push('/admin/projects');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, tagInput.trim()] }));
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }));
  };

  const addTeamMember = () => {
    if (teamInput.trim() && !formData.team.includes(teamInput.trim())) {
      setFormData(prev => ({ ...prev, team: [...prev.team, teamInput.trim()] }));
      setTeamInput('');
    }
  };

  const removeTeamMember = (member: string) => {
    setFormData(prev => ({ ...prev, team: prev.team.filter(t => t !== member) }));
  };

  const addProductUrl = () => {
    if (urlInput.trim()) {
      setFormData(prev => ({ ...prev, productUrls: [...prev.productUrls, urlInput.trim()] }));
      setUrlInput('');
    }
  };

  const removeProductUrl = (url: string) => {
    setFormData(prev => ({ ...prev, productUrls: prev.productUrls.filter(u => u !== url) }));
  };

  /**
   * Components.
   *
   * Added blank and edited in place rather than through a dialog: the common
   * case is recording four of them in one sitting — web, iOS, widget,
   * extension — and a modal per component turns that into sixteen clicks.
   */
  const addComponent = () => {
    setFormData(prev => ({
      ...prev,
      components: [
        ...(prev.components ?? []),
        { key: '', name: '', kind: 'web' as ComponentKind, path: '' },
      ],
    }));
  };

  const updateComponent = (index: number, field: string, value: string) => {
    setFormData(prev => {
      const components = [...(prev.components ?? [])];
      if (field.startsWith('stack.')) {
        const part = field.slice(6);
        components[index] = {
          ...components[index],
          stack: { ...(components[index].stack ?? {}), [part]: value },
        };
      } else {
        components[index] = { ...components[index], [field]: value };
      }
      return { ...prev, components };
    });
  };

  const removeComponent = (index: number) => {
    setFormData(prev => ({
      ...prev,
      components: (prev.components ?? []).filter((_, i) => i !== index),
    }));
  };

  /** One set of handlers for the four list sections — they differ only in the
   *  shape of a blank row, and four near-identical triples is how a form file
   *  reaches two thousand lines. */
  type ListField = 'decisions' | 'risks' | 'costs' | 'registrations';

  const BLANK: Record<ListField, Record<string, unknown>> = {
    decisions: { title: '', choice: '', rationale: '' },
    risks: { title: '', area: 'security', severity: 'medium', detail: '', status: 'open' },
    costs: { item: '', period: 'monthly', currency: 'USD', amount: null },
    registrations: { kind: 'domain', name: '' },
  };

  const addRow = (field: ListField) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...((prev[field] as unknown[]) ?? []), { ...BLANK[field] }],
    }));
  };

  const updateRow = (field: ListField, index: number, key: string, value: unknown) => {
    setFormData(prev => {
      const rows = [...((prev[field] as Record<string, unknown>[]) ?? [])];
      rows[index] = { ...rows[index], [key]: value };
      return { ...prev, [field]: rows };
    });
  };

  const removeRow = (field: ListField, index: number) => {
    setFormData(prev => ({
      ...prev,
      [field]: ((prev[field] as unknown[]) ?? []).filter((_, i) => i !== index),
    }));
  };

  const addEnvironment = () => {
    setFormData(prev => ({
      ...prev,
      environments: [...prev.environments, { type: 'DEV', url: '', notes: '' }],
    }));
  };

  const updateEnvironment = (index: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      environments: prev.environments.map((env, i) => i === index ? { ...env, [field]: value } : env),
    }));
  };

  const removeEnvironment = (index: number) => {
    setFormData(prev => ({
      ...prev,
      environments: prev.environments.filter((_, i) => i !== index),
    }));
  };

  const addLink = () => {
    setFormData(prev => ({
      ...prev,
      links: [...prev.links, { type: 'OTHER', label: '', url: '', notes: '' }],
    }));
  };

  const updateLink = (index: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      links: prev.links.map((link, i) => i === index ? { ...link, [field]: value } : link),
    }));
  };

  const removeLink = (index: number) => {
    setFormData(prev => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== index),
    }));
  };

  const inputClass = "w-full bg-surface-muted border border-white/10 rounded-lg px-4 py-2 text-white focus:border-accent focus:outline-none";
  const labelClass = "block text-white/60 text-sm mb-1";
  const sectionClass = "bg-surface rounded-lg p-6 space-y-4";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-500/20 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap border-b border-white/10 pb-4">
        {TABS.map(tab => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm capitalize transition-colors ${
              activeTab === tab
                ? 'bg-accent text-white'
                : 'bg-surface text-white/60 hover:bg-surface-hover'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className={sectionClass}>
          <h2 className="text-lg font-semibold text-white">Project Overview</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Project Key *</label>
              <input
                type="text"
                value={formData.key}
                onChange={e => setFormData(prev => ({ ...prev, key: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}
                className={inputClass}
                placeholder="my-project"
                required
              />
              <p className="text-white/40 text-xs mt-1">Lowercase, alphanumeric with hyphens</p>
            </div>
            <div>
              <label className={labelClass}>Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className={inputClass}
                placeholder="Project Name"
                required
              />
            </div>
            <div>
              <label className={labelClass}>Client</label>
              <input
                type="text"
                value={formData.client}
                onChange={e => setFormData(prev => ({ ...prev, client: e.target.value }))}
                className={inputClass}
                placeholder="Client name or 'Internal Product'"
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData(prev => ({ ...prev, status: e.target.value as ProjectStatus }))}
                className={inputClass}
              >
                <option value="active">Active</option>
                <option value="maintenance">Maintenance</option>
                <option value="paused">Paused</option>
                <option value="archived">Archived</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Project Type</label>
              <select
                value={formData.type}
                onChange={e => setFormData(prev => ({ ...prev, type: e.target.value as ProjectType }))}
                className={inputClass}
              >
                <option value="client">Client Project</option>
                <option value="internal">Internal Product</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Owner</label>
              <input
                type="text"
                value={formData.owner}
                onChange={e => setFormData(prev => ({ ...prev, owner: e.target.value }))}
                className={inputClass}
                placeholder="Product Owner"
              />
            </div>
            <div>
              <label className={labelClass}>Tech Lead</label>
              <input
                type="text"
                value={formData.techLead}
                onChange={e => setFormData(prev => ({ ...prev, techLead: e.target.value }))}
                className={inputClass}
                placeholder="Technical Lead"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>One-liner *</label>
            <input
              type="text"
              value={formData.oneLiner}
              onChange={e => setFormData(prev => ({ ...prev, oneLiner: e.target.value }))}
              className={inputClass}
              placeholder="Brief description of the project"
              required
            />
          </div>

          <div>
            <label className={labelClass}>Essence *</label>
            <textarea
              value={formData.essence}
              onChange={e => setFormData(prev => ({ ...prev, essence: e.target.value }))}
              className={`${inputClass} h-24`}
              placeholder="Detailed description of what the project is about"
              required
            />
          </div>

          {/* Product URLs */}
          <div>
            <label className={labelClass}>Product URLs</label>
            <div className="flex gap-2 mb-2">
              <input
                type="url"
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addProductUrl())}
                className={`${inputClass} flex-1`}
                placeholder="https://example.com"
              />
              <button type="button" onClick={addProductUrl} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20">
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.productUrls.map(url => (
                <span key={url} className="inline-flex items-center gap-1 px-3 py-1 bg-accent/20 text-accent rounded-full text-sm">
                  {url}
                  <button type="button" onClick={() => removeProductUrl(url)} className="hover:text-red-400">x</button>
                </span>
              ))}
            </div>
          </div>

          {/* Team */}
          <div>
            <label className={labelClass}>Team Members</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={teamInput}
                onChange={e => setTeamInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTeamMember())}
                className={`${inputClass} flex-1`}
                placeholder="Team member name"
              />
              <button type="button" onClick={addTeamMember} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20">
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.team.map(member => (
                <span key={member} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm">
                  {member}
                  <button type="button" onClick={() => removeTeamMember(member)} className="hover:text-red-400">x</button>
                </span>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className={labelClass}>Tags</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())}
                className={`${inputClass} flex-1`}
                placeholder="Add tag"
              />
              <button type="button" onClick={addTag} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20">
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.tags.map(tag => (
                <span key={tag} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-500/20 text-purple-400 rounded-full text-sm">
                  {tag}
                  <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-400">x</button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Portfolio Tab */}
      {activeTab === 'portfolio' && (
        <div className={sectionClass}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Portfolio Settings</h2>
            <label className="flex items-center gap-3 cursor-pointer">
              <span className={`text-sm ${formData.portfolio.published ? 'text-green-400' : 'text-white/60'}`}>
                {formData.portfolio.published ? 'Published to Portfolio' : 'Not Published'}
              </span>
              <div
                onClick={() => setFormData(prev => ({
                  ...prev,
                  portfolio: { ...prev.portfolio, published: !prev.portfolio.published }
                }))}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  formData.portfolio.published ? 'bg-green-500' : 'bg-white/20'
                }`}
              >
                <div
                  className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                    formData.portfolio.published ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </div>
            </label>
          </div>

          {formData.portfolio.published && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Portfolio Slug</label>
                  <input
                    type="text"
                    value={formData.portfolio.slug || formData.key}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      portfolio: { ...prev.portfolio, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }
                    }))}
                    className={inputClass}
                    placeholder="project-slug"
                  />
                  <p className="text-white/40 text-xs mt-1">URL: /portfolio/{formData.portfolio.slug || formData.key || 'slug'}</p>
                </div>
                <div>
                  <label className={labelClass}>Industry</label>
                  <input
                    type="text"
                    value={formData.portfolio.industry}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      portfolio: { ...prev.portfolio, industry: e.target.value }
                    }))}
                    className={inputClass}
                    placeholder="e.g., Technology, Healthcare, Finance"
                  />
                </div>
                <div>
                  <label className={labelClass}>Year</label>
                  <input
                    type="number"
                    value={formData.portfolio.year}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      portfolio: { ...prev.portfolio, year: parseInt(e.target.value) || new Date().getFullYear() }
                    }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Display Order</label>
                  <input
                    type="number"
                    value={formData.portfolio.order}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      portfolio: { ...prev.portfolio, order: parseInt(e.target.value) || 0 }
                    }))}
                    className={inputClass}
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Categories */}
              <div>
                <label className={labelClass}>Portfolio Categories</label>
                <div className="flex flex-wrap gap-2">
                  {PORTFOLIO_CATEGORIES.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        const categories = formData.portfolio.categories || [];
                        const newCategories = categories.includes(cat)
                          ? categories.filter(c => c !== cat)
                          : [...categories, cat];
                        setFormData(prev => ({
                          ...prev,
                          portfolio: { ...prev.portfolio, categories: newCategories }
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${
                        (formData.portfolio.categories || []).includes(cat)
                          ? 'bg-accent text-white'
                          : 'bg-white/10 text-white/60 hover:bg-white/20'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Visibility Options */}
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.portfolio.showOnHomepage}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      portfolio: { ...prev.portfolio, showOnHomepage: e.target.checked }
                    }))}
                    className="w-4 h-4 rounded"
                  />
                  <span className="text-white/80 text-sm">Show on Homepage</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.portfolio.hidden}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      portfolio: { ...prev.portfolio, hidden: e.target.checked }
                    }))}
                    className="w-4 h-4 rounded"
                  />
                  <span className="text-white/80 text-sm">Hidden from Portfolio</span>
                </label>
              </div>

              {/* Thumbnail */}
              <div>
                <label className={labelClass}>Thumbnail URL</label>
                <input
                  type="url"
                  value={formData.portfolio.thumbnail}
                  onChange={e => setFormData(prev => ({
                    ...prev,
                    portfolio: { ...prev.portfolio, thumbnail: e.target.value }
                  }))}
                  className={inputClass}
                  placeholder="https://..."
                />
              </div>

              {/* Gallery Images */}
              <div>
                <label className={labelClass}>Gallery Images</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="url"
                    value={imageInput}
                    onChange={e => setImageInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (imageInput.trim()) {
                          setFormData(prev => ({
                            ...prev,
                            portfolio: { ...prev.portfolio, images: [...(prev.portfolio.images || []), imageInput.trim()] }
                          }));
                          setImageInput('');
                        }
                      }
                    }}
                    className={`${inputClass} flex-1`}
                    placeholder="https://..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (imageInput.trim()) {
                        setFormData(prev => ({
                          ...prev,
                          portfolio: { ...prev.portfolio, images: [...(prev.portfolio.images || []), imageInput.trim()] }
                        }));
                        setImageInput('');
                      }
                    }}
                    className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(formData.portfolio.images || []).map((img, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-3 py-1 bg-accent/20 text-accent rounded-full text-sm max-w-xs truncate">
                      {img}
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({
                          ...prev,
                          portfolio: { ...prev.portfolio, images: prev.portfolio.images.filter((_, idx) => idx !== i) }
                        }))}
                        className="hover:text-red-400"
                      >
                        x
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Services */}
              <div>
                <label className={labelClass}>Services Provided</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={serviceInput}
                    onChange={e => setServiceInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (serviceInput.trim()) {
                          setFormData(prev => ({
                            ...prev,
                            portfolio: { ...prev.portfolio, services: [...(prev.portfolio.services || []), serviceInput.trim()] }
                          }));
                          setServiceInput('');
                        }
                      }
                    }}
                    className={`${inputClass} flex-1`}
                    placeholder="e.g., Web Development, UI/UX Design"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (serviceInput.trim()) {
                        setFormData(prev => ({
                          ...prev,
                          portfolio: { ...prev.portfolio, services: [...(prev.portfolio.services || []), serviceInput.trim()] }
                        }));
                        setServiceInput('');
                      }
                    }}
                    className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(formData.portfolio.services || []).map((svc, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-500/20 text-purple-400 rounded-full text-sm">
                      {svc}
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({
                          ...prev,
                          portfolio: { ...prev.portfolio, services: prev.portfolio.services.filter((_, idx) => idx !== i) }
                        }))}
                        className="hover:text-red-400"
                      >
                        x
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Full Description */}
              <div>
                <label className={labelClass}>Full Description (Portfolio Page)</label>
                <textarea
                  value={formData.portfolio.fullDescription}
                  onChange={e => setFormData(prev => ({
                    ...prev,
                    portfolio: { ...prev.portfolio, fullDescription: e.target.value }
                  }))}
                  className={`${inputClass} h-24`}
                  placeholder="Detailed description for the portfolio page..."
                />
              </div>

              {/* Challenge */}
              <div>
                <label className={labelClass}>Challenge</label>
                <textarea
                  value={formData.portfolio.challenge}
                  onChange={e => setFormData(prev => ({
                    ...prev,
                    portfolio: { ...prev.portfolio, challenge: e.target.value }
                  }))}
                  className={`${inputClass} h-24`}
                  placeholder="What challenge did the client face?"
                />
              </div>

              {/* Solution */}
              <div>
                <label className={labelClass}>Solution</label>
                <textarea
                  value={formData.portfolio.solution}
                  onChange={e => setFormData(prev => ({
                    ...prev,
                    portfolio: { ...prev.portfolio, solution: e.target.value }
                  }))}
                  className={`${inputClass} h-24`}
                  placeholder="How did you solve it?"
                />
              </div>

              {/* Results */}
              <div>
                <label className={labelClass}>Results / Key Metrics</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={resultInput}
                    onChange={e => setResultInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (resultInput.trim()) {
                          setFormData(prev => ({
                            ...prev,
                            portfolio: { ...prev.portfolio, results: [...(prev.portfolio.results || []), resultInput.trim()] }
                          }));
                          setResultInput('');
                        }
                      }
                    }}
                    className={`${inputClass} flex-1`}
                    placeholder="e.g., 50% increase in conversions"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (resultInput.trim()) {
                        setFormData(prev => ({
                          ...prev,
                          portfolio: { ...prev.portfolio, results: [...(prev.portfolio.results || []), resultInput.trim()] }
                        }));
                        setResultInput('');
                      }
                    }}
                    className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(formData.portfolio.results || []).map((res, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm">
                      {res}
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({
                          ...prev,
                          portfolio: { ...prev.portfolio, results: prev.portfolio.results.filter((_, idx) => idx !== i) }
                        }))}
                        className="hover:text-red-400"
                      >
                        x
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Testimonial */}
              <div className="border border-white/10 rounded-lg p-4">
                <h3 className="text-white font-medium mb-3">Client Testimonial (Optional)</h3>
                <div className="space-y-3">
                  <div>
                    <label className={labelClass}>Quote</label>
                    <textarea
                      value={formData.portfolio.testimonial?.quote || ''}
                      onChange={e => setFormData(prev => ({
                        ...prev,
                        portfolio: {
                          ...prev.portfolio,
                          testimonial: { ...(prev.portfolio.testimonial || { quote: '', author: '', role: '' }), quote: e.target.value }
                        }
                      }))}
                      className={`${inputClass} h-20`}
                      placeholder="What the client said..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Author</label>
                      <input
                        type="text"
                        value={formData.portfolio.testimonial?.author || ''}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          portfolio: {
                            ...prev.portfolio,
                            testimonial: { ...(prev.portfolio.testimonial || { quote: '', author: '', role: '' }), author: e.target.value }
                          }
                        }))}
                        className={inputClass}
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Role</label>
                      <input
                        type="text"
                        value={formData.portfolio.testimonial?.role || ''}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          portfolio: {
                            ...prev.portfolio,
                            testimonial: { ...(prev.portfolio.testimonial || { quote: '', author: '', role: '' }), role: e.target.value }
                          }
                        }))}
                        className={inputClass}
                        placeholder="CEO at Company"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {!formData.portfolio.published && (
            <p className="text-white/40 text-sm">
              Enable publishing to add this project to your public portfolio. Portfolio-specific fields will appear here.
            </p>
          )}
        </div>
      )}

      {/* Stack Tab */}
      {activeTab === 'stack' && (
        <div className={sectionClass}>
          <h2 className="text-lg font-semibold text-white">Tech Stack</h2>

          {(['frontend', 'backend', 'database'] as const).map(layer => (
            <div key={layer} className="border border-white/10 rounded-lg p-4">
              <h3 className="text-white font-medium capitalize mb-3">{layer}</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Name</label>
                  <input
                    type="text"
                    value={formData.stack[layer].name}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      stack: { ...prev.stack, [layer]: { ...prev.stack[layer], name: e.target.value } }
                    }))}
                    className={inputClass}
                    placeholder={`e.g., ${layer === 'frontend' ? 'Next.js' : layer === 'backend' ? 'Node.js' : 'PostgreSQL'}`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Version</label>
                  <input
                    type="text"
                    value={formData.stack[layer].version}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      stack: { ...prev.stack, [layer]: { ...prev.stack[layer], version: e.target.value } }
                    }))}
                    className={inputClass}
                    placeholder="e.g., 14.0"
                  />
                </div>
                <div>
                  <label className={labelClass}>Notes</label>
                  <input
                    type="text"
                    value={formData.stack[layer].notes}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      stack: { ...prev.stack, [layer]: { ...prev.stack[layer], notes: e.target.value } }
                    }))}
                    className={inputClass}
                    placeholder="Additional notes"
                  />
                </div>
              </div>
            </div>
          ))}

          {(['hosting', 'auth', 'cicd', 'analytics', 'monitoring'] as const).map(service => (
            <div key={service} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>{service.toUpperCase()} Provider</label>
                <input
                  type="text"
                  value={formData.stack[service]?.name || ''}
                  onChange={e => setFormData(prev => ({
                    ...prev,
                    stack: { ...prev.stack, [service]: { ...prev.stack[service], name: e.target.value } }
                  }))}
                  className={inputClass}
                  placeholder={`e.g., ${service === 'hosting' ? 'Vercel' : service === 'auth' ? 'Firebase Auth' : service === 'cicd' ? 'GitHub Actions' : service === 'analytics' ? 'Google Analytics' : 'Sentry'}`}
                />
              </div>
              <div>
                <label className={labelClass}>Notes</label>
                <input
                  type="text"
                  value={formData.stack[service]?.notes || ''}
                  onChange={e => setFormData(prev => ({
                    ...prev,
                    stack: { ...prev.stack, [service]: { ...prev.stack[service], notes: e.target.value } }
                  }))}
                  className={inputClass}
                  placeholder="Additional notes"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Environments Tab */}
      {/* Components Tab */}
      {activeTab === 'components' && (
        <div className={sectionClass}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Components</h2>
              <p className="text-white/40 text-sm mt-1">
                The shippable pieces. A project is rarely one thing: a web app and an iOS app and
                its widgets and a browser extension are four, each with its own stack and its own
                place in the repository.
              </p>
            </div>
            <button
              type="button"
              onClick={addComponent}
              className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 shrink-0"
            >
              + Add Component
            </button>
          </div>

          {(formData.components ?? []).length === 0 ? (
            <p className="text-white/40">
              No components yet — the Tech Stack tab describes the project as a single thing.
            </p>
          ) : (
            <div className="space-y-4">
              {(formData.components ?? []).map((component, index) => (
                <div key={index} className="border border-white/10 rounded-lg p-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className={labelClass}>Kind</label>
                      <select
                        value={component.kind}
                        onChange={e => updateComponent(index, 'kind', e.target.value)}
                        className={inputClass}
                      >
                        {COMPONENT_KINDS.map(k => (
                          <option key={k.value} value={k.value}>{k.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Name</label>
                      <input
                        type="text"
                        value={component.name}
                        onChange={e => updateComponent(index, 'name', e.target.value)}
                        className={inputClass}
                        placeholder="Mobile app"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Key</label>
                      <input
                        type="text"
                        value={component.key}
                        onChange={e => updateComponent(index, 'key', e.target.value)}
                        className={inputClass}
                        placeholder="mobile"
                      />
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label className={labelClass}>Path in repo</label>
                        <input
                          type="text"
                          value={component.path ?? ''}
                          onChange={e => updateComponent(index, 'path', e.target.value)}
                          className={inputClass}
                          placeholder="apps/mobile"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeComponent(index)}
                        className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30"
                      >
                        x
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className={labelClass}>Language</label>
                      <input
                        type="text"
                        value={component.stack?.language ?? ''}
                        onChange={e => updateComponent(index, 'stack.language', e.target.value)}
                        className={inputClass}
                        placeholder="Swift"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Framework</label>
                      <input
                        type="text"
                        value={component.stack?.framework ?? ''}
                        onChange={e => updateComponent(index, 'stack.framework', e.target.value)}
                        className={inputClass}
                        placeholder="SwiftUI / WidgetKit"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Hosting / runtime</label>
                      <input
                        type="text"
                        value={component.stack?.hosting ?? ''}
                        onChange={e => updateComponent(index, 'stack.hosting', e.target.value)}
                        className={inputClass}
                        placeholder="Vercel"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Distribution</label>
                      <input
                        type="text"
                        value={component.distribution ?? ''}
                        onChange={e => updateComponent(index, 'distribution', e.target.value)}
                        className={inputClass}
                        placeholder="App Store / Chrome Web Store"
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Notes</label>
                    <input
                      type="text"
                      value={component.notes ?? ''}
                      onChange={e => updateComponent(index, 'notes', e.target.value)}
                      className={inputClass}
                      placeholder="Ships inside the iOS app; needs a dev client rebuild"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Decisions Tab */}
      {activeTab === 'decisions' && (
        <div className={sectionClass}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Technical decisions</h2>
              <p className="text-white/40 text-sm mt-1">
                The stack says what was chosen. This says why it was right here — the only part
                that cannot be recovered by opening the repository six months later.
              </p>
            </div>
            <button type="button" onClick={() => addRow('decisions')} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 shrink-0">+ Add Decision</button>
          </div>
          {(formData.decisions ?? []).length === 0 ? (
            <p className="text-white/40">Nothing recorded — every past choice will look arbitrary.</p>
          ) : (
            <div className="space-y-4">
              {(formData.decisions ?? []).map((d, i) => (
                <div key={i} className="border border-white/10 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div><label className={labelClass}>Decision</label>
                      <input className={inputClass} value={d.title} placeholder="Database"
                        onChange={e => updateRow('decisions', i, 'title', e.target.value)} /></div>
                    <div><label className={labelClass}>What was chosen</label>
                      <input className={inputClass} value={d.choice} placeholder="Firestore"
                        onChange={e => updateRow('decisions', i, 'choice', e.target.value)} /></div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1"><label className={labelClass}>Date</label>
                        <input className={inputClass} value={d.date ?? ''} placeholder="2026-02"
                          onChange={e => updateRow('decisions', i, 'date', e.target.value)} /></div>
                      <button type="button" onClick={() => removeRow('decisions', i)} className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30">x</button>
                    </div>
                  </div>
                  <div><label className={labelClass}>Why it suits this project</label>
                    <textarea rows={2} className={inputClass} value={d.rationale}
                      placeholder="Not why it is good in general — why it is right here."
                      onChange={e => updateRow('decisions', i, 'rationale', e.target.value)} /></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label className={labelClass}>Alternatives rejected</label>
                      <textarea rows={2} className={inputClass} value={d.alternatives ?? ''}
                        placeholder="A decision with no rejected option was a default."
                        onChange={e => updateRow('decisions', i, 'alternatives', e.target.value)} /></div>
                    <div><label className={labelClass}>What it costs</label>
                      <textarea rows={2} className={inputClass} value={d.tradeoffs ?? ''}
                        placeholder="Every real choice has a price."
                        onChange={e => updateRow('decisions', i, 'tradeoffs', e.target.value)} /></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Risks Tab */}
      {activeTab === 'risks' && (
        <div className={sectionClass}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Risks and improvements</h2>
              <p className="text-white/40 text-sm mt-1">
                The ones that matter are rarely tickets: an open sign-up, one shared API key, a
                backup nobody has restored. Known, unwritten, remembered by whoever found them.
              </p>
            </div>
            <button type="button" onClick={() => addRow('risks')} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 shrink-0">+ Add Risk</button>
          </div>
          {(formData.risks ?? []).length === 0 ? (
            <p className="text-white/40">None recorded. That is rarely the same as none existing.</p>
          ) : (
            <div className="space-y-4">
              {(formData.risks ?? []).map((r, i) => (
                <div key={i} className="border border-white/10 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div><label className={labelClass}>Risk</label>
                      <input className={inputClass} value={r.title}
                        onChange={e => updateRow('risks', i, 'title', e.target.value)} /></div>
                    <div><label className={labelClass}>Area</label>
                      <select className={inputClass} value={r.area}
                        onChange={e => updateRow('risks', i, 'area', e.target.value)}>
                        {RISK_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                      </select></div>
                    <div><label className={labelClass}>Severity</label>
                      <select className={inputClass} value={r.severity}
                        onChange={e => updateRow('risks', i, 'severity', e.target.value)}>
                        {RISK_SEVERITIES.map(a => <option key={a} value={a}>{a}</option>)}
                      </select></div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1"><label className={labelClass}>Status</label>
                        <select className={inputClass} value={r.status}
                          onChange={e => updateRow('risks', i, 'status', e.target.value)}>
                          {RISK_STATUSES.map(a => <option key={a} value={a}>{a}</option>)}
                        </select></div>
                      <button type="button" onClick={() => removeRow('risks', i)} className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30">x</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label className={labelClass}>What it is</label>
                      <textarea rows={2} className={inputClass} value={r.detail}
                        onChange={e => updateRow('risks', i, 'detail', e.target.value)} /></div>
                    <div><label className={labelClass}>What would fix it</label>
                      <textarea rows={2} className={inputClass} value={r.mitigation ?? ''}
                        onChange={e => updateRow('risks', i, 'mitigation', e.target.value)} /></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Resources Tab */}
      {activeTab === 'resources' && (
        <div className={sectionClass}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Costs</h2>
              <p className="text-white/40 text-sm mt-1">
                Leave an amount blank when it is not known. An estimate in a budget is worse than
                a gap, because nobody goes back to check it.
              </p>
            </div>
            <button type="button" onClick={() => addRow('costs')} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 shrink-0">+ Add Cost</button>
          </div>
          {(formData.costs ?? []).length === 0 ? (
            <p className="text-white/40">Nothing recorded.</p>
          ) : (
            <div className="space-y-4">
              {(formData.costs ?? []).map((c, i) => (
                <div key={i} className="border border-white/10 rounded-lg p-4 grid grid-cols-1 md:grid-cols-6 gap-4">
                  <div><label className={labelClass}>Item</label>
                    <input className={inputClass} value={c.item} placeholder="Apple Developer"
                      onChange={e => updateRow('costs', i, 'item', e.target.value)} /></div>
                  {/* Spans the row rather than taking a sixth of it: a billing
                      URL is long, and a column that shows the first fifteen
                      characters of one is worse than no column. */}
                  <div className="md:col-span-6 md:order-last">
                    <label className={labelClass}>
                      Where to check it
                      {c.url && (
                        <a href={c.url} target="_blank" rel="noreferrer noopener"
                          className="ml-2 font-normal text-white/50 hover:text-white underline">open ↗</a>
                      )}
                    </label>
                    <input className={inputClass} value={c.url ?? ''}
                      placeholder="https://vercel.com/<team>/~/settings/billing"
                      onChange={e => updateRow('costs', i, 'url', e.target.value)} /></div>
                  <div><label className={labelClass}>Provider</label>
                    <input className={inputClass} value={c.provider ?? ''}
                      onChange={e => updateRow('costs', i, 'provider', e.target.value)} /></div>
                  <div><label className={labelClass}>Plan</label>
                    <input className={inputClass} value={c.plan ?? ''}
                      onChange={e => updateRow('costs', i, 'plan', e.target.value)} /></div>
                  <div><label className={labelClass}>Amount</label>
                    <input type="number" step="0.01" className={inputClass}
                      value={c.amount ?? ''} placeholder="unknown"
                      onChange={e => updateRow('costs', i, 'amount', e.target.value === '' ? null : Number(e.target.value))} /></div>
                  <div><label className={labelClass}>Period</label>
                    <select className={inputClass} value={c.period}
                      onChange={e => updateRow('costs', i, 'period', e.target.value)}>
                      {COST_PERIODS.map(a => <option key={a} value={a}>{a}</option>)}
                    </select></div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1"><label className={labelClass}>Notes</label>
                      <input className={inputClass} value={c.notes ?? ''}
                        onChange={e => updateRow('costs', i, 'notes', e.target.value)} /></div>
                    <button type="button" onClick={() => removeRow('costs', i)} className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30">x</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-6 border-t border-white/10">
            <div>
              <h2 className="text-lg font-semibold text-white">Registrations</h2>
              <p className="text-white/40 text-sm mt-1">
                The field that earns this section is the expiry date: a domain that lapses takes
                the product down and nobody is watching for it.
              </p>
            </div>
            <button type="button" onClick={() => addRow('registrations')} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 shrink-0">+ Add Registration</button>
          </div>
          {(formData.registrations ?? []).length === 0 ? (
            <p className="text-white/40">Nothing recorded.</p>
          ) : (
            <div className="space-y-4">
              {(formData.registrations ?? []).map((r, i) => (
                <div key={i} className="border border-white/10 rounded-lg p-4 grid grid-cols-1 md:grid-cols-6 gap-4">
                  <div><label className={labelClass}>Kind</label>
                    <select className={inputClass} value={r.kind}
                      onChange={e => updateRow('registrations', i, 'kind', e.target.value)}>
                      {REGISTRATION_KINDS.map(a => <option key={a} value={a}>{a}</option>)}
                    </select></div>
                  {/* `url` has been on the type since the beginning and had no
                      field, so nothing could ever be put in it. */}
                  <div className="md:col-span-6 md:order-last">
                    <label className={labelClass}>
                      Where to check it
                      {r.url && (
                        <a href={r.url} target="_blank" rel="noreferrer noopener"
                          className="ml-2 font-normal text-white/50 hover:text-white underline">open ↗</a>
                      )}
                    </label>
                    <input className={inputClass} value={r.url ?? ''}
                      placeholder="https://www.name.com/account/domain"
                      onChange={e => updateRow('registrations', i, 'url', e.target.value)} /></div>
                  <div><label className={labelClass}>Name</label>
                    <input className={inputClass} value={r.name} placeholder="librora.io"
                      onChange={e => updateRow('registrations', i, 'name', e.target.value)} /></div>
                  <div><label className={labelClass}>Registrar</label>
                    <input className={inputClass} value={r.registrar ?? ''} placeholder="Name.com"
                      onChange={e => updateRow('registrations', i, 'registrar', e.target.value)} /></div>
                  <div><label className={labelClass}>Registered</label>
                    <input className={inputClass} value={r.registeredOn ?? ''} placeholder="2026-02-18"
                      onChange={e => updateRow('registrations', i, 'registeredOn', e.target.value)} /></div>
                  <div><label className={labelClass}>Expires</label>
                    <input className={inputClass} value={r.expiresOn ?? ''} placeholder="2027-02-18"
                      onChange={e => updateRow('registrations', i, 'expiresOn', e.target.value)} /></div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1"><label className={labelClass}>Account</label>
                      <input className={inputClass} value={r.accountEmail ?? ''}
                        onChange={e => updateRow('registrations', i, 'accountEmail', e.target.value)} /></div>
                    <button type="button" onClick={() => removeRow('registrations', i)} className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30">x</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'environments' && (
        <div className={sectionClass}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Environments</h2>
            <button type="button" onClick={addEnvironment} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20">
              + Add Environment
            </button>
          </div>

          {formData.environments.length === 0 ? (
            <p className="text-white/40">No environments configured</p>
          ) : (
            <div className="space-y-4">
              {formData.environments.map((env, index) => (
                <div key={index} className="border border-white/10 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className={labelClass}>Type</label>
                      <select
                        value={env.type}
                        onChange={e => updateEnvironment(index, 'type', e.target.value)}
                        className={inputClass}
                      >
                        {ENV_TYPES.map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelClass}>URL</label>
                      <input
                        type="url"
                        value={env.url}
                        onChange={e => updateEnvironment(index, 'url', e.target.value)}
                        className={inputClass}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label className={labelClass}>Notes</label>
                        <input
                          type="text"
                          value={env.notes}
                          onChange={e => updateEnvironment(index, 'notes', e.target.value)}
                          className={inputClass}
                          placeholder="Notes"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeEnvironment(index)}
                        className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30"
                      >
                        x
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Links Tab */}
      {activeTab === 'links' && (
        <div className={sectionClass}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Links Registry</h2>
            <button type="button" onClick={addLink} className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20">
              + Add Link
            </button>
          </div>
          <p className="text-white/40 text-sm">Add links to repos, trackers, design tools, hosting consoles, etc.</p>

          {formData.links.length === 0 ? (
            <p className="text-white/40">No links added</p>
          ) : (
            <div className="space-y-4">
              {formData.links.map((link, index) => (
                <div key={index} className="border border-white/10 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div>
                      <label className={labelClass}>Type</label>
                      <select
                        value={link.type}
                        onChange={e => updateLink(index, 'type', e.target.value)}
                        className={inputClass}
                      >
                        {LINK_TYPES.map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Label</label>
                      <input
                        type="text"
                        value={link.label}
                        onChange={e => updateLink(index, 'label', e.target.value)}
                        className={inputClass}
                        placeholder="Display name"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelClass}>URL</label>
                      <input
                        type="url"
                        value={link.url}
                        onChange={e => updateLink(index, 'url', e.target.value)}
                        className={inputClass}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label className={labelClass}>Notes</label>
                        <input
                          type="text"
                          value={link.notes}
                          onChange={e => updateLink(index, 'notes', e.target.value)}
                          className={inputClass}
                          placeholder="Notes"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLink(index)}
                        className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30"
                      >
                        x
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Instructions Tab */}
      {activeTab === 'instructions' && (
        <div className={sectionClass}>
          <h2 className="text-lg font-semibold text-white">Instructions & Runbooks</h2>
          <p className="text-white/40 text-sm">Markdown supported for all fields</p>

          {(['localSetupMd', 'deployMd', 'testingMd', 'runbookMd', 'knownIssuesMd'] as const).map(field => (
            <div key={field}>
              <label className={labelClass}>
                {field === 'localSetupMd' ? 'Local Setup' :
                 field === 'deployMd' ? 'Deployment' :
                 field === 'testingMd' ? 'Testing' :
                 field === 'runbookMd' ? 'Runbook' : 'Known Issues'}
              </label>
              <textarea
                value={formData.instructions[field]}
                onChange={e => setFormData(prev => ({
                  ...prev,
                  instructions: { ...prev.instructions, [field]: e.target.value }
                }))}
                className={`${inputClass} h-40 font-mono text-sm`}
                placeholder="Markdown content..."
              />
            </div>
          ))}
        </div>
      )}

      {/* Documentation Tab */}
      {activeTab === 'docs' && (
        <div className={sectionClass}>
          <h2 className="text-lg font-semibold text-white">Developer Documentation</h2>
          <p className="text-white/40 text-sm">Critical documentation for developers. Markdown supported.</p>

          <div>
            <label className={labelClass}>Environment Variables Template</label>
            <p className="text-white/40 text-xs mb-2">Document all required env vars for .env.example files</p>
            <textarea
              value={formData.documentation.envVarsTemplate}
              onChange={e => setFormData(prev => ({
                ...prev,
                documentation: { ...prev.documentation, envVarsTemplate: e.target.value }
              }))}
              className={`${inputClass} h-48 font-mono text-sm`}
              placeholder="## Environment Variables..."
            />
          </div>

          <div>
            <label className={labelClass}>Database Schema</label>
            <p className="text-white/40 text-xs mb-2">Document the Prisma schema or add ERD links</p>
            <textarea
              value={formData.documentation.databaseSchema}
              onChange={e => setFormData(prev => ({
                ...prev,
                documentation: { ...prev.documentation, databaseSchema: e.target.value }
              }))}
              className={`${inputClass} h-40 font-mono text-sm`}
              placeholder="## Database Schema..."
            />
          </div>

          <div>
            <label className={labelClass}>API Endpoints</label>
            <p className="text-white/40 text-xs mb-2">Quick reference of all API routes</p>
            <textarea
              value={formData.documentation.apiEndpoints}
              onChange={e => setFormData(prev => ({
                ...prev,
                documentation: { ...prev.documentation, apiEndpoints: e.target.value }
              }))}
              className={`${inputClass} h-40 font-mono text-sm`}
              placeholder="## API Endpoints..."
            />
          </div>

          <div>
            <label className={labelClass}>Test Users / Seed Data</label>
            <p className="text-white/40 text-xs mb-2">Document test accounts and how to seed them</p>
            <textarea
              value={formData.documentation.seedData}
              onChange={e => setFormData(prev => ({
                ...prev,
                documentation: { ...prev.documentation, seedData: e.target.value }
              }))}
              className={`${inputClass} h-40 font-mono text-sm`}
              placeholder="## Test Users & Seed Data..."
            />
          </div>

          <div>
            <label className={labelClass}>Changelog</label>
            <p className="text-white/40 text-xs mb-2">Track what changed between versions</p>
            <textarea
              value={formData.documentation.changelog}
              onChange={e => setFormData(prev => ({
                ...prev,
                documentation: { ...prev.documentation, changelog: e.target.value }
              }))}
              className={`${inputClass} h-40 font-mono text-sm`}
              placeholder="## Changelog..."
            />
          </div>

          <div>
            <label className={labelClass}>CI/CD Pipeline</label>
            <p className="text-white/40 text-xs mb-2">GitHub Actions and deployment automation</p>
            <textarea
              value={formData.documentation.cicdPipeline}
              onChange={e => setFormData(prev => ({
                ...prev,
                documentation: { ...prev.documentation, cicdPipeline: e.target.value }
              }))}
              className={`${inputClass} h-40 font-mono text-sm`}
              placeholder="## CI/CD Pipeline..."
            />
          </div>
        </div>
      )}

      {/* Operations Tab */}
      {activeTab === 'operations' && (
        <div className={sectionClass}>
          <h2 className="text-lg font-semibold text-white">Operations</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>SLA</label>
              <input
                type="text"
                value={formData.operations.sla}
                onChange={e => setFormData(prev => ({
                  ...prev,
                  operations: { ...prev.operations, sla: e.target.value }
                }))}
                className={inputClass}
                placeholder="e.g., 99.9% uptime"
              />
            </div>
            <div>
              <label className={labelClass}>Backups</label>
              <input
                type="text"
                value={formData.operations.backups}
                onChange={e => setFormData(prev => ({
                  ...prev,
                  operations: { ...prev.operations, backups: e.target.value }
                }))}
                className={inputClass}
                placeholder="e.g., Daily automated backups"
              />
            </div>
            <div>
              <label className={labelClass}>PII Level</label>
              <select
                value={formData.operations.pii}
                onChange={e => setFormData(prev => ({
                  ...prev,
                  operations: { ...prev.operations, pii: e.target.value as PIILevel }
                }))}
                className={inputClass}
              >
                {PII_LEVELS.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Data Region</label>
              <input
                type="text"
                value={formData.operations.dataRegion}
                onChange={e => setFormData(prev => ({
                  ...prev,
                  operations: { ...prev.operations, dataRegion: e.target.value }
                }))}
                className={inputClass}
                placeholder="e.g., US-East, EU-West"
              />
            </div>
            <div>
              <label className={labelClass}>Secrets Location</label>
              <input
                type="text"
                value={formData.operations.secretsLocation}
                onChange={e => setFormData(prev => ({
                  ...prev,
                  operations: { ...prev.operations, secretsLocation: e.target.value }
                }))}
                className={inputClass}
                placeholder="e.g., 1Password vault: ProjectName"
              />
              <p className="text-white/40 text-xs mt-1">Reference only, do NOT store actual secrets</p>
            </div>
            <div>
              <label className={labelClass}>On-Call Rotation</label>
              <input
                type="text"
                value={formData.operations.onCallRotation}
                onChange={e => setFormData(prev => ({
                  ...prev,
                  operations: { ...prev.operations, onCallRotation: e.target.value }
                }))}
                className={inputClass}
                placeholder="e.g., PagerDuty schedule link"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Incident Process</label>
            <textarea
              value={formData.operations.incidentProcess}
              onChange={e => setFormData(prev => ({
                ...prev,
                operations: { ...prev.operations, incidentProcess: e.target.value }
              }))}
              className={`${inputClass} h-24`}
              placeholder="Describe the incident response process"
            />
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className={sectionClass}>
          {/* Sign-in hints sit above the security fields because this is the
              part somebody opens the page for. It is the same data the
              dashboard tile shows behind its info icon — one record, two
              places to read it. */}
          <label className="flex items-start gap-3 pb-6 border-b border-white/10 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.showOnDashboard}
              onChange={e => setFormData(prev => ({ ...prev, showOnDashboard: e.target.checked }))}
              className="accent-[#ff6b35] w-4 h-4 mt-0.5"
            />
            <span>
              <span className="block text-sm font-medium text-white">Show on the dashboard</span>
              <span className="block text-sm text-white/50">
                A shortcut tile straight to this project. Separate from publishing it on the
                public site — the two answer different questions.
              </span>
            </span>
          </label>

          <div className="pb-6 border-b border-white/10 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-white">How to sign in</h2>
              <p className="mt-1 text-sm text-white/50">
                Which account and which button — the two things actually forgotten at a sign-in
                screen. Name where the password is kept; never type the password itself.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Account</label>
                <input
                  type="text"
                  value={formData.access.account}
                  onChange={e => setFormData(prev => ({ ...prev, access: { ...prev.access, account: e.target.value } }))}
                  className={inputClass}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className={labelClass}>Password lives in</label>
                <input
                  type="text"
                  value={formData.access.vault}
                  onChange={e => setFormData(prev => ({ ...prev, access: { ...prev.access, vault: e.target.value } }))}
                  className={inputClass}
                  placeholder="1Password → Librora admin"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Sign in with</label>
              <div className="flex flex-wrap gap-2">
                {ACCESS_METHODS.map(m => (
                  <label
                    key={m}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 cursor-pointer text-sm text-white"
                  >
                    <input
                      type="checkbox"
                      checked={formData.access.methods.includes(m)}
                      onChange={() => setFormData(prev => ({
                        ...prev,
                        access: {
                          ...prev.access,
                          methods: prev.access.methods.includes(m)
                            ? prev.access.methods.filter(x => x !== m)
                            : [...prev.access.methods, m],
                        },
                      }))}
                      className="accent-[#ff6b35]"
                    />
                    {ACCESS_METHOD_LABELS[m]}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass}>Notes</label>
              <textarea
                value={formData.access.notes}
                onChange={e => setFormData(prev => ({ ...prev, access: { ...prev.access, notes: e.target.value } }))}
                className={`${inputClass} h-20`}
                placeholder="Second factor goes to the phone. The test account is reader-only."
              />
            </div>
          </div>

          <h2 className="text-lg font-semibold text-white">Security</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Authentication Method</label>
              <input
                type="text"
                value={formData.security.authMethod}
                onChange={e => setFormData(prev => ({
                  ...prev,
                  security: { ...prev.security, authMethod: e.target.value }
                }))}
                className={inputClass}
                placeholder="e.g., OAuth 2.0, JWT"
              />
            </div>
            <div>
              <label className={labelClass}>Data Encryption</label>
              <input
                type="text"
                value={formData.security.dataEncryption}
                onChange={e => setFormData(prev => ({
                  ...prev,
                  security: { ...prev.security, dataEncryption: e.target.value }
                }))}
                className={inputClass}
                placeholder="e.g., AES-256 at rest, TLS in transit"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Compliance Notes</label>
            <textarea
              value={formData.security.complianceNotes}
              onChange={e => setFormData(prev => ({
                ...prev,
                security: { ...prev.security, complianceNotes: e.target.value }
              }))}
              className={`${inputClass} h-24`}
              placeholder="e.g., GDPR, HIPAA, SOC 2 requirements"
            />
          </div>
        </div>
      )}

      {/* Submit */}
      <div className="flex gap-4 pt-4 border-t border-white/10">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving...' : mode === 'create' ? 'Create Project' : 'Save Changes'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
