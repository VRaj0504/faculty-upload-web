import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, auth } from './firebaseConfig';

type HolidayOverride = {
  date: string;
  name: string;
  addedByEmail?: string;
  rangeStart?: string | null;
  rangeEnd?: string | null;
};

type Entry = { key: string; from: string; to: string; dates: string[]; name: string; addedByEmail?: string };

const MAX_DAYS = 120;

function daysFrom(from: string, to: string): string[] {
  const out: string[] = [];
  const at = new Date(`${from}T00:00:00Z`);
  while (out.length <= MAX_DAYS && at.toISOString().slice(0, 10) <= to) {
    out.push(at.toISOString().slice(0, 10));
    at.setUTCDate(at.getUTCDate() + 1);
  }
  return out;
}

/** Shows a break that was added in one go as one line. */
function toEntries(list: HolidayOverride[]): Entry[] {
  const out = new Map<string, Entry>();
  for (const o of list) {
    const key = o.rangeStart && o.rangeEnd ? `${o.rangeStart}|${o.rangeEnd}|${o.name}` : o.date;
    const hit = out.get(key);
    if (hit) {
      hit.dates.push(o.date);
      hit.to = o.date;
    } else out.set(key, { key, from: o.date, to: o.date, dates: [o.date], name: o.name, addedByEmail: o.addedByEmail });
  }
  return Array.from(out.values());
}

const nice = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const span = (e: { from: string; to: string }) => (e.from === e.to ? nice(e.from) : `${nice(e.from)} to ${nice(e.to)}`);

function AddHoliday() {
  const [date, setDate] = useState('');
  const [lastDate, setLastDate] = useState('');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [overrides, setOverrides] = useState<HolidayOverride[]>([]);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'holidayOverrides'), (snap) => {
      const list = snap.docs
        .map((d) => ({ date: d.id, name: d.data().name, addedByEmail: d.data().addedByEmail, rangeStart: d.data().rangeStart, rangeEnd: d.data().rangeEnd }))
        .sort((a, b) => a.date.localeCompare(b.date));
      setOverrides(list);
    });
    return () => unsubscribe();
  }, []);

  const handlePublish = async () => {
    if (!date || !name.trim()) {
      setStatus('Pick a date and type what the holiday is for.');
      return;
    }
    const last = lastDate || date;
    if (last < date) {
      setStatus('The last day is before the first day.');
      return;
    }
    const dates = daysFrom(date, last);
    if (dates.length > MAX_DAYS) {
      setStatus(`That's more than ${MAX_DAYS} days. Check the dates.`);
      return;
    }
    const clash = overrides.filter((o) => dates.includes(o.date));
    if (clash.length && !confirm(`${clash.map((o) => `${o.date} (${o.name})`).join(', ')} already set. Replace with "${name.trim()}"?`)) {
      return;
    }
    setSaving(true);
    setStatus('');
    try {
      const batch = writeBatch(db);
      for (const d of dates) {
        batch.set(doc(db, 'holidayOverrides', d), {
          name: name.trim(),
          rangeStart: dates.length > 1 ? date : null,
          rangeEnd: dates.length > 1 ? last : null,
          addedBy: auth.currentUser?.uid ?? null,
          addedByEmail: auth.currentUser?.email ?? null,
          addedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setDate('');
      setLastDate('');
      setName('');
      setStatus(
        dates.length > 1
          ? `Published ${date} to ${last}. Class reminders stop on these dates, and everyone gets one message about the break.`
          : `Published. Class reminders for ${date} will stop within a few minutes, and everyone gets a message now and that morning.`,
      );
    } catch (e: any) {
      setStatus(`Couldn't save: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (e: Entry) => {
    if (!confirm(`Remove ${e.name} (${span(e)})? Class reminders for ${e.dates.length > 1 ? 'these dates' : 'that date'} will resume.`)) return;
    try {
      const batch = writeBatch(db);
      e.dates.forEach((d) => batch.delete(doc(db, 'holidayOverrides', d)));
      await batch.commit();
    } catch (err: any) {
      alert(`Couldn't remove it: ${err.message}`);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const entries = toEntries(overrides);
  const upcoming = entries.filter((e) => e.to >= today);
  const past = entries.filter((e) => e.to < today);

  return (
    <div className="card" style={{ width: 640, maxWidth: '100%', padding: '2.5rem', margin: '3rem auto' }}>
      <h1 style={{ fontSize: '1.5rem' }}>Add a Holiday</h1>
      <p style={{ fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
        For a holiday or a long break that isn't already on the app's yearly calendar. Class reminders stop on
        these dates. A long break sends one message, not one every day. Only add this after reading the official
        announcement.
      </p>

      <label style={{ marginTop: '1.25rem', display: 'block' }}>First day</label>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />

      <label style={{ marginTop: '1rem', display: 'block' }}>Last day (only for a break of several days)</label>
      <input type="date" value={lastDate} min={date || undefined} onChange={(e) => setLastDate(e.target.value)} />

      <label style={{ marginTop: '1rem', display: 'block' }}>What's the occasion?</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Ganesh Visarjan or Summer Break"
      />

      {status && <p style={{ marginTop: '1rem', fontSize: '0.9rem' }}>{status}</p>}

      <button onClick={handlePublish} disabled={saving} style={{ width: '100%', marginTop: '1.25rem' }}>
        {saving ? 'Saving…' : 'Publish Holiday'}
      </button>

      {upcoming.length > 0 && (
        <>
          <h2 style={{ fontSize: '1.05rem', marginTop: '2rem' }}>Upcoming</h2>
          {upcoming.map((o) => (
            <div key={o.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--rule, #e5e5e5)' }}>
              <div>
                <strong>{span(o)}</strong> — {o.name}
                {o.addedByEmail && <span style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}> · added by {o.addedByEmail}</span>}
              </div>
              <button onClick={() => handleRemove(o)} className="button-secondary" style={{ fontSize: '0.78rem', padding: '0.2rem 0.6rem' }}>
                Remove
              </button>
            </div>
          ))}
        </>
      )}

      {past.length > 0 && (
        <>
          <h2 style={{ fontSize: '1.05rem', marginTop: '2rem', color: 'var(--ink-soft)' }}>Past</h2>
          {past.map((o) => (
            <div key={o.key} style={{ padding: '0.4rem 0', fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
              {span(o)} — {o.name}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

export default AddHoliday;
