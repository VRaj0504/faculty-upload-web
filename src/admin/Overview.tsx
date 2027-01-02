import { useEffect, useState } from 'react';
import { auth } from '../firebaseConfig';
import { adminCall, errText, stamp } from './api';
import { OP_LABEL } from './catalog';
import { Loading, Msg, PageHead } from './ui';
import type { Tab } from '../nav';

type LogRow = { id: string; at: number | null; byEmail: string; byName: string; op: string; target: string };
type Data = {
  students: number | null;
  faculty: number | null;
  admins: number | null;
  openComplaints: number | null;
  activeSos: number | null;
  plusActive: number | null;
  opensToday: number;
  opensYesterday: number;
  ownerSet: boolean;
  featuresOff: number;
  bannerOn: boolean;
  recent: LogRow[];
};

// The last numbers seen in this tab show at once while fresh ones load.
const KEEP = 'cg-admin-overview';
const readKept = (): Data | null => {
  try {
    return JSON.parse(sessionStorage.getItem(`${KEEP}:${auth.currentUser?.uid}`) || 'null');
  } catch {
    return null;
  }
};

const n = (v: number | null) => (v === null ? '–' : v.toLocaleString('en-IN'));

export default function Overview({ onOpen }: { onOpen: (t: Tab) => void }) {
  const [d, setD] = useState<Data | null>(readKept);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = () => {
    setErr('');
    setBusy(true);
    adminCall<Data>('overview')
      .then(
        (x) => {
          setD(x);
          try {
            sessionStorage.setItem(`${KEEP}:${auth.currentUser?.uid}`, JSON.stringify(x));
          } catch {
            return;
          }
        },
        (e) => setErr(errText(e)),
      )
      .finally(() => setBusy(false));
  };
  useEffect(load, []);

  const tiles: { label: string; value: string; sub?: string; tone: string; go?: Tab; alert?: boolean }[] = d
    ? [
        { label: 'Students', value: n(d.students), sub: 'with an account', tone: 'blue', go: 'adminStudents' },
        { label: 'Teachers', value: n(d.faculty), sub: 'on the teacher list', tone: 'mint', go: 'adminTeachers' },
        { label: 'App opens today', value: n(d.opensToday), sub: `${n(d.opensYesterday)} yesterday`, tone: 'lilac', go: 'appHealth' },
        { label: 'Active SOS', value: n(d.activeSos), tone: 'pink', go: 'sos', alert: (d.activeSos ?? 0) > 0 },
        { label: 'Open complaints', value: n(d.openComplaints), tone: 'peach', go: 'complaints' },
        { label: 'Plus members', value: n(d.plusActive), sub: 'paid and active', tone: 'yellow' },
        { label: 'Admins', value: n(d.admins), tone: 'blue', go: 'adminRoles' },
        { label: 'Features off', value: String(d.featuresOff), sub: d.bannerOn ? 'Banner is showing' : 'No banner', tone: 'mint', go: 'adminFeatures' },
      ]
    : [];

  return (
    <div className="adm-page">
      <PageHead
        title="Admin overview"
        sub="Everything across the app and the faculty portal."
        right={<button type="button" className="button-secondary" onClick={load} disabled={busy}>{busy ? 'Updating…' : 'Refresh'}</button>}
      />
      <Msg err={err} onRetry={busy ? undefined : load} />
      {!d && !err && <Loading />}
      {d && (
        <>
          <div className="adm-tiles">
            {tiles.map((t) => (
              <button
                type="button"
                key={t.label}
                className={`adm-tile${t.alert ? ' adm-tile-alert' : ''}`}
                style={{ background: `var(--tone-${t.tone}-bg)`, color: `var(--tone-${t.tone}-fg)` }}
                onClick={() => t.go && onOpen(t.go)}
                disabled={!t.go}
              >
                <span className="adm-tile-label">{t.label}</span>
                <span className="adm-tile-value">{t.value}</span>
                {t.sub && <span className="adm-tile-sub">{t.sub}</span>}
              </button>
            ))}
          </div>

          <div className="adm-grid2">
            <section className="card adm-card">
              <h2>Quick actions</h2>
              <div className="adm-quick">
                <button type="button" onClick={() => onOpen('adminTeachers')}>Add a teacher</button>
                <button type="button" className="button-secondary" onClick={() => onOpen('adminStudents')}>Find a student</button>
                <button type="button" className="button-secondary" onClick={() => onOpen('adminFeatures')}>Show a banner</button>
                <button type="button" className="button-secondary" onClick={() => onOpen('adminRoles')}>Give someone access</button>
                <button type="button" className="button-secondary" onClick={() => onOpen('timetable')}>Class timetables</button>
                <button type="button" className="button-secondary" onClick={() => onOpen('notices')}>Post a notice</button>
              </div>
            </section>

            <section className="card adm-card">
              <div className="adm-card-head">
                <h2>Recent admin changes</h2>
                <button type="button" className="link-button" onClick={() => onOpen('adminLog')}>See all</button>
              </div>
              {d.recent.length === 0 ? (
                <p className="adm-muted">Nothing yet.</p>
              ) : (
                <ul className="adm-feed">
                  {d.recent.map((r) => (
                    <li key={r.id}>
                      <b>{OP_LABEL[r.op] ?? r.op}</b> <span>{r.target}</span>
                      <small>{r.byName || r.byEmail} · {stamp(r.at)}</small>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
