import { useEffect, useMemo, useState } from 'react';
import { adminCall, errText, stamp } from './api';
import { OP_LABEL } from './catalog';
import { Loading, Msg, PageHead } from './ui';

type Row = { id: string; at: number | null; byEmail: string; byName: string; op: string; target: string; detail: Record<string, unknown> };

const KINDS = [
  ['all', 'All changes'],
  ['teacher', 'Teachers'],
  ['initials', 'Initials'],
  ['student', 'Students'],
  ['plus', 'Plus'],
  ['role', 'Roles'],
  ['features', 'Features'],
  ['data', 'Data fixes'],
] as const;

const detailText = (r: Row): string => {
  const d = r.detail ?? {};
  if (r.op.startsWith('role.') && d.role) return String(d.role);
  if (r.op === 'student.edit' && d.to) {
    const to = d.to as { branch?: string; section?: string };
    return `to ${to.branch ?? ''} ${to.section ?? ''}`;
  }
  if ((r.op === 'teacher.add' || r.op === 'teacher.edit') && d.name) return `${d.name}${d.initials ? ` (${d.initials})` : ''}`;
  return '';
};

export default function Log() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('all');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setErr('');
    adminCall<{ rows: Row[]; more: boolean }>('log').then(
      (r) => {
        setRows(r.rows);
        setMore(r.more);
      },
      (e) => setErr(errText(e)),
    );
  };
  useEffect(load, []);

  const loadMore = async () => {
    if (!rows?.length) return;
    setBusy(true);
    try {
      const r = await adminCall<{ rows: Row[]; more: boolean }>('log', { before: rows[rows.length - 1].at });
      setRows([...rows, ...r.rows]);
      setMore(r.more);
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const shown = useMemo(() => (rows ?? []).filter((r) => kind === 'all' || r.op.startsWith(`${kind}.`)), [rows, kind]);

  return (
    <div className="adm-page">
      <PageHead
        title="Activity log"
        sub="Every change made from the Admin section, newest first."
        right={
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label="Filter">
            {KINDS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        }
      />
      <Msg err={err} onRetry={rows ? undefined : load} />
      <section className="card adm-card">
        {!rows ? (
          err ? <p className="adm-muted">Not loaded yet.</p> : <Loading />
        ) : shown.length === 0 ? (
          <p className="adm-muted">Nothing here yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Who</th>
                  <th>What</th>
                  <th>On</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id}>
                    <td className="adm-nowrap">{stamp(r.at)}</td>
                    <td>
                      <b>{r.byName || r.byEmail}</b>
                      {r.byName && <small>{r.byEmail}</small>}
                    </td>
                    <td>{OP_LABEL[r.op] ?? r.op}</td>
                    <td>
                      {r.target}
                      {detailText(r) && <small>{detailText(r)}</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {more && (
          <button type="button" className="button-secondary" style={{ marginTop: '1rem' }} onClick={loadMore} disabled={busy}>
            {busy ? 'Loading…' : 'Load older'}
          </button>
        )}
      </section>
    </div>
  );
}
