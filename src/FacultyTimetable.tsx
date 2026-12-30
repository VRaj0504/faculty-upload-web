import { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { auth, db } from './firebaseConfig';
import { getDocsCached } from './cachedCollection';
import { getPdfjs } from './timetableImport';
import { readFacultyTimetablePdf, type FacultySlot, type FacultyTimetable } from './facultyTimetablePdf';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export type StoredFaculty = { key: string; name: string; slots: FacultySlot[] };

export async function loadFacultyTimetables(): Promise<StoredFaculty[]> {
  const snap = await getDocs(collection(db, 'facultyTimetables'));
  return snap.docs
    .map((d) => ({ key: d.id, name: String(d.get('name') ?? d.id), slots: (d.get('slots') ?? []) as FacultySlot[] }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const tokens = (n: string) =>
  String(n ?? '')
    .toLowerCase()
    .replace(/\b(dr|prof|mr|mrs|ms|shri|smt)\b\.?/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

const close = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && editDistance(a, b) <= (Math.max(a.length, b.length) >= 7 ? 2 : 1));

export function matchFaculty(name: string, list: StoredFaculty[]): StoredFaculty | null {
  const mine = tokens(name);
  if (!mine.length) return null;
  const scored = list
    .map((f) => {
      const theirs = tokens(f.name);
      const hits = theirs.filter((t) => mine.some((m) => close(m, t))).length;
      return { f, hits, full: hits === theirs.length && theirs.length > 0 };
    })
    .filter((s) => s.hits >= 2 || (s.full && s.hits >= 1 && mine.length === 1))
    .sort((a, b) => Number(b.full) - Number(a.full) || b.hits - a.hits);
  if (!scored.length) return null;
  if (scored[1] && scored[1].hits === scored[0].hits && scored[1].full === scored[0].full) return null;
  return scored[0].f;
}

const toMinutes = (t: string) => {
  const m = String(t ?? '').match(/^(\d{1,2}):(\d{2})$/);
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : -1;
};

const formatTime = (t: string) => {
  const mins = toMinutes(t);
  if (mins < 0) return t;
  const h = Math.floor(mins / 60);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(mins % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

const codeKey = (c: string) => c.toUpperCase().replace(/\s+/g, '');

function FacultyImport({ onSaved, hasExisting }: { onSaved: () => void; hasExisting: boolean }) {
  const [parsed, setParsed] = useState<FacultyTimetable[] | null>(null);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const read = async (file: File) => {
    setErr('');
    setMsg('');
    setParsed(null);
    setBusy(true);
    try {
      const pdfjs = await getPdfjs();
      const list = await readFacultyTimetablePdf(pdfjs as never, new Uint8Array(await file.arrayBuffer()));
      if (!list.length) throw new Error('No faculty pages found. Upload the aSc "all faculty" timetable PDF.');
      setParsed(list);
      setFileName(file.name);
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  };

  const save = async () => {
    if (!parsed) return;
    setBusy(true);
    setErr('');
    try {
      const keep = new Set(parsed.map((p) => p.key));
      const old = await getDocs(collection(db, 'facultyTimetables'));
      let batch = writeBatch(db);
      let n = 0;
      const flush = async () => { if (n) { await batch.commit(); batch = writeBatch(db); n = 0; } };
      for (const d of old.docs) {
        if (!keep.has(d.id)) { batch.delete(d.ref); n++; }
        if (n >= 400) await flush();
      }
      for (const f of parsed) {
        batch.set(doc(db, 'facultyTimetables', f.key), {
          name: f.name, slots: f.slots, source: fileName, importedAt: serverTimestamp(), importedBy: auth.currentUser?.uid ?? '',
        });
        if (++n >= 400) await flush();
      }
      await flush();
      setMsg(`Saved ${parsed.length} faculty timetables.`);
      setParsed(null);
      onSaved();
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  };

  const empty = parsed?.filter((p) => p.slots.length === 0) ?? [];
  return (
    <div style={{ marginTop: '1.25rem', padding: '1rem 1.1rem', border: '1px solid var(--line)', borderRadius: 12 }}>
      <strong>{hasExisting ? 'Replace faculty timetables' : 'Upload the faculty timetable'}</strong>
      <p style={{ fontSize: '0.82rem', color: 'var(--ink-soft)', margin: '0.3rem 0 0.7rem' }}>
        Upload the aSc "all faculty" PDF (one page per teacher). Every teacher then sees exactly their own page here, matched by full name.
      </p>
      <label className="button-secondary" style={{ display: 'inline-block', cursor: 'pointer' }}>
        {busy && !parsed ? 'Reading…' : 'Choose PDF'}
        <input type="file" accept="application/pdf" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ''; }} />
      </label>
      {err && <p className="notice notice-error" style={{ marginTop: '0.75rem' }}>{err}</p>}
      {msg && <p className="notice notice-ok" style={{ marginTop: '0.75rem' }}>{msg}</p>}
      {parsed && (
        <div style={{ marginTop: '0.9rem' }}>
          <p style={{ fontSize: '0.85rem', margin: 0 }}>
            Found <strong>{parsed.length}</strong> people and <strong>{parsed.reduce((s, p) => s + p.slots.length, 0)}</strong> classes in {fileName}.
            {empty.length > 0 && ` ${empty.length} page${empty.length === 1 ? ' is' : 's are'} empty in the PDF (${empty.map((e) => e.name).join(', ')}).`}
            {' '}Check a few, then save.
          </p>
          <div style={{ maxHeight: 320, overflow: 'auto', marginTop: '0.6rem', border: '1px solid var(--line)', borderRadius: 8 }}>
            {parsed.map((p) => (
              <div key={p.key} style={{ borderBottom: '1px solid var(--line)' }}>
                <button type="button" onClick={() => setOpen(open === p.key ? null : p.key)} style={{ all: 'unset', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', width: '100%', padding: '0.45rem 0.7rem', fontSize: '0.85rem', boxSizing: 'border-box' }}>
                  <span>{p.name}</span>
                  <span style={{ color: p.warnings.length ? '#b45309' : 'var(--ink-soft)' }}>{p.slots.length} classes{p.warnings.length ? ` · ${p.warnings.length} to check` : ''} {open === p.key ? '▴' : '▾'}</span>
                </button>
                {open === p.key && (
                  <div style={{ padding: '0 0.7rem 0.6rem', fontSize: '0.8rem' }}>
                    {p.slots.map((s, i) => (
                      <div key={i}>{s.day.slice(0, 3)} {formatTime(s.startTime)}–{formatTime(s.endTime)} · <strong>{s.subjectCode}</strong> · {s.classes}{s.group ? ` · ${s.group}` : ''} · {s.room}</div>
                    ))}
                    {p.warnings.map((w, i) => <div key={`w${i}`} style={{ color: '#b45309' }}>{w}</div>)}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
            <button type="button" onClick={save} disabled={busy}>{busy ? 'Saving…' : `Save all ${parsed.length}`}</button>
            <button type="button" className="button-secondary" onClick={() => setParsed(null)} disabled={busy}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FacultyTimetablePage({ role, name, list, reload, fallback }: { role: string | null; name: string; list: StoredFaculty[]; reload: () => void; fallback: React.ReactNode }) {
  const isAdmin = role === 'admin';
  const [chosen, setChosen] = useState<string>('');
  const [saved, setSaved] = useState<string | null | undefined>(undefined);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [showImport, setShowImport] = useState(false);
  const auto = useMemo(() => matchFaculty(name, list), [name, list]);
  const uid = auth.currentUser?.uid;

  useEffect(() => {
    if (!uid) { setSaved(null); return; }
    getDoc(doc(db, 'users', uid, 'private', 'timetable')).then((s) => setSaved(s.exists() ? String(s.get('facultyKey') ?? '') || null : null), () => setSaved(null));
  }, [uid]);

  useEffect(() => {
    getDocsCached('timetable').then((snap) => {
      const m = new Map<string, string>();
      snap.forEach((d) => {
        for (const day of (d.data().days ?? []) as { slots?: { subjectCode?: string; subjectName?: string }[] }[]) {
          for (const s of day.slots ?? []) {
            if (!s.subjectName || !s.subjectCode) continue;
            for (const part of s.subjectCode.split(/[\\/]/)) if (!m.has(codeKey(part))) m.set(codeKey(part), s.subjectName);
          }
        }
      });
      setNames(m);
    }, () => {});
  }, []);

  useEffect(() => {
    if (saved === undefined || chosen) return;
    const pick = (saved && list.find((f) => f.key === saved)) || auto;
    if (pick) setChosen(pick.key);
  }, [saved, auto, list, chosen]);

  const me = list.find((f) => f.key === chosen) ?? null;

  const choose = async (key: string) => {
    setChosen(key);
    if (!isAdmin && uid) {
      setSaved(key);
      await setDoc(doc(db, 'users', uid, 'private', 'timetable'), { facultyKey: key, at: serverTimestamp() }).catch(() => {});
    }
  };

  const byDay = useMemo(() => {
    const out: Record<string, FacultySlot[]> = Object.fromEntries(WEEKDAYS.map((d) => [d, []]));
    for (const s of me?.slots ?? []) (out[s.day] ??= []).push(s);
    for (const d of Object.keys(out)) out[d].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
    return out;
  }, [me]);

  const days = WEEKDAYS.filter((d) => d !== 'Saturday' || byDay.Saturday.length);
  const total = me?.slots.length ?? 0;
  const hours = (me?.slots ?? []).reduce((h, s) => h + (toMinutes(s.endTime) - toMinutes(s.startTime)) / 60, 0);

  const clashes = useMemo(() => {
    const found: string[] = [];
    for (const d of days) {
      const s = byDay[d];
      for (let i = 0; i < s.length; i++)
        for (let j = i + 1; j < s.length; j++)
          if (toMinutes(s[i].startTime) < toMinutes(s[j].endTime) && toMinutes(s[j].startTime) < toMinutes(s[i].endTime) && s[i].subjectCode !== s[j].subjectCode)
            found.push(`${d} ${formatTime(s[j].startTime)}: ${s[i].subjectCode} and ${s[j].subjectCode}`);
    }
    return found;
  }, [byDay, days]);

  if (!list.length) {
    return (
      <>
        {isAdmin && (
          <div className="card" style={{ width: 760, padding: '1.5rem 2.5rem', margin: '3rem auto 0' }}>
            <FacultyImport onSaved={reload} hasExisting={false} />
          </div>
        )}
        {fallback}
      </>
    );
  }

  return (
    <div className="card" style={{ width: 760, padding: '2.5rem', margin: '3rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>My Timetable</h1>
        {isAdmin && <button type="button" className="button-secondary" onClick={() => setShowImport((v) => !v)}>{showImport ? 'Close upload' : 'Upload new faculty PDF'}</button>}
      </div>
      <p style={{ fontSize: '0.85rem', color: 'var(--ink-soft)' }}>From the faculty timetable published by the Timetable Committee.</p>

      {isAdmin && showImport && <FacultyImport onSaved={() => { setShowImport(false); reload(); }} hasExisting />}

      <div style={{ marginTop: '1.25rem' }}>
        <label>{isAdmin ? 'Faculty' : me ? 'Showing the timetable of' : 'Which one is you?'}</label>
        <select value={chosen} onChange={(e) => choose(e.target.value)} style={{ width: '100%' }}>
          <option value="">Pick a name…</option>
          {list.map((f) => <option key={f.key} value={f.key}>{f.name}</option>)}
        </select>
        {!isAdmin && !me && saved !== undefined && (
          <p style={{ fontSize: '0.8rem', color: 'var(--ink-soft)', marginTop: '0.4rem' }}>
            Your login name ({name}) is spelled differently from the timetable. Pick your name once; it is remembered.
          </p>
        )}
      </div>

      {me && (
        <>
          <p style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
            {total === 0 ? 'No classes on this timetable.' : `${total} class${total === 1 ? '' : 'es'} a week · ${hours} hour${hours === 1 ? '' : 's'} of teaching.`}
          </p>
          {clashes.length > 0 && (
            <div className="notice notice-warn" style={{ marginTop: '0.5rem' }}>
              <strong>Two classes at the same time</strong>
              <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1.2rem' }}>{clashes.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
          )}
          {days.map((day) => (
            <div key={day} style={{ marginTop: '1.25rem' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '0.4rem' }}>{day}</h3>
              {byDay[day].length === 0 ? (
                <p style={{ fontSize: '0.8rem', color: 'var(--ink-soft)', margin: 0 }}>No classes.</p>
              ) : (
                byDay[day].map((s, i) => {
                  const subject = s.subjectCode.split(' / ').map((c) => names.get(codeKey(c))).find(Boolean);
                  const lab = /lab/i.test(s.room) || toMinutes(s.endTime) - toMinutes(s.startTime) >= 120;
                  return (
                    <div key={`${s.startTime}-${i}`} style={{ display: 'flex', gap: '0.75rem', alignItems: 'baseline', padding: '0.5rem 0.6rem', border: '1px solid var(--line)', borderRadius: 6, marginBottom: '0.35rem', fontSize: '0.85rem' }}>
                      <span style={{ fontWeight: 600, whiteSpace: 'nowrap', minWidth: 150 }}>{formatTime(s.startTime)}–{formatTime(s.endTime)}</span>
                      <span style={{ flex: 1 }}>
                        <strong>{s.subjectCode}</strong>
                        {subject ? ` · ${subject}` : ''}
                        {lab ? ' · Lab' : ''}
                        <br />
                        <span style={{ color: 'var(--ink-soft)' }}>
                          {s.classes}
                          {s.group ? ` · ${s.group}` : ''}
                          {s.room ? ` · ${s.room}` : ''}
                        </span>
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
