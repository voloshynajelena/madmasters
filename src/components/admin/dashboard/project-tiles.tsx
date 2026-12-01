'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { DashboardTile } from '@/lib/dashboard-tiles';

/**
 * The project shortcuts on the dashboard.
 *
 * Two modes rather than one. In view mode a tile is a link and nothing else:
 * click it and you are on the project, which is the whole reason for the
 * dashboard. Editing is behind a button because a grid whose tiles move when
 * you mean to click them is a grid you stop trusting — and that is exactly
 * what a permanently draggable tile does on a trackpad.
 *
 * Four across on a wide screen, then three, two and one as it narrows. The
 * tile is square-ish and the logo is the biggest thing in it, because the
 * logo is what is actually recognised; the name is confirmation, not
 * identification.
 */

const METHOD_LABELS: Record<string, string> = {
  google: 'Google',
  apple: 'Apple',
  github: 'GitHub',
  email: 'Email & password',
  sso: 'SSO',
};

const METHOD_ORDER = ['google', 'apple', 'github', 'email', 'sso'] as const;

/** Short enough to read at a glance in a corner badge. */
const COMPONENT_GLYPHS: Record<string, string> = {
  web: 'Web',
  'mobile-ios': 'iOS',
  'mobile-android': 'Android',
  'mobile-cross': 'Mobile',
  'ios-widget': 'Widget',
  'ios-live-activity': 'Live',
  watch: 'Watch',
  'browser-extension': 'Ext',
  api: 'API',
  functions: 'Fn',
  cli: 'CLI',
  desktop: 'Desktop',
  bot: 'Bot',
  infra: 'Infra',
};

export function ProjectTiles() {
  const [tiles, setTiles] = useState<DashboardTile[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /// Which tile's hints are open. One at a time, by key, so that opening a
  /// second closes the first without any outside-click plumbing.
  const [openHints, setOpenHints] = useState<string | null>(null);
  const [accessFor, setAccessFor] = useState<DashboardTile | null>(null);
  const dragKey = useRef<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/dashboard-tiles');
      if (!res.ok) throw new Error(`Could not load projects (${res.status})`);
      const data = await res.json();
      setTiles(data.tiles ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load projects');
      setTiles([]);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const persistOrder = async (next: DashboardTile[]) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/dashboard-tiles', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tileOrder: next.map(t => t.key) }),
      });
      if (!res.ok) throw new Error('Order was not saved');
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Order was not saved');
      // Put the list back the way the server still has it rather than leaving
      // a layout on screen that no longer matches what is stored.
      void load();
    } finally {
      setSaving(false);
    }
  };

  const drop = (targetKey: string) => {
    const from = dragKey.current;
    dragKey.current = null;
    if (!from || from === targetKey || !tiles) return;
    const next = tiles.slice();
    const fromIndex = next.findIndex(t => t.key === from);
    const toIndex = next.findIndex(t => t.key === targetKey);
    if (fromIndex < 0 || toIndex < 0) return;
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setTiles(next);
    void persistOrder(next);
  };

  if (tiles === null) {
    return <div className="h-40 rounded-xl bg-surface border border-border animate-pulse" />;
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">
          Projects
          <span className="ml-2 text-sm font-normal text-text-muted">{tiles.length}</span>
        </h2>
        <div className="flex items-center gap-3">
          {saving && <span className="text-xs text-text-muted">Saving…</span>}
          <button
            onClick={() => { setEditing(e => !e); setOpenHints(null); }}
            className="px-3 py-1.5 text-sm rounded-lg bg-surface border border-border text-foreground hover:bg-surface-hover transition-colors"
          >
            {editing ? 'Done' : 'Arrange'}
          </button>
        </div>
      </div>

      {error && (
        <p className="mb-4 text-sm text-red-500">{error}</p>
      )}

      {editing && (
        <p className="mb-4 text-sm text-text-muted">
          Drag a tile to move it. The person icon holds sign-in hints — which account and
          which button, never the password.
        </p>
      )}

      {tiles.length === 0 ? (
        <p className="text-text-muted text-sm">No projects yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tiles.map(tile => (
            <Tile
              key={tile.key}
              tile={tile}
              editing={editing}
              hintsOpen={openHints === tile.key}
              onToggleHints={() => setOpenHints(k => (k === tile.key ? null : tile.key))}
              onEditAccess={() => setAccessFor(tile)}
              onDragStart={() => { dragKey.current = tile.key; }}
              onDrop={() => drop(tile.key)}
            />
          ))}
        </div>
      )}

      {accessFor && (
        <AccessDialog
          tile={accessFor}
          onClose={() => setAccessFor(null)}
          onSaved={access => {
            setTiles(ts => (ts ?? []).map(t => (t.key === accessFor.key ? { ...t, access } : t)));
            setAccessFor(null);
          }}
        />
      )}
    </section>
  );
}

