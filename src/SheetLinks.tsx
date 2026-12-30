import { useEffect, useMemo, useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { collection, onSnapshot, query, where, type Timestamp } from 'firebase/firestore';
import { auth, db, functions } from './firebaseConfig';
import AttendanceClassPicker, { type PickerState } from './AttendanceClassPicker';
import { COMPONENTS } from './marksImport';
import SheetGrid, { letter, type GridSnippet } from './SheetGrid';

type Kind = 'attendance' | 'marks';
type Col = { col: string; index: number; header: string };
type MarkGuess = { col: string; header: string; component: string; max: number; fromSheet?: boolean; filled: number };
type Settings = {
  orientation?: 'rows' | 'cols' | null;
  headerRow?: number | null;
  idCol?: number | null;
  idKind?: 'roll' | 'name' | null;
  firstCol?: number | null;
  lastCol?: number | null;
  present?: string[] | null;
  absent?: string[] | null;
  blank?: 'auto' | 'present' | 'absent';
  leave?: 'present' | 'absent';
  exclude?: number[];
};
type Book = { name: string; tabs: string[]; grids: Record<string, string[][]> };
const PRESENT_OPTS: [string, string[] | null][] = [['Auto', null], ['P', ['P']], ['Present', ['PRESENT', 'P']], ['1', ['1']], ['Y / Yes', ['Y', 'YES']], ['✓', ['✓', '✔', '√']]];
const ABSENT_OPTS: [string, string[] | null][] = [['Auto', null], ['A', ['A']], ['Absent', ['ABSENT', 'A']], ['AB', ['AB', 'ABS']], ['0', ['0']], ['N / No', ['N', 'NO']], ['✗', ['✗', '✘', '×']], ['X', ['X']]];
const optKey = (v: string[] | null | undefined, opts: [string, string[] | null][]) => opts.find(([, t]) => JSON.stringify(t) === JSON.stringify(v ?? null))?.[0] ?? 'Auto';
type Preview = {
  email: string;
  spreadsheetId?: string;
  tabs?: string[];
  tab?: string;
  guess?: Kind | null;
  rollCol?: string;
  students?: number;
  columns?: Col[];
  attendance?: { classes: number; first: string | null; last: string | null; skipped: string[]; absentsFirst: number; blank: 'present' | 'absent' };
  marks?: MarkGuess[];
  match?: { matched: number; unknown: string[]; missing: number } | null;
  idKind?: 'roll' | 'name';
  flipped?: boolean;
  settings?: Settings;
  grid?: GridSnippet;
};
type LinkDoc = {
  id: string;
  type: Kind;
  url: string;
  tab: string;
  classLabel: string;
  semester: number;
  subjectCode: string;
  subjectName: string;
  lastStatus?: string;
  lastMessage?: string;
  lastSyncAt?: Timestamp | null;
  warnings?: string[];
  ownerName?: string;
};

const call = <T,>(name: string, data: Record<string, unknown>) =>
  httpsCallable<Record<string, unknown>, T>(functions, name, { timeout: 130000 })(data).then((r) => r.data);
const errText = (e: unknown) => String((e as { message?: string })?.message ?? e).replace(/^FirebaseError:\s*/, '').replace(/^\w+\/[\w-]+\s*/, '');
const ago = (t?: Timestamp | null) => {
  if (!t?.toDate) return 'never';
  const m = Math.round((Date.now() - t.toDate().getTime()) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : t.toDate().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
const pretty = (iso: string | null) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '');

export default function SheetLinks({ defaultType = 'attendance' }: { defaultType?: Kind }) {
  const [email, setEmail] = useState('');
  const [links, setLinks] = useState<LinkDoc[] | null>(null);
  const [adding, setAdding] = useState<'link' | 'file' | null>(null);

  useEffect(() => {
    call<Preview>('sheetPreview', {}).then((p) => setEmail(p.email)).catch(() => setEmail(''));
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    return onSnapshot(query(collection(db, 'sheetLinks'), where('ownerUid', '==', uid)), (s) => {
      setLinks(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LinkDoc, 'id'>) })).sort((a, b) => a.subjectCode.localeCompare(b.subjectCode)));
    }, () => setLinks([]));
  }, []);

  return (
    <div className="card att-card">
      <h1 style={{ fontSize: '1.5rem' }}>Google Sheet or file</h1>
      <p className="res-hint">
        Keep marking attendance or entering marks in your own Google Sheet. CollegeGo reads it every hour and updates what students see in the app. It never changes your sheet. For a linked subject, the sheet is the record.
      </p>
      <div className="sl-share">
        <span>1. In your sheet, click <b>Share</b> and add this address as <b>Viewer</b>:</span>
        <div className="sl-email">
          <code>{email || 'Loading…'}</code>
          {email && <button type="button" className="button-secondary" onClick={() => navigator.clipboard?.writeText(email)}>Copy</button>}
        </div>
      </div>

      {links && links.length > 0 && (
        <div className="sl-list">
          <h2 style={{ fontSize: '1.05rem', margin: '1.4rem 0 0.4rem' }}>Your linked sheets</h2>
          {links.map((l) => <LinkRow key={l.id} l={l} />)}
        </div>
      )}

      {adding ? <AddLink key={adding} source={adding} defaultType={defaultType} onDone={() => setAdding(null)} /> : (
        <div className="att-row" style={{ marginTop: '1.2rem' }}>
          <button type="button" onClick={() => setAdding('link')}>+ Link a Google Sheet</button>
          <button type="button" className="button-secondary" onClick={() => setAdding('file')}>Upload an Excel or CSV file once</button>
        </div>
      )}
    </div>
  );
}

