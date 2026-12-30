import { getDocsCached } from './cachedCollection';
import { curriculumFor, docScheme, newCurriculum, schemeOf, type Scheme } from './curriculum';

type Doc = { branch?: string; semester?: number; code?: string; name?: string; scheme?: unknown };
type Item = { branch?: string; semester?: number | null; admissionYear?: number | null; subjectCode?: string; subjectName?: string };

const norm = (c: unknown) => String(c ?? '').replace(/\s+/g, '').toUpperCase();
export const normName = (n: unknown) =>
  String(n ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(lab|laboratory|theory)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const label = (s: Scheme) => (s === '2023' ? '2023 curriculum, batches up to 2024' : '2025 curriculum, batches from 2025');

async function liveDocs(): Promise<Doc[]> {
  try {
    const snap = await getDocsCached('curriculum');
    return snap.docs.map((d) => d.data() as Doc);
  } catch {
    return [];
  }
}

export async function allowedSubjects(semester: number, admissionYear: number): Promise<Map<string, string>> {
  const scheme = schemeOf(admissionYear);
  const out = new Map<string, string>();
  for (const d of await liveDocs()) {
    if (Number(d.semester) !== semester || docScheme(d) !== scheme || !d.code) continue;
    out.set(norm(d.code), String(d.name ?? d.code));
  }
  for (const b of Object.keys(newCurriculum)) for (const s of curriculumFor(b, semester, admissionYear)) if (!out.has(norm(s.code))) out.set(norm(s.code), s.name);
  return out;
}

export async function checkSubjects(items: Item[]): Promise<string | null> {
  const seen = new Set<string>();
  const docs = await liveDocs();
  for (const it of items) {
    const sem = Number(it.semester);
    const year = Number(it.admissionYear);
    const code = norm(it.subjectCode);
    if (!sem || !year || !code) continue;
    const key = `${sem}|${year}|${code}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const allowed = await allowedSubjects(sem, year);
    if (allowed.has(code)) continue;
    const scheme = schemeOf(year);
    const other = docs.find((d) => norm(d.code) === code && Number(d.semester) === sem && docScheme(d) !== scheme);
    const name = normName(it.subjectName || other?.name);
    const match = name ? Array.from(allowed.entries()).find(([, n]) => normName(n) === name) : undefined;
    return (
      `${code} isn't a subject for the ${year} batch in semester ${sem} (${label(scheme)}).` +
      (match ? ` Did you mean ${match[0]} ${match[1]}? Pick that subject and try again.` : ' Pick the subject from the list for this batch, or add it on the Curriculum page first.')
    );
  }
  return null;
}
