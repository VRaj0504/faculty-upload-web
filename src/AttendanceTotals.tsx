import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, query, where, writeBatch, doc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebaseConfig';
import type { PickerState } from './AttendanceClassPicker';
import { checkSubjects } from './curriculumGuard';
import { prettyDate, sessionDocId, todayIso } from './attendanceCore';

const ROLL = /^(UG|PG)\d{2}[A-Z]{2,4}\d{3}$/;
const SESSIONS = 'attendanceSessions';

export type TotalsRow = { regNo: string; name: string; attended: number };
export type Parsed = { rows: TotalsRow[]; heldGuess: number | null } | { error: string };

const cellStr = (v: unknown) => String(v ?? '').trim();

export function parseTotals(grid: unknown[][]): Parsed {
  const width = Math.max(0, ...grid.map((r) => r.length));
  let rollCol = -1;
  let best = 0;
  for (let c = 0; c < width; c++) {
    const n = grid.filter((r) => ROLL.test(cellStr(r[c]).toUpperCase().replace(/\s+/g, ''))).length;
    if (n > best) {
      best = n;
      rollCol = c;
    }
  }
  if (rollCol < 0 || best < 2) return { error: 'Couldn’t find a column of roll numbers (like UG25CSE001) in this file.' };
  const firstData = grid.findIndex((r) => ROLL.test(cellStr(r[rollCol]).toUpperCase().replace(/\s+/g, '')));
  const header = grid.slice(0, Math.max(firstData, 0)).reverse().find((r) => r.some((x) => cellStr(x))) ?? [];
  let heldGuess: number | null = null;
  let attCol = -1;
  header.forEach((h, c) => {
    const t = cellStr(h).toLowerCase();
    const m = t.match(/\((\d{1,3})\)/) ?? t.match(/out of\s*(\d{1,3})/) ?? t.match(/of\s*(\d{1,3})\b/);
    if (m && heldGuess === null) heldGuess = Number(m[1]);
    if (attCol < 0 && c > rollCol && /attend|present|total|classes/.test(t) && !/%|percent/.test(t)) attCol = c;
  });
  const dataRows = grid.filter((r) => ROLL.test(cellStr(r[rollCol]).toUpperCase().replace(/\s+/g, '')));
  if (attCol < 0) {
    for (let c = rollCol + 1; c < width && attCol < 0; c++) {
      const vals = dataRows.map((r) => cellStr(r[c]));
      if (vals.length && vals.every((v) => /^\d{1,3}$/.test(v))) attCol = c;
    }
  }
  if (attCol < 0) return { error: 'Couldn’t find the column with classes attended. It should be whole numbers next to each student.' };
  const heldCol = header.findIndex((h, c) => c !== attCol && /held|conducted|out of|total classes/i.test(cellStr(h)));
  if (heldGuess === null && heldCol >= 0) {
    const v = Number(cellStr(dataRows[0]?.[heldCol]));
    if (Number.isFinite(v) && v > 0) heldGuess = v;
  }
  let nameCol = -1;
  for (let c = 0; c < width && nameCol < 0; c++) {
    if (c === rollCol || c === attCol) continue;
    if (dataRows.filter((r) => /[A-Za-z]{2,}/.test(cellStr(r[c])) && !ROLL.test(cellStr(r[c]).toUpperCase())).length > dataRows.length / 2) nameCol = c;
  }
  const seen = new Set<string>();
  const rows: TotalsRow[] = [];
  for (const r of dataRows) {
    const regNo = cellStr(r[rollCol]).toUpperCase().replace(/\s+/g, '');
    if (seen.has(regNo)) continue;
    seen.add(regNo);
    const n = Number(cellStr(r[attCol]));
    rows.push({ regNo, name: nameCol >= 0 ? cellStr(r[nameCol]) : '', attended: Number.isFinite(n) ? Math.round(n) : NaN });
  }
  return { rows, heldGuess };
}

export type PdfItem = { str: string; x: number; y: number; w: number };

export function pdfToGrid(pages: PdfItem[][]): unknown[][] {
  let held: number | null = null;
  const out: unknown[][] = [];
  for (const items of pages) {
    const lines: { y: number; items: PdfItem[] }[] = [];
    for (const it of items) {
      if (!it.str.trim()) continue;
      const line = lines.find((l) => Math.abs(l.y - it.y) < 3);
      if (line) line.items.push(it);
      else lines.push({ y: it.y, items: [it] });
    }
    lines.sort((a, b) => b.y - a.y);
    for (const l of lines) {
      const text = l.items.sort((a, b) => a.x - b.x).map((i) => i.str.trim()).join(' ').replace(/\s+/g, ' ');
      if (held === null) {
        const m = text.match(/\((\d{1,3})\)/) ?? text.match(/out of\s*(\d{1,3})/i);
        if (m && /total|attend|held|class/i.test(text)) held = Number(m[1]);
      }
      const roll = text.toUpperCase().match(/\b((?:UG|PG)\d{2}[A-Z]{2,4}\d{3})\b/);
      if (!roll) continue;
      const after = text.slice(text.toUpperCase().indexOf(roll[1]) + roll[1].length).trim();
      const m = after.match(/^(.*?)\s+(\d{1,3})(?:\s+[\d.]+%?)?\s*$/);
      if (!m) continue;
      out.push([roll[1], m[1].trim(), Number(m[2])]);
    }
  }
  if (!out.length) throw new Error('Couldn’t find roll numbers with a count of classes in this PDF.');
  return [['Reg No', 'Name', held ? `Attended (${held})` : 'Attended'], ...out];
}