function LinkRow({ l }: { l: LinkDoc }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [sure, setSure] = useState(false);
  const sync = async () => {
    setBusy(true); setMsg('');
    try { await call('sheetSyncNow', { id: l.id }); setMsg('Synced.'); } catch (e) { setMsg(errText(e)); } finally { setBusy(false); }
  };
  const unlink = async () => {
    if (!sure) { setSure(true); return; }
    setBusy(true);
    try { await call('sheetUnlink', { id: l.id }); } catch (e) { setMsg(errText(e)); setBusy(false); }
  };
  return (
    <div className={`sl-row ${l.lastStatus === 'error' ? 'bad' : ''}`}>
      <div className="sl-main">
        <strong>{l.subjectCode} · {l.subjectName}</strong>
        <span className="att-muted">{l.type === 'attendance' ? 'Attendance' : 'Marks'} · {l.classLabel} · Sem {l.semester} · tab “{l.tab}”</span>
        <span className={l.lastStatus === 'error' ? 'sl-err' : 'sl-ok'}>Last synced {ago(l.lastSyncAt)}{l.lastMessage ? ` · ${l.lastMessage}` : ''}</span>
        {(l.warnings ?? []).map((w) => <span key={w} className="sl-warn">{w}</span>)}
        {msg && <span className="att-muted">{msg}</span>}
      </div>
      <div className="sl-actions">
        <a className="button-secondary" href={l.url} target="_blank" rel="noopener noreferrer">Open sheet</a>
        <button type="button" className="button-secondary" disabled={busy} onClick={sync}>{busy && !sure ? 'Syncing…' : 'Sync now'}</button>
        <button type="button" className="button-secondary" disabled={busy} onClick={unlink}>{sure ? 'Click again to unlink' : 'Unlink'}</button>
      </div>
    </div>
  );
}

