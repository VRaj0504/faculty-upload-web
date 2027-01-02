import { useCallback, useEffect, useState } from 'react';
import { adminCall, errText } from './api';
import { Loading, Msg, PageHead, Tag } from './ui';

type Row = {
  key: string;
  kind: 'attendance' | 'marks' | 'grades' | 'sheetLink';
  admissionYear: number;
  branch: string;
  semester: number;
  code: string;
  name: string;
  count: number;
  by: string[];
  fix: { code: string; name: string } | null;
};

const KIND: Record<Row['kind'], string> = { attendance: 'Attendance classes', marks: 'Marks', grades: 'Grades', sheetLink: 'Linked sheets' };

export default function DataChecks() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(() => {
    setRows(null);
    setErr('');
    adminCall<{ rows: Row[] }>('dataChecks').then(
      (r) => setRows(r.rows),
      (e) => setErr(errText(e)),
    );
  }, []);

  useEffect(load, [load]);

  const fix = async (r: Row) => {
    if (!r.fix) return;
    setBusy(r.key);
    setErr('');
    setOk('');
    try {
      const res = await adminCall<{ fixed: number; conflicts: number; note?: string }>('dataFix', { kind: r.kind, key: r.key, to: r.fix.code });
      setOk(
        res.note ??
          `Moved ${res.fixed} from ${r.code} to ${r.fix.code}.` + (res.conflicts ? ` ${res.conflicts} already had an entry under ${r.fix.code} and were left as they are.` : ''),
      );
      setRows((cur) => (cur ?? []).filter((x) => x.key !== r.key || res.conflicts > 0));
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="adm-page">
      <PageHead
        title="Data checks"
        sub="Attendance, marks and grades saved under a subject code from the wrong curriculum. Batches up to 2024 follow the 2023 curriculum; batches from 2025 follow the 2025 one."
        right={
          <button type="button" className="button-secondary" onClick={load} disabled={!rows && !err}>
            Check again
          </button>
        }
      />
      <Msg err={err} ok={ok} onRetry={rows ? undefined : load} />
      <section className="card adm-card">
        {!rows ? (
          err ? <p className="adm-muted">Not checked yet.</p> : <Loading label="Checking every class, mark and grade…" />
        ) : rows.length === 0 ? (
          <p className="adm-muted">Everything matches its batch's curriculum.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Batch</th>
                  <th>Saved as</th>
                  <th>What</th>
                  <th>Should be</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td className="adm-nowrap">
                      <b>{r.admissionYear}</b>
                      <small>
                        {r.branch || '—'}
                        {r.semester ? ` · Sem ${r.semester}` : ''}
                      </small>
                    </td>
                    <td>
                      <code>{r.code}</code>
                      <small>{r.name}</small>
                    </td>
                    <td>
                      {r.count} {KIND[r.kind].toLowerCase()}
                      {r.by.length > 0 && <small>by {r.by.join(', ')}</small>}
                    </td>
                    <td>
                      {r.fix ? (
                        <>
                          <code>{r.fix.code}</code>
                          <small>{r.fix.name}</small>
                        </>
                      ) : (
                        <Tag tone="peach">No clear match</Tag>
                      )}
                    </td>
                    <td className="adm-row-actions">
                      {r.fix && (
                        <button type="button" className="button-secondary" onClick={() => fix(r)} disabled={!!busy}>
                          {busy === r.key ? 'Fixing…' : 'Fix'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