export default function TotalsStep({ ctx, rows, heldGuess, onSaved }: { ctx: PickerState; rows: TotalsRow[]; heldGuess: number | null; onSaved: () => void }) {
  const [held, setHeld] = useState(heldGuess ? String(heldGuess) : '');
  const [asOf, setAsOf] = useState(todayIso());
  const [replace, setReplace] = useState(true);
  const [existing, setExisting] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const ctxKey = `${ctx.batch?.key}|${ctx.cls?.key}|${ctx.semester}|${ctx.subject?.code}`;

  useEffect(() => {
    setExisting(null);
    if (!ctx.cls || !ctx.subject || !ctx.batch) return;
    let live = true;
    Promise.all(
      ctx.cls.targets.map((t) =>
        getDocs(
          query(
            collection(db, SESSIONS),
            where('branch', '==', t.branch),
            where('admissionYear', '==', ctx.batch!.year),
            where('section', '==', t.section ?? null),
            where('subjectCode', '==', ctx.subject!.code),
          ),
        ),
      ),
    )
      .then((snaps) => live && setExisting(snaps.reduce((n, s) => n + s.docs.filter((d) => d.get('source') !== 'totals').length, 0)))
      .catch(() => live && setExisting(null));
    return () => {
      live = false;
    };
  }, [ctxKey]);

  const heldN = Number(held);
  const plan = useMemo(() => {
    const inClass = new Map(ctx.students.map((s) => [s.regNo.toUpperCase(), s]));
    const matched = rows.filter((r) => inClass.has(r.regNo));
    const notInClass = rows.filter((r) => !inClass.has(r.regNo));
    const inFile = new Set(rows.map((r) => r.regNo));
    const missing = ctx.students.filter((s) => !inFile.has(s.regNo.toUpperCase()));
    const bad = matched.filter((r) => !Number.isInteger(r.attended) || r.attended < 0 || (heldN > 0 && r.attended > heldN));
    const pct = (a: number) => (heldN > 0 ? Math.round((a / heldN) * 1000) / 10 : 0);
    const low = matched.filter((r) => heldN > 0 && pct(r.attended) < 75).length;
    return { inClass, matched, notInClass, missing, bad, pct, low };
  }, [ctx, rows, heldN]);

  const save = async () => {
    if (!ctx.cls || !ctx.subject || !ctx.batch) return;
    if (!(heldN >= 1 && heldN <= 300 && Number.isInteger(heldN))) return setStatus({ kind: 'error', text: 'Enter how many classes were held (a whole number).' });
    if (plan.bad.length) return setStatus({ kind: 'error', text: `${plan.bad.length} student(s) have a count that isn’t between 0 and ${heldN}: ${plan.bad.slice(0, 4).map((r) => r.regNo).join(', ')}` });
    if (!plan.matched.length) return setStatus({ kind: 'error', text: 'None of the roll numbers in this file are in the class you picked.' });
    const what = replace && existing ? `\n\nThe ${existing} class(es) already marked for ${ctx.subject.code} in this class will be removed.` : '';
    if (!window.confirm(`Save attendance totals for ${plan.matched.length} students: ${ctx.subject.code} ${ctx.subject.name}, ${heldN} classes up to ${prettyDate(asOf)}?${what}`)) return;
    setBusy(true);
    setStatus(null);
    try {
      const wrong = await checkSubjects([{ semester: ctx.semester, admissionYear: ctx.batch.year, subjectCode: ctx.subject.code, subjectName: ctx.subject.name }]);
      if (wrong) throw new Error(wrong);
      const markedBy = auth.currentUser?.uid ?? 'web-portal';
      const markedByName = auth.currentUser?.displayName ?? auth.currentUser?.email ?? 'Faculty';
      for (const t of ctx.cls.targets) {
        const group = plan.matched.filter((r) => String(plan.inClass.get(r.regNo)?.branch ?? '') === t.branch);
        const old = await getDocs(
          query(
            collection(db, SESSIONS),
            where('branch', '==', t.branch),
            where('admissionYear', '==', ctx.batch.year),
            where('section', '==', t.section ?? null),
            where('subjectCode', '==', ctx.subject.code),
          ),
        );
        const toDelete = old.docs.filter((d) => replace || d.get('source') === 'totals').map((d) => d.ref);
        for (let i = 0; i < toDelete.length; i += 450) {
          const b = writeBatch(db);
          toDelete.slice(i, i + 450).forEach((r) => b.delete(r));
          await b.commit();
        }
        if (!group.length) continue;
        const regs = group.map((r) => r.regNo).sort();
        const base = sessionDocId({ branch: t.branch, admissionYear: ctx.batch.year, section: t.section ?? null, subjectCode: ctx.subject.code, date: asOf });
        let b = writeBatch(db);
        let n = 0;
        for (let k = 1; k <= heldN; k++) {
          b.set(doc(db, SESSIONS, `${base}_TOTAL_${k}`), {
            branch: t.branch,
            admissionYear: ctx.batch.year,
            section: t.section ?? null,
            subjectCode: ctx.subject.code,
            subjectName: ctx.subject.name,
            date: asOf,
            lecture: k,
            semester: ctx.semester,
            ...(ctx.specialization ? { specialization: ctx.specialization } : {}),
            hours: 1,
            onlyEnrollmentNumbers: regs,
            absentEnrollmentNumbers: group.filter((r) => r.attended < k).map((r) => r.regNo).sort(),
            classSize: regs.length,
            source: 'totals',
            totalsHeld: heldN,
            markedBy,
            markedByName,
            markedAt: serverTimestamp(),
          });
          if (++n >= 450) {
            await b.commit();
            b = writeBatch(db);
            n = 0;
          }
        }
        if (n) await b.commit();
      }
      setStatus({ kind: 'ok', text: `Saved. ${plan.matched.length} students now see their ${ctx.subject.code} attendance out of ${heldN} in the app.` });
      setExisting(0);
      onSaved();
    } catch (e: any) {
      setStatus({ kind: 'error', text: `Couldn’t save: ${e?.message ?? 'unknown error'}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="notice notice-ok">This sheet has totals (classes attended), not dates. Enter how many classes were held and save.</p>
      <div className="att-row">
        <div className="att-field">
          <label>Classes held</label>
          <input type="number" min={1} max={300} value={held} onChange={(e) => setHeld(e.target.value.replace(/[^0-9]/g, ''))} placeholder="e.g. 28" />
        </div>
        <div className="att-field">
          <label>Totals are up to</label>
          <input type="date" value={asOf} max={todayIso()} onChange={(e) => setAsOf(e.target.value)} />
        </div>
      </div>

      <div className="att-summary">
        <div><strong>{plan.matched.length}</strong><span>students matched</span></div>
        <div><strong>{plan.low}</strong><span>below 75%</span></div>
        <div><strong>{plan.notInClass.length + plan.missing.length}</strong><span>to check</span></div>
      </div>
      {plan.notInClass.length > 0 && (
        <p className="notice notice-error">
          Not in {ctx.cls?.label}, so they’ll be skipped: {plan.notInClass.slice(0, 8).map((r) => r.regNo).join(', ')}
          {plan.notInClass.length > 8 ? ` and ${plan.notInClass.length - 8} more` : ''}
        </p>
      )}
      {plan.missing.length > 0 && (
        <p className="notice">
          In the class but not in this file, so they won’t change: {plan.missing.slice(0, 8).map((s) => s.regNo).join(', ')}
          {plan.missing.length > 8 ? ` and ${plan.missing.length - 8} more` : ''}
        </p>
      )}
      <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', marginTop: '0.8rem', fontWeight: 600 }}>
        <input type="checkbox" style={{ width: 'auto', marginTop: 3 }} checked={replace} onChange={(e) => setReplace(e.target.checked)} />
        <span>
          Replace attendance already marked for {ctx.subject?.code} in this class
          <span className="res-hint" style={{ display: 'block', fontWeight: 400 }}>
            {existing === null ? 'Checking…' : existing === 0 ? 'Nothing has been marked yet.' : `${existing} class(es) are marked now. Keep this on so they aren’t counted twice.`}
          </span>
        </span>
      </label>

      <div className="att-scroll" style={{ marginTop: '1rem', maxHeight: 360, overflowY: 'auto' }}>
        <table className="att-table">
          <thead>
            <tr>
              <th>Roll no.</th>
              <th>Name</th>
              <th>Attended</th>
              <th>%</th>
            </tr>
          </thead>
          <tbody>
            {plan.matched.map((r) => (
              <tr key={r.regNo}>
                <td>{r.regNo}</td>
                <td>{plan.inClass.get(r.regNo)?.name ?? r.name}</td>
                <td>{heldN > 0 ? `${r.attended} / ${heldN}` : r.attended}</td>
                <td style={{ color: heldN > 0 && plan.pct(r.attended) < 75 ? 'var(--danger)' : undefined, fontWeight: 600 }}>{heldN > 0 ? `${plan.pct(r.attended)}%` : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="att-row" style={{ marginTop: '1rem' }}>
        <button type="button" onClick={save} disabled={busy || !plan.matched.length || !(heldN > 0)}>
          {busy ? 'Saving…' : `Save totals for ${plan.matched.length} students`}
        </button>
      </div>
      {status && <p className={`notice ${status.kind === 'ok' ? 'notice-ok' : 'notice-error'}`}>{status.text}</p>}
    </>
  );
}
