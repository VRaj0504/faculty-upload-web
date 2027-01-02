import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminCall, errText, when } from './api';
import { Loading, Modal, Msg, PageHead, Tag } from './ui';

type Teacher = {
  email: string;
  name: string;
  department: string;
  initials: string;
  nonTeaching: boolean;
  canEditTimetables: boolean;
  hideFromDirectory: boolean;
  hasAccount: boolean;
  lastActive: number | null;
};
type Entry = { initials: string; name: string; email: string };
type Data = { teachers: Teacher[]; legend: Entry[]; departments: string[] };
type Form = Omit<Teacher, 'hasAccount' | 'lastActive'> & { isNew: boolean };

const FILTERS = [
  ['all', 'Everyone'],
  ['never', 'Never signed in'],
  ['editors', 'Can edit timetables'],
  ['nonTeaching', 'Non-teaching'],
  ['noInitials', 'No initials'],
] as const;
type Filter = (typeof FILTERS)[number][0];

const OTHER = '__other';
const blank = (): Form => ({ isNew: true, email: '', name: '', department: '', initials: '', nonTeaching: false, canEditTimetables: false, hideFromDirectory: false });

export default function Teachers() {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [form, setForm] = useState<Form | null>(null);
  const [deptOther, setDeptOther] = useState(false);
  const [busy, setBusy] = useState(false);
  const [entry, setEntry] = useState<{ initials: string; name: string; old: string } | null>(null);

  const load = () => adminCall<Data>('teachers').then(setData, (e) => setErr(errText(e)));
  useEffect(() => {
    load();
  }, []);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data?.teachers ?? []).filter((x) => {
      if (filter === 'never' && x.hasAccount) return false;
      if (filter === 'editors' && !x.canEditTimetables) return false;
      if (filter === 'nonTeaching' && !x.nonTeaching) return false;
      if (filter === 'noInitials' && x.initials) return false;
      return !t || x.name.toLowerCase().includes(t) || x.email.includes(t) || x.initials.toLowerCase().includes(t);
    });
  }, [data, q, filter]);

  const open = (f: Form) => {
    setErr('');
    setOk('');
    setForm(f);
    setDeptOther(!!f.department && !(data?.departments ?? []).includes(f.department));
  };

  const save = async () => {
    if (!form) return;
    setBusy(true);
    setErr('');
    try {
      await adminCall('teacherSave', { ...form });
      setOk(form.isNew ? `${form.name} added. They can sign in to the portal now.` : `${form.name} saved.`);
      setForm(null);
      await load();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (t: Teacher) => {
    if (!window.confirm(`Remove ${t.name || t.email}?\n\nThey lose portal access right away and are signed out everywhere. Their timetable initials stay, so old timetables still show their name.`)) return;
    setBusy(true);
    setErr('');
    try {
      await adminCall('teacherRemove', { email: t.email });
      setOk(`${t.name || t.email} removed.`);
      await load();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const saveEntry = async () => {
    if (!entry) return;
    setBusy(true);
    setErr('');
    try {
      await adminCall('legendSave', { initials: entry.initials, name: entry.name, oldInitials: entry.old });
      setOk(`${entry.initials} saved. Timetables show the new name right away.`);
      setEntry(null);
      await load();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const removeEntry = async (e: Entry) => {
    if (!window.confirm(`Remove ${e.initials} (${e.name})? Timetables that use ${e.initials} will show the initials instead of the name.`)) return;
    setBusy(true);
    try {
      await adminCall('legendRemove', { initials: e.initials });
      await load();
    } catch (x) {
      setErr(errText(x));
    } finally {
      setBusy(false);
    }
  };

  const closeForm = useCallback(() => setForm(null), []);
  const closeEntry = useCallback(() => setEntry(null), []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  return (
    <div className="adm-page">
      <PageHead
        title="Teachers"
        sub="Add a teacher and they can sign in straight away. Initials connect them to class timetables."
        right={<button type="button" onClick={() => open(blank())}>+ Add teacher</button>}
      />
      <Msg
        err={form ? '' : err}
        ok={ok}
        onRetry={data ? undefined : () => {
          setErr('');
          load();
        }}
      />

      {form && (
        <Modal title={form.isNew ? 'Add a teacher' : `Edit ${form.name || form.email}`} onClose={closeForm}>
          <Msg err={err} />
          <div className="adm-form-grid">
            <div>
              <label htmlFor="t-email">Institute email</label>
              <input id="t-email" type="email" autoFocus={form.isNew} value={form.email} disabled={!form.isNew} onChange={(e) => set('email', e.target.value.trim().toLowerCase())} placeholder="name@iiitsurat.ac.in" />
            </div>
            <div>
              <label htmlFor="t-name">Full name</label>
              <input id="t-name" autoFocus={!form.isNew} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Dr. Firstname Lastname" />
            </div>
            <div>
              <label htmlFor="t-dept">Department</label>
              <select
                id="t-dept"
                value={deptOther ? OTHER : form.department}
                onChange={(e) => {
                  if (e.target.value === OTHER) {
                    setDeptOther(true);
                    set('department', '');
                  } else {
                    setDeptOther(false);
                    set('department', e.target.value);
                  }
                }}
              >
                <option value="">Not set</option>
                {(data?.departments ?? []).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
                <option value={OTHER}>Other…</option>
              </select>
              {deptOther && <input style={{ marginTop: '0.5rem' }} value={form.department} onChange={(e) => set('department', e.target.value)} placeholder="Department name" />}
            </div>
            <div>
              <label htmlFor="t-ini">Timetable initials</label>
              <input id="t-ini" value={form.initials} onChange={(e) => set('initials', e.target.value.toUpperCase())} placeholder="e.g. AS" maxLength={12} />
              <p className="res-hint">Exactly as written in the class timetable.</p>
            </div>
          </div>
          <div className="adm-checks">
            <label><input type="checkbox" checked={form.canEditTimetables} disabled={form.nonTeaching} onChange={(e) => set('canEditTimetables', e.target.checked)} /> Can edit class timetables</label>
            <label><input type="checkbox" checked={form.nonTeaching} onChange={(e) => setForm((f) => (f ? { ...f, nonTeaching: e.target.checked, canEditTimetables: e.target.checked ? false : f.canEditTimetables } : f))} /> Non-teaching staff</label>
            <label><input type="checkbox" checked={form.hideFromDirectory} onChange={(e) => set('hideFromDirectory', e.target.checked)} /> Hide from the faculty directory</label>
          </div>
          <div className="adm-actions">
            <button type="button" onClick={save} disabled={busy || !form.email || !form.name.trim()}>{busy ? 'Saving…' : form.isNew ? 'Add teacher' : 'Save'}</button>
            <button type="button" className="button-secondary" onClick={closeForm} disabled={busy}>Cancel</button>
          </div>
        </Modal>
      )}

      <section className="card adm-card">
        <div className="adm-toolbar">
          <input placeholder="Search name, email or initials" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} aria-label="Filter">
            {FILTERS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <span className="adm-muted">{data ? `${shown.length} of ${data.teachers.length}` : ''}</span>
        </div>
        {!data ? (
          err ? <p className="adm-muted">Not loaded yet.</p> : <Loading />
        ) : shown.length === 0 ? (
          <p className="adm-muted">No teachers match.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Initials</th>
                  <th>Access</th>
                  <th>Last active</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map((t) => (
                  <tr key={t.email}>
                    <td>
                      <b>{t.name || '(no name)'}</b>
                      <small>{t.email}</small>
                    </td>
                    <td>{t.department || <span className="adm-muted">–</span>}</td>
                    <td>{t.initials ? <code>{t.initials}</code> : <Tag tone="peach">None</Tag>}</td>
                    <td>
                      <div className="adm-tags">
                        {t.canEditTimetables && <Tag tone="blue">Timetables</Tag>}
                        {t.nonTeaching && <Tag tone="grey">Non-teaching</Tag>}
                        {t.hideFromDirectory && <Tag tone="grey">Hidden</Tag>}
                        {!t.canEditTimetables && !t.nonTeaching && !t.hideFromDirectory && <span className="adm-muted">Teacher</span>}
                      </div>
                    </td>
                    <td>{t.hasAccount ? when(t.lastActive) : <Tag tone="yellow">Not signed in</Tag>}</td>
                    <td className="adm-row-actions">
                      <button type="button" className="button-secondary" onClick={() => open({ ...t, isNew: false })}>Edit</button>
                      <button type="button" className="adm-danger-link" onClick={() => remove(t)} disabled={busy}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card adm-card">
        <div className="adm-card-head">
          <div>
            <h2>Timetable initials</h2>
            <p className="adm-muted">The names students and teachers see in place of initials. Ones linked to a teacher change from the list above.</p>
          </div>
          <button type="button" className="button-secondary" onClick={() => setEntry({ initials: '', name: '', old: '' })}>+ Add initials</button>
        </div>
        {entry && (
          <Modal title={entry.old ? `Edit ${entry.old}` : 'Add initials'} onClose={closeEntry}>
            <Msg err={err} />
            <div className="adm-inline-form">
            <input placeholder="Initials" autoFocus value={entry.initials} onChange={(e) => setEntry({ ...entry, initials: e.target.value.toUpperCase() })} maxLength={12} />
            <input placeholder="Full name" value={entry.name} onChange={(e) => setEntry({ ...entry, name: e.target.value })} />
            <button type="button" onClick={saveEntry} disabled={busy || !entry.initials.trim() || !entry.name.trim()}>Save</button>
            <button type="button" className="button-secondary" onClick={closeEntry}>Cancel</button>
            </div>
          </Modal>
        )}
        {data && (
          <div className="adm-chips">
            {data.legend.map((e) => (
              <div key={e.initials} className={`adm-chip${e.email ? ' linked' : ''}`}>
                <code>{e.initials}</code>
                <span>{e.name}</span>
                {e.email ? (
                  <Tag tone="mint">Linked</Tag>
                ) : (
                  <>
                    <button type="button" className="link-button" onClick={() => setEntry({ initials: e.initials, name: e.name, old: e.initials })}>Edit</button>
                    <button type="button" className="adm-danger-link" onClick={() => removeEntry(e)}>Remove</button>
                  </>
                )}
              </div>
            ))}
            {data.legend.length === 0 && <p className="adm-muted">No initials yet. Run the one-time setup script, or add them here.</p>}
          </div>
        )}
      </section>
    </div>
  );
}