function AddLink({ source, defaultType, onDone }: { source: 'link' | 'file'; defaultType: Kind; onDone: () => void }) {
  const [url, setUrl] = useState('');
  const [book, setBook] = useState<Book | null>(null);
  const [tab, setTab] = useState('');
  const [type, setType] = useState<Kind>(defaultType);
  const [ctx, setCtx] = useState<PickerState | null>(null);
  const [p, setP] = useState<Preview | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [adjust, setAdjust] = useState(false);
  const [aiNote, setAiNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const [marks, setMarks] = useState<Record<string, { component: string; max: number }>>({});

  const classArgs = useMemo(() => (ctx?.cls && ctx.batch && ctx.semester ? {
    targets: ctx.cls.targets, admissionYear: ctx.batch.year, semester: ctx.semester,
  } : {}), [ctx?.cls?.key, ctx?.batch?.key, ctx?.semester]); // eslint-disable-line react-hooks/exhaustive-deps

  const sourceArgs = (t: string) => (source === 'file' ? { grid: book?.grids[t] ?? [], tab: t } : { url: url.trim(), tab: t || undefined });
  const ready0 = source === 'file' ? !!book : !!url.trim();

  const check = async (nextTab = tab, nextSettings: Settings | null = settings) => {
    if (!ready0) return;
    setBusy(true); setErr(''); setDone('');
    try {
      const r = await call<Preview>('sheetPreview', { ...sourceArgs(nextTab), ...(nextSettings ? { settings: nextSettings } : {}), ...classArgs });
      setP(r);
      if (source === 'link') setTab(r.tab ?? '');
      if (r.settings) setSettings(r.settings);
      if (r.guess && !p) setType(r.guess);
      setMarks(Object.fromEntries((r.marks ?? []).map((m) => [m.col, { component: marks[m.col]?.component ?? m.component, max: m.fromSheet ? m.max : marks[m.col]?.max ?? m.max }])));
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { if (p && ready0) check(); }, [classArgs]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (patch: Partial<Settings>) => {
    const next = { ...(settings ?? {}), ...patch };
    setSettings(next);
    check(tab, next);
  };

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    setErr(''); setP(null); setSettings(null); setBusy(true);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const grids: Record<string, string[][]> = {};
      const two = (n: number) => String(n).padStart(2, '0');
      const text = (c: unknown) => (c instanceof Date ? `${c.getFullYear()}-${two(c.getMonth() + 1)}-${two(c.getDate())}` : String(c ?? ''));
      for (const n of wb.SheetNames) {
        const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[n], { header: 1, raw: true, defval: '', blankrows: true });
        grids[n] = rows.slice(0, 800).map((r) => (r as unknown[]).slice(0, 200).map(text));
      }
      const tabs = wb.SheetNames.filter((n) => grids[n].some((r) => r.some(Boolean)));
      if (!tabs.length) throw new Error('This file looks empty.');
      setBook({ name: file.name, tabs, grids });
      setTab(tabs[0]);
    } catch (e) {
      setBook(null);
      setErr(`Couldn't open this file (${errText(e)}). Save it as .xlsx or .csv and try again.`);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { if (book && tab) check(tab, null); }, [book]); // eslint-disable-line react-hooks/exhaustive-deps

  const aiRead = async () => {
    setBusy(true); setErr(''); setAiNote('');
    try {
      const r = await call<{ settings: Settings; note: string }>('sheetAiRead', { ...sourceArgs(tab), type });
      setAiNote(r.note || 'The AI filled in the settings below. Check the preview.');
      setSettings(r.settings);
      setAdjust(true);
      await check(tab, r.settings);
    } catch (e) {
      setErr(errText(e));
      setBusy(false);
    }
  };

  const save = async () => {
    if (!p || !ctx?.cls || !ctx.batch || !ctx.semester || !ctx.subject) return;
    setBusy(true); setErr('');
    try {
      const chosen = (p.marks ?? []).filter((m) => marks[m.col]?.component).map((m) => ({
        col: m.col, header: m.header, component: marks[m.col].component, max: marks[m.col].max,
        label: COMPONENTS.find((c) => c.id === marks[m.col].component)?.label ?? m.header,
      }));
      const common = {
        type, settings, targets: ctx.cls.targets, admissionYear: ctx.batch.year, semester: ctx.semester,
        classLabel: ctx.cls.label, subjectCode: ctx.subject.code, subjectName: ctx.subject.name, marks: chosen,
      };
      const r = source === 'file'
        ? await call<{ summary: string; warnings: string[] }>('sheetImportFile', { ...common, grid: book?.grids[tab] ?? [], tab })
        : await call<{ summary: string; warnings: string[] }>('sheetLinkSave', { ...common, url: url.trim(), tab });
      setDone(`${source === 'file' ? 'Imported' : 'Linked'}. ${r.summary}.${r.warnings.length ? ` ${r.warnings.join(' ')}` : ''}`);
      setTimeout(onDone, source === 'file' ? 6000 : 2500);
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const ready = !!p && !!ctx?.subject && (type === 'attendance' ? (p.attendance?.classes ?? 0) > 0 : Object.values(marks).some((m) => m.component));
  const s = settings ?? {};
  const width = p?.grid?.width ?? 0;
  const letters = Array.from({ length: Math.min(width, 80) }, (_, c) => c);
  const headerOf = (c: number) => p?.columns?.find((x) => x.index === c)?.header ?? '';
  const colOpt = (c: number) => <option key={c} value={c}>{letter(c)}{headerOf(c) ? ` · ${headerOf(c).slice(0, 18)}` : ''}</option>;
  const numOrNull = (v: string) => (v === '' ? null : Number(v));
  const toggleCol = (c: number) => {
    const ex = new Set(s.exclude ?? []);
    if (ex.has(c)) ex.delete(c); else ex.add(c);
    change({ exclude: [...ex] });
  };

  return (
    <div className="sl-add">
      {source === 'link' ? (
        <>
          <h2 style={{ fontSize: '1.05rem', margin: '1.4rem 0 0.2rem' }}>2. Paste the sheet link</h2>
          <div className="att-row">
            <div className="att-field" style={{ flex: '3 1 320px' }}>
              <input placeholder="https://docs.google.com/spreadsheets/d/…" value={url} onChange={(e) => { setUrl(e.target.value); setP(null); setSettings(null); setTab(''); }} />
            </div>
            <button type="button" onClick={() => check(tab, null)} disabled={busy || !url.trim()}>{busy && !p ? 'Checking…' : 'Check sheet'}</button>
          </div>
        </>
      ) : (
        <>
          <h2 style={{ fontSize: '1.05rem', margin: '1.4rem 0 0.2rem' }}>Choose the file</h2>
          <p className="res-hint">Any layout works: roll numbers or names, dates across or down, P/A, 1/0, ✓/✗. This is a one-time import; nothing stays linked.</p>
          <div className="att-row">
            <input type="file" accept=".xlsx,.xls,.csv,.ods" onChange={(e) => { openFile(e.target.files?.[0]); e.target.value = ''; }} />
            {book && <span className="att-muted">{book.name}</span>}
          </div>
        </>
      )}

      {p && (
        <>
          <div className="att-row">
            {((source === 'link' ? p.tabs : book?.tabs) ?? []).length > 1 && (
              <div className="att-field">
                <label>Tab</label>
                <select value={tab} onChange={(e) => { setTab(e.target.value); setSettings(null); check(e.target.value, null); }}>
                  {((source === 'link' ? p.tabs : book?.tabs) ?? []).map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            )}
            <div className="att-field">
              <label>This tab has</label>
              <select value={type} onChange={(e) => setType(e.target.value as Kind)}>
                <option value="attendance">Attendance (present / absent for each class)</option>
                <option value="marks">Marks (quiz, mid sem…)</option>
              </select>
            </div>
          </div>

          <h2 style={{ fontSize: '1.05rem', margin: '1.4rem 0 0.2rem' }}>{source === 'link' ? '3' : '2'}. Which class and subject is it?</h2>
          <AttendanceClassPicker subjectMode="required" onChange={setCtx} />

          <h2 style={{ fontSize: '1.05rem', margin: '1.4rem 0 0.2rem' }}>{source === 'link' ? '4' : '3'}. Check what CollegeGo found</h2>
          <div className="att-summary">
            <div><strong>{p.students ?? 0}</strong><span>students in the sheet ({p.idKind === 'name' ? 'by name' : 'by roll number'})</span></div>
            {p.match ? <div><strong>{p.match.matched}</strong><span>matched to the class list</span></div> : <div><strong>–</strong><span>pick the class to match</span></div>}
            {type === 'attendance'
              ? <div><strong>{p.attendance?.classes ?? 0}</strong><span>classes{p.attendance?.first ? ` · ${pretty(p.attendance.first)} to ${pretty(p.attendance.last)}` : ''}</span></div>
              : <div><strong>{Object.values(marks).filter((m) => m.component).length}</strong><span>marks columns to import</span></div>}
          </div>
          {p.match && p.match.unknown.length > 0 && <p className="notice notice-error">Not matched to {ctx?.cls?.label ?? 'this class'}: {p.match.unknown.join(', ')}. Check the class you picked{p.idKind === 'name' ? ' or the spelling of these names' : ''}; these rows will be skipped.</p>}
          {p.match && p.match.missing > 0 && <p className="res-hint">{p.match.missing} student(s) in the class aren't in the sheet. Their records won't change.</p>}
          {type === 'attendance' && (p.attendance?.skipped.length ?? 0) > 0 && <p className="res-hint">Couldn't read a date above column(s) {p.attendance!.skipped.join(', ')}; they'll be skipped.</p>}
          {type === 'attendance' && (p.attendance?.classes ?? 0) === 0 && <p className="notice notice-error">No classes with dates found. Use "Adjust how it reads the sheet" below, or let the AI read it.</p>}
          {type === 'attendance' && (p.attendance?.classes ?? 0) > 0 && <p className="res-hint">Empty cells are counted as <b>{p.attendance?.blank === 'absent' ? 'absent' : 'present'}</b>. First class: {p.attendance?.absentsFirst ?? 0} absent.</p>}

          <div className="att-row" style={{ marginTop: '0.8rem' }}>
            <button type="button" className="button-secondary" onClick={() => setAdjust(!adjust)}>{adjust ? 'Hide adjustments' : 'Adjust how it reads the sheet'}</button>
            <button type="button" className="button-secondary" onClick={aiRead} disabled={busy}>Let AI read this sheet</button>
          </div>
          {aiNote && <p className="notice notice-ok">{aiNote}</p>}

          {adjust && p.grid && (
            <div className="sl-adjust">
              <div className="att-row">
                <div className="att-field">
                  <label>Students are in</label>
                  <select value={s.orientation ?? ''} onChange={(e) => change({ orientation: (e.target.value || null) as Settings['orientation'], idCol: null, headerRow: null, firstCol: null, lastCol: null, exclude: [] })}>
                    <option value="">Auto{p.flipped ? ' (columns)' : ' (rows)'}</option>
                    <option value="rows">Rows (one student per row)</option>
                    <option value="cols">Columns (one student per column)</option>
                  </select>
                </div>
                <div className="att-field">
                  <label>Student column</label>
                  <select value={s.idCol ?? ''} onChange={(e) => change({ idCol: numOrNull(e.target.value) })}>
                    <option value="">Auto ({p.rollCol})</option>
                    {letters.map(colOpt)}
                  </select>
                </div>
                <div className="att-field">
                  <label>That column has</label>
                  <select value={s.idKind ?? ''} onChange={(e) => change({ idKind: (e.target.value || null) as Settings['idKind'] })}>
                    <option value="">Auto ({p.idKind === 'name' ? 'names' : 'roll numbers'})</option>
                    <option value="roll">Roll numbers</option>
                    <option value="name">Names</option>
                  </select>
                </div>
                <div className="att-field">
                  <label>{type === 'attendance' ? 'Date row' : 'Heading row'}</label>
                  <select value={s.headerRow ?? ''} onChange={(e) => change({ headerRow: numOrNull(e.target.value) })}>
                    <option value="">Auto{p.grid.dateRow != null ? ` (row ${p.grid.dateRow + 1})` : ''}</option>
                    {p.grid.cells.map((row, r) => <option key={r} value={r}>Row {r + 1}{row.find(Boolean) ? ` · ${row.filter(Boolean).slice(0, 2).join(' ').slice(0, 20)}` : ''}</option>)}
                  </select>
                </div>
              </div>
              <div className="att-row">
                <div className="att-field">
                  <label>First {type === 'attendance' ? 'class' : 'marks'} column</label>
                  <select value={s.firstCol ?? ''} onChange={(e) => change({ firstCol: numOrNull(e.target.value) })}>
                    <option value="">Auto</option>
                    {letters.map(colOpt)}
                  </select>
                </div>
                <div className="att-field">
                  <label>Last {type === 'attendance' ? 'class' : 'marks'} column</label>
                  <select value={s.lastCol ?? ''} onChange={(e) => change({ lastCol: numOrNull(e.target.value) })}>
                    <option value="">Auto</option>
                    {letters.map(colOpt)}
                  </select>
                </div>
                {type === 'attendance' && (
                  <>
                    <div className="att-field">
                      <label>Present is written as</label>
                      <select value={optKey(s.present, PRESENT_OPTS)} onChange={(e) => change({ present: PRESENT_OPTS.find(([k]) => k === e.target.value)?.[1] ?? null })}>
                        {PRESENT_OPTS.map(([k]) => <option key={k} value={k}>{k}</option>)}
                      </select>
                    </div>
                    <div className="att-field">
                      <label>Absent is written as</label>
                      <select value={optKey(s.absent, ABSENT_OPTS)} onChange={(e) => change({ absent: ABSENT_OPTS.find(([k]) => k === e.target.value)?.[1] ?? null })}>
                        {ABSENT_OPTS.map(([k]) => <option key={k} value={k}>{k}</option>)}
                      </select>
                    </div>
                    <div className="att-field">
                      <label>Empty cell means</label>
                      <select value={s.blank ?? 'auto'} onChange={(e) => change({ blank: e.target.value as Settings['blank'] })}>
                        <option value="auto">Auto ({p.attendance?.blank === 'absent' ? 'absent' : 'present'})</option>
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                      </select>
                    </div>
                    <div className="att-field">
                      <label>Leave (L, ML, OD) counts as</label>
                      <select value={s.leave ?? 'present'} onChange={(e) => change({ leave: e.target.value as Settings['leave'] })}>
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                      </select>
                    </div>
                  </>
                )}
              </div>
              <SheetGrid grid={p.grid} kind={type} flipped={!!p.flipped} onToggleColumn={toggleCol} />
              <button type="button" className="button-secondary" disabled={busy} onClick={() => { setSettings(null); setAiNote(''); check(tab, {}); }}>Reset to automatic</button>
            </div>
          )}

          {type === 'marks' && (
            <table className="att-table">
              <thead><tr><th>Column</th><th>Heading in sheet</th><th>Save as</th><th>Out of</th></tr></thead>
              <tbody>
                {(p.marks ?? []).map((m) => (
                  <tr key={m.col}>
                    <td>{m.col}</td>
                    <td>{m.header} <span className="att-muted">· {m.filled} filled</span></td>
                    <td>
                      <select value={marks[m.col]?.component ?? ''} onChange={(e) => setMarks({ ...marks, [m.col]: { component: e.target.value, max: marks[m.col]?.max ?? m.max } })}>
                        <option value="">Don't import</option>
                        {COMPONENTS.filter((c) => c.id !== 'attendance').map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                      </select>
                    </td>
                    <td>
                      <select value={marks[m.col]?.max ?? m.max} onChange={(e) => setMarks({ ...marks, [m.col]: { component: marks[m.col]?.component ?? '', max: Number(e.target.value) } })}>
                        {[...new Set([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, m.max])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                      {m.fromSheet && <span className="att-muted"> from sheet</span>}
                    </td>
                  </tr>
                ))}
                {!(p.marks ?? []).length && <tr><td colSpan={4} className="att-muted">No number columns found. Try "Adjust how it reads the sheet".</td></tr>}
              </tbody>
            </table>
          )}

          <div className="att-row" style={{ marginTop: '1.2rem' }}>
            <button type="button" onClick={save} disabled={busy || !ready}>{busy ? 'Working…' : source === 'file' ? 'Import now' : 'Link and sync now'}</button>
            <button type="button" className="button-secondary" onClick={onDone} disabled={busy}>Cancel</button>
          </div>
        </>
      )}
      {busy && !p && source === 'file' && <p className="res-hint">Reading the file…</p>}
      {err && <p className="notice notice-error">{err}</p>}
      {done && <p className="notice notice-ok">{done}</p>}
    </div>
  );
}
