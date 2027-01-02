import { useEffect, useRef, useState } from 'react';
import { adminCall, errText, stamp, when } from './api';
import { Loading, Msg, PageHead, Switch, Tag } from './ui';

type Row = { regNo: string; name: string; branch: string; section: string; admissionYear: number | null };
type Search = { total: number; rows: Row[]; sections: Record<string, string[]>; branches: string[]; years: number[] };
type Account = {
  uid: string;
  profile: boolean;
  name: string;
  email: string;
  phone: string;
  branch: string;
  section: string;
  lastActive: number | null;
  created: number | null;
  disabled: boolean;
  plusTester: boolean;
  plusUntil: number | null;
  plusPlan: string;
};
type Student = Row & { specialization: string; email: string; account: Account | null };

export default function Students() {
  const [q, setQ] = useState('');
  const [branch, setBranch] = useState('');
  const [year, setYear] = useState('');
  const [res, setRes] = useState<Search | null>(null);
  const [pick, setPick] = useState<Student | null>(null);
  const [edit, setEdit] = useState<{ branch: string; section: string } | null>(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const [again, setAgain] = useState(0);

  useEffect(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      adminCall<Search>('studentSearch', { q, branch, year: Number(year) || null }).then(setRes, (e) => setErr(errText(e)));
    }, 250);
    return () => window.clearTimeout(timer.current);
  }, [q, branch, year, again]);

  const openStudent = async (regNo: string) => {
    setErr('');
    setOk('');
    setEdit(null);
    setPick(null);
    try {
      setPick(await adminCall<Student>('studentGet', { regNo }));
    } catch (e) {
      setErr(errText(e));
    }
  };

  const act = async (fn: () => Promise<unknown>, done: string) => {
    if (!pick) return;
    setBusy(true);
    setErr('');
    try {
      await fn();
      setOk(done);
      await openStudent(pick.regNo);
      setRes(await adminCall<Search>('studentSearch', { q, branch, year: Number(year) || null }));
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const sectionsFor = (b: string) => res?.sections[b] ?? [];

  return (
    <div className="adm-page">
      <PageHead title="Students" sub="Find any student on the roster, check their account and fix their class." />
      <Msg
        err={err}
        ok={ok}
        onRetry={res ? undefined : () => {
          setErr('');
          setAgain((n) => n + 1);
        }}
      />
      <div className="adm-split">
        <section className="card adm-card">
          <div className="adm-toolbar">
            <input placeholder="Roll number or name" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
            <select value={branch} onChange={(e) => setBranch(e.target.value)} aria-label="Branch">
              <option value="">All branches</option>
              {(res?.branches ?? ['CSE', 'ECE', 'MNC']).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Batch">
              <option value="">All batches</option>
              {(res?.years ?? []).map((y) => (
                <option key={y} value={y}>Joined {y}</option>
              ))}
            </select>
          </div>
          {!res ? (
            err ? <p className="adm-muted">Not loaded yet.</p> : <Loading />
          ) : (
            <>
              <p className="adm-muted" style={{ margin: '0 0 0.5rem' }}>
                {res.total > res.rows.length ? `Showing ${res.rows.length} of ${res.total}. Search to narrow down.` : `${res.total} students`}
              </p>
              <ul className="adm-list">
                {res.rows.map((r) => (
                  <li key={r.regNo}>
                    <button type="button" className={pick?.regNo === r.regNo ? 'active' : ''} onClick={() => openStudent(r.regNo)}>
                      <code>{r.regNo}</code>
                      <span>{r.name}</span>
                      <small>{r.branch} {r.section}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card adm-card adm-detail">
          {!pick ? (
            <p className="adm-muted">Pick a student to see their details.</p>
          ) : (
            <>
              <div className="adm-card-head">
                <div>
                  <h2>{pick.name}</h2>
                  <p className="adm-muted">
                    <code>{pick.regNo}</code> · {pick.branch} {pick.section}
                    {pick.admissionYear ? ` · joined ${pick.admissionYear}` : ''}
                    {pick.specialization ? ` · ${pick.specialization}` : ''}
                  </p>
                </div>
              </div>

              <dl className="adm-dl">
                <dt>Account</dt>
                <dd>{pick.account ? (pick.account.profile ? <Tag tone="mint">Signed up</Tag> : <Tag tone="yellow">Claimed, no profile</Tag>) : <Tag tone="grey">Not signed up</Tag>}</dd>
                {pick.account && (
                  <>
                    <dt>Email</dt>
                    <dd>{pick.account.email || '–'}</dd>
                    {pick.account.phone && (
                      <>
                        <dt>Phone</dt>
                        <dd>{pick.account.phone}</dd>
                      </>
                    )}
                    <dt>Last active</dt>
                    <dd>{when(pick.account.lastActive)}</dd>
                    <dt>Joined the app</dt>
                    <dd>{stamp(pick.account.created) || '–'}</dd>
                    <dt>Plus</dt>
                    <dd>{pick.account.plusUntil ? `Paid (${pick.account.plusPlan || 'plan'}) until ${new Date(pick.account.plusUntil).toLocaleDateString('en-IN')}` : 'Not paid'}</dd>
                  </>
                )}
              </dl>

              <div className="adm-block">
                <h3>Class</h3>
                {edit ? (
                  <div className="adm-inline-form">
                    <select value={edit.branch} onChange={(e) => setEdit({ branch: e.target.value, section: sectionsFor(e.target.value)[0] ?? '' })} aria-label="Branch">
                      {(res?.branches ?? ['CSE', 'ECE', 'MNC']).map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                    <select value={edit.section} onChange={(e) => setEdit({ ...edit, section: e.target.value })} aria-label="Section">
                      {sectionsFor(edit.branch).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <button type="button" disabled={busy || !edit.section} onClick={() => act(() => adminCall('studentUpdate', { regNo: pick.regNo, ...edit }), `${pick.regNo} moved to ${edit.branch} ${edit.section}.`)}>Save</button>
                    <button type="button" className="button-secondary" onClick={() => setEdit(null)}>Cancel</button>
                  </div>
                ) : (
                  <button type="button" className="button-secondary" onClick={() => setEdit({ branch: pick.branch || 'CSE', section: pick.section })}>Change branch or section</button>
                )}
              </div>

              {pick.account && (
                <div className="adm-block adm-row">
                  <div>
                    <h3>Free Plus access</h3>
                    <p className="adm-muted">Gives every Plus feature without paying. For testers and special cases.</p>
                  </div>
                  <Switch
                    on={pick.account.plusTester}
                    label="Free Plus access"
                    disabled={busy}
                    onChange={(v) => act(() => adminCall('plusSet', { uid: pick.account!.uid, on: v }), v ? 'Plus given.' : 'Plus removed.')}
                  />
                </div>
              )}

              {pick.account && (
                <div className="adm-block adm-danger-zone">
                  <h3>Free this roll number</h3>
                  <p className="adm-muted">
                    Use this when the wrong person signed up with {pick.regNo}. It signs out {pick.account.email || 'that account'} and deletes its student profile, so the right student can sign up.
                  </p>
                  <button
                    type="button"
                    className="adm-danger"
                    disabled={busy}
                    onClick={() =>
                      window.confirm(`Free ${pick.regNo}? ${pick.account?.email || 'The current account'} will be signed out and its student profile deleted.`) &&
                      act(() => adminCall('studentFree', { regNo: pick.regNo }), `${pick.regNo} is free. The right student can sign up now.`)
                    }
                  >
                    Free {pick.regNo}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
