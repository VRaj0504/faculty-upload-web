import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { auth } from './firebaseConfig';
import { Icon } from './icons';
import { findTab, navFor, toneVars, type Tab } from './nav';

export type Profile = { name: string; email: string };

export const initialsOf = (name: string) =>
  name
    .replace(/^(dr|prof|mr|ms|mrs)\.?\s+/i, '')
    .split(/[\s.@_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?';

export const openHelp = () => window.dispatchEvent(new Event('cg-help'));

export default function Sidebar({
  active,
  onSelect,
  profile,
  medicalWaiting,
  sosCount = null,
  isLeader = false,
  isAdmin = false,
  hidden = new Set<Tab>(),
  offTabs = new Set<Tab>(),
  open,
  onClose,
}: {
  active: Tab;
  onSelect: (tab: Tab) => void;
  profile: Profile;
  medicalWaiting: number | null;
  sosCount?: number | null;
  isLeader?: boolean;
  isAdmin?: boolean;
  hidden?: ReadonlySet<Tab>;
  offTabs?: ReadonlySet<Tab>;
  open: boolean;
  onClose: () => void;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [find, setFind] = useState('');

  // The menu is longer than most screens: bring the open page into view, and again once the page settles.
  useEffect(() => {
    const place = () => {
      const nav = navRef.current;
      const on = nav?.querySelector<HTMLElement>('.nav-item-active');
      if (!nav || !on) return;
      const a = on.getBoundingClientRect();
      const b = nav.getBoundingClientRect();
      if (a.top < b.top || a.bottom > b.bottom) nav.scrollTop += a.top - b.top - nav.clientHeight / 2;
    };
    place();
    const id = window.setTimeout(place, 350);
    return () => window.clearTimeout(id);
  }, [active, isAdmin, isLeader]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    navRef.current?.querySelector<HTMLButtonElement>('.nav-item-active, .nav-item')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const item = (tab: Tab, label: string, icon: Parameters<typeof Icon>[0]['name'], tone: CSSProperties, badge?: number | null) => {
    const isActive = active === tab || findTab(active)?.item.tab === tab;
    return (
      <button
        key={tab}
        type="button"
        className={`nav-item${isActive ? ' nav-item-active' : ''}`}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => onSelect(tab)}
      >
        <span className="nav-item-icon" style={tone}>
          <Icon name={icon} size={16} />
        </span>
        <span className="nav-item-label">{label}</span>
        {offTabs.has(tab) ? <span className="nav-item-off">Off</span> : null}
        {badge ? <span className="nav-item-badge" aria-label={`${badge} waiting`}>{badge}</span> : null}
      </button>
    );
  };

  const groups = navFor(isLeader, isAdmin, hidden);
  const words = find.trim().toLowerCase().split(/\s+/).filter(Boolean);
  // Pages with the word in their name come before pages that only mention it.
  const rank = (label: string) => {
    const l = label.toLowerCase();
    const name = l.split(': ').pop()!;
    return name.startsWith(words[0]) ? 0 : words.every((w) => name.includes(w)) ? 1 : words.every((w) => l.includes(w)) ? 2 : 3;
  };
  const hits = words.length
    ? groups.flatMap((g) =>
        g.items.flatMap((i) => {
          const fits = (...t: string[]) => words.every((w) => t.join(' ').toLowerCase().includes(w));
          const subs = (i.sub ?? []).filter((s) => !hidden.has(s.tab) && fits(s.label, s.hint, i.label));
          if (subs.length) return subs.map((s) => ({ tab: s.tab, label: `${i.label}: ${s.label.replace(/^\d+ · /, '')}`, icon: i.icon, tone: g.tone }));
          return fits(i.label, i.hint, g.label) ? [{ tab: i.tab, label: i.label, icon: i.icon, tone: g.tone }] : [];
        }),
      ).sort((x, y) => rank(x.label) - rank(y.label))
    : null;
  const go = (tab: Tab) => {
    setFind('');
    onSelect(tab);
  };

  return (
    <aside className="sidebar" aria-label="Portal navigation">
      <div className="sidebar-brand">
        <img className="brand-logo" src="/logo.svg" alt="" aria-hidden="true" />
        <div className="brand-text">
          <img className="brand-word" src="/wordmark.png" alt="CollegeGo" />
          <span className="brand-sub">Faculty</span>
        </div>
      </div>

      <div className="nav-find">
        <Icon name="search" size={15} />
        <input
          type="search"
          value={find}
          placeholder="Find a page"
          aria-label="Find a page"
          onChange={(e) => setFind(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && hits?.length) go(hits[0].tab);
            if (e.key === 'Escape' && find) {
              e.stopPropagation();
              setFind('');
            }
          }}
        />
      </div>

      <nav className="sidebar-nav" ref={navRef}>
        {hits ? (
          hits.length ? (
            hits.map((h) => (
              <button key={h.tab} type="button" className="nav-item" onClick={() => go(h.tab)}>
                <span className="nav-item-icon" style={toneVars(h.tone)}>
                  <Icon name={h.icon} size={16} />
                </span>
                <span className="nav-item-label">{h.label}</span>
              </button>
            ))
          ) : (
            <p className="nav-none">No page matches “{find.trim()}”.</p>
          )
        ) : (
          <>
        {item('home', 'Home', 'home', { background: 'var(--surface-alt)', color: 'var(--ink)' })}
        {groups.map((group) => (
          <div className="nav-group" key={group.id} onMouseEnter={group.prefetch} onFocus={group.prefetch}>
            <div className="nav-group-label">
              <span className="nav-group-dot" style={{ background: `var(--tone-${group.tone}-fg)` }} />
              {group.label}
            </div>
            {group.items.map((i) =>
              item(i.tab, i.label, i.icon, toneVars(group.tone), i.tab === 'medicalLeaves' ? medicalWaiting : i.tab === 'sos' ? sosCount || null : null),
            )}
          </div>
        ))}
          </>
        )}
      </nav>

      <button type="button" className="nav-item nav-help" onClick={openHelp}>
        <span className="nav-item-icon" style={{ background: 'var(--surface-alt)', color: 'var(--ink)' }}>
          <Icon name="help" size={16} />
        </span>
        <span className="nav-item-label">Help and report a problem</span>
      </button>

      <div className="sidebar-user">
        <span className="avatar" aria-hidden="true">{initialsOf(profile.name)}</span>
        <div className="sidebar-user-text">
          <div className="sidebar-user-name">{profile.name}</div>
          <div className="sidebar-user-mail">{profile.email}</div>
        </div>
        <button type="button" className="icon-button" onClick={() => auth.signOut()} title="Sign out" aria-label="Sign out">
          <Icon name="logout" size={18} />
        </button>
      </div>
    </aside>
  );
}
