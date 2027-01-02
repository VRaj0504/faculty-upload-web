import { useEffect, useState } from 'react';
import { adminCall, errText } from './api';
import { ROLE_DEFS } from './catalog';
import { Loading, Msg, PageHead, Tag } from './ui';

type Person = { email: string; name: string; owner?: boolean };
type RolesData = { roles: Record<string, Person[]>; ownerEmail: string };
type Who = { email: string; name: string; owner: boolean };
type Teacher = { email: string; name: string };

const OTHER = '__other';

function AddPerson({ teachers, onAdd, busy, anyEmail }: { teachers: Teacher[]; onAdd: (email: string) => void; busy: boolean; anyEmail: boolean }) {
  const [sel, setSel] = useState('');
  const [typed, setTyped] = useState('');
  const email = sel === OTHER ? typed.trim().toLowerCase() : sel;
  return (
    <div className="adm-inline-form">
      <select value={sel} onChange={(e) => setSel(e.target.value)} aria-label="Person">
        <option value="">Choose a teacher…</option>
        {teachers.map((t) => (
          <option key={t.email} value={t.email}>{t.name ? `${t.name} (${t.email})` : t.email}</option>
        ))}
        <option value={OTHER}>{anyEmail ? 'Someone else (type email)…' : 'Type an institute email…'}</option>
      </select>
      {sel === OTHER && <input type="email" placeholder="email address" value={typed} onChange={(e) => setTyped(e.target.value)} />}
      <button
        type="button"
        disabled={busy || !email}
        onClick={() => {
          onAdd(email);
          setSel('');
          setTyped('');
        }}
      >
        Add
      </button>
    </div>
  );
}

export default function Roles() {
  const [data, setData] = useState<RolesData | null>(null);
  const [me, setMe] = useState<Who | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => adminCall<RolesData>('roles').then(setData, (e) => setErr(errText(e)));
  const loadAll = () => {
    setErr('');
    load();
    adminCall<Who>('whoami').then(setMe, () => setMe(null));
    adminCall<{ teachers: Teacher[] }>('teachers').then((d) => setTeachers(d.teachers), () => setTeachers([]));
  };
  useEffect(loadAll, []);

  const change = async (role: string, email: string, on: boolean, label: string) => {
    setBusy(true);
    setErr('');
    setOk('');
    try {
      await adminCall('roleSet', { role, email, on });
      setOk(on ? `${email} added to ${label}.` : `${email} removed from ${label}.`);
      await load();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-page">
      <PageHead title="Roles & access" sub="Who can do what. Changes work straight away; people may need to refresh the page once." />
      <Msg err={err} ok={ok} onRetry={data ? undefined : loadAll} />
      {!data ? (
        !err && <Loading />
      ) : (
        <div className="adm-roles">
          {ROLE_DEFS.map((r) => {
            const list = data.roles[r.key] ?? [];
            const locked = r.ownerOnly && !me?.owner;
            return (
              <section key={r.key} className="card adm-card">
                <div className="adm-card-head">
                  <div>
                    <h2>{r.label} <span className="adm-count">{list.length}</span></h2>
                    <p className="adm-muted">{r.hint}</p>
                  </div>
                  {locked && <Tag tone="grey">Owner only</Tag>}
                </div>
                {list.length === 0 ? (
                  <p className="adm-muted">Nobody yet.</p>
                ) : (
                  <ul className="adm-people">
                    {list.map((p) => (
                      <li key={p.email}>
                        <span>
                          <b>{p.name || p.email}</b>
                          {p.name && <small>{p.email}</small>}
                        </span>
                        {p.owner ? (
                          <Tag tone="blue">Owner</Tag>
                        ) : (
                          !locked && (
                            <button
                              type="button"
                              className="adm-danger-link"
                              disabled={busy}
                              onClick={() => window.confirm(`Remove ${p.name || p.email} from ${r.label}?`) && change(r.key, p.email, false, r.label)}
                            >
                              Remove
                            </button>
                          )
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {!locked && <AddPerson teachers={teachers.filter((t) => !list.some((p) => p.email === t.email))} anyEmail={!r.institute} busy={busy} onAdd={(e) => change(r.key, e, true, r.label)} />}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