function Tile({
  tile,
  editing,
  hintsOpen,
  onToggleHints,
  onEditAccess,
  onDragStart,
  onDrop,
}: {
  tile: DashboardTile;
  editing: boolean;
  hintsOpen: boolean;
  onToggleHints: () => void;
  onEditAccess: () => void;
  onDragStart: () => void;
  onDrop: () => void;
}) {
  const hasAccess = Boolean(
    tile.access?.account || tile.access?.methods?.length || tile.access?.vault || tile.access?.notes
  );
  // A project with nothing deployed still deserves a working tile, so it
  // leads to its own page in the knowledge base instead of nowhere.
  const href = tile.url ?? `/admin/projects/${tile.id}`;
  const external = Boolean(tile.url);

  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <Logo tile={tile} />
        {!editing && hasAccess && (
          <button
            onClick={e => { e.preventDefault(); e.stopPropagation(); onToggleHints(); }}
            title="Sign-in hints"
            aria-label="Sign-in hints"
            className="shrink-0 w-7 h-7 rounded-full grid place-items-center text-text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
          >
            <InfoIcon className="w-4 h-4" />
          </button>
        )}
        {editing && (
          <button
            onClick={e => { e.preventDefault(); e.stopPropagation(); onEditAccess(); }}
            title="Sign-in hints"
            aria-label="Edit sign-in hints"
            className={`shrink-0 w-7 h-7 rounded-full grid place-items-center transition-colors ${
              hasAccess
                ? 'text-accent hover:bg-accent/10'
                : 'text-text-muted hover:text-foreground hover:bg-surface-hover'
            }`}
          >
            <PersonIcon className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="mt-3 min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            title={tile.published ? 'Published' : 'Not published'}
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${tile.published ? 'bg-emerald-500' : 'bg-text-muted/40'}`}
          />
          <h3 className="font-semibold text-foreground truncate">{tile.name}</h3>
        </div>
        {tile.oneLiner && (
          <p className="mt-0.5 text-xs text-text-muted line-clamp-2">{tile.oneLiner}</p>
        )}
      </div>

      {tile.components.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {tile.components.slice(0, 4).map((c, i) => (
            <span
              key={`${c.kind}-${i}`}
              title={c.name}
              className="px-1.5 py-0.5 rounded text-[10px] bg-surface-hover text-text-muted"
            >
              {COMPONENT_GLYPHS[c.kind] ?? c.kind}
            </span>
          ))}
          {tile.components.length > 4 && (
            <span className="px-1.5 py-0.5 text-[10px] text-text-muted">
              +{tile.components.length - 4}
            </span>
          )}
        </div>
      )}
    </>
  );

  const shell =
    'relative flex flex-col p-4 rounded-xl bg-surface border border-border transition-all min-h-[9.5rem]';

  return (
    <div className="relative">
      {editing ? (
        <div
          draggable
          onDragStart={onDragStart}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); onDrop(); }}
          className={`${shell} cursor-grab active:cursor-grabbing hover:border-accent/50`}
        >
          {body}
        </div>
      ) : external ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className={`${shell} hover:bg-surface-hover hover:border-accent/40`}
        >
          {body}
        </a>
      ) : (
        <Link href={href} className={`${shell} hover:bg-surface-hover hover:border-accent/40`}>
          {body}
        </Link>
      )}

      {hintsOpen && <AccessHints tile={tile} onClose={onToggleHints} />}
    </div>
  );
}

function Logo({ tile }: { tile: DashboardTile }) {
  if (tile.logo) {
    // A plate behind the mark, with padding, rather than the image filling the
    // box. Half of these are app icons with their own background and half are
    // flat marks; without a plate the flat ones dissolve into the tile and the
    // row stops looking like a row.
    return (
      <span className="w-10 h-10 rounded-lg grid place-items-center bg-white/[0.06] border border-white/10 p-1.5 shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={tile.logo} alt="" className="max-w-full max-h-full object-contain" />
      </span>
    );
  }
  // A project with no logo gets its initials rather than a broken frame.
  const initials = tile.name
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();
  return (
    <span className="w-10 h-10 rounded-lg grid place-items-center bg-surface-hover text-text-muted text-sm font-semibold">
      {initials}
    </span>
  );
}

/** What is shown in view mode: the hints, read-only. */
function AccessHints({ tile, onClose }: { tile: DashboardTile; onClose: () => void }) {
  const a = tile.access ?? {};
  const methods = (a.methods ?? []).map(m => METHOD_LABELS[m] ?? m);
  return (
    <div className="absolute top-12 right-2 z-30 w-64 p-3 rounded-lg bg-background border border-border shadow-xl text-sm">
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="font-medium text-foreground">How to sign in</span>
        <button onClick={onClose} aria-label="Close" className="text-text-muted hover:text-foreground">×</button>
      </div>
      <dl className="space-y-1.5">
        {a.account && (
          <div><dt className="text-xs text-text-muted">Account</dt><dd className="text-foreground break-all">{a.account}</dd></div>
        )}
        {methods.length > 0 && (
          <div><dt className="text-xs text-text-muted">Sign in with</dt><dd className="text-foreground">{methods.join(' · ')}</dd></div>
        )}
        {a.vault && (
          <div><dt className="text-xs text-text-muted">Password lives in</dt><dd className="text-foreground">{a.vault}</dd></div>
        )}
        {a.notes && (
          <div><dt className="text-xs text-text-muted">Notes</dt><dd className="text-foreground whitespace-pre-wrap">{a.notes}</dd></div>
        )}
      </dl>
    </div>
  );
}

/** The editor, reached from the person icon while arranging. */
function AccessDialog({
  tile,
  onClose,
  onSaved,
}: {
  tile: DashboardTile;
  onClose: () => void;
  onSaved: (access: DashboardTile['access']) => void;
}) {
  const [account, setAccount] = useState(tile.access?.account ?? '');
  const [methods, setMethods] = useState<string[]>(tile.access?.methods ?? []);
  const [vault, setVault] = useState(tile.access?.vault ?? '');
  const [notes, setNotes] = useState(tile.access?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (m: string) =>
    setMethods(ms => (ms.includes(m) ? ms.filter(x => x !== m) : [...ms, m]));

  const save = async () => {
    setSaving(true);
    setError(null);
    const access = {
      account: account.trim() || undefined,
      methods: methods.length ? methods : undefined,
      vault: vault.trim() || undefined,
      notes: notes.trim() || undefined,
    };
    try {
      const res = await fetch(`/api/admin/projects/${tile.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not save');
      onSaved(access);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const input =
    'w-full px-3 py-2 rounded-lg bg-surface border border-border text-sm text-foreground ' +
    'placeholder:text-text-muted/60 focus:border-accent outline-none transition-colors';

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-background border border-border p-5 space-y-4"
      >
        <div>
          <h3 className="font-semibold text-foreground">Sign-in hints — {tile.name}</h3>
          <p className="mt-1 text-xs text-text-muted">
            What is forgotten at a sign-in screen is which button and which account, not the
            password. Keep the password in your password manager and name it here.
          </p>
        </div>

        <label className="block">
          <span className="block text-xs font-medium text-text-muted mb-1">Account</span>
          <input className={input} value={account} placeholder="you@example.com"
            onChange={e => setAccount(e.target.value)} />
        </label>

        <div>
          <span className="block text-xs font-medium text-text-muted mb-1.5">Sign in with</span>
          <div className="flex flex-wrap gap-2">
            {METHOD_ORDER.map(m => (
              <label key={m} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface border border-border cursor-pointer text-sm text-foreground">
                <input type="checkbox" checked={methods.includes(m)} onChange={() => toggle(m)} className="accent-[#ff6b35]" />
                {METHOD_LABELS[m]}
              </label>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="block text-xs font-medium text-text-muted mb-1">Password lives in</span>
          <input className={input} value={vault} placeholder="1Password → Librora admin"
            onChange={e => setVault(e.target.value)} />
        </label>

        <label className="block">
          <span className="block text-xs font-medium text-text-muted mb-1">Notes</span>
          <textarea className={`${input} resize-y`} rows={2} value={notes}
            placeholder="Second factor goes to the phone. Test account is reader-only."
            onChange={e => setNotes(e.target.value)} />
        </label>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg text-text-muted hover:text-foreground">
            Cancel
          </button>
          <button onClick={save} disabled={saving}
            className="px-4 py-2 text-sm rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function PersonIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}
