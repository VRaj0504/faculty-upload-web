export type PdfWord = { x: number; y: number; w: number; size: number; text: string };

export type FacultySlot = {
  day: string;
  startTime: string;
  endTime: string;
  subjectCode: string;
  room: string;
  classes: string;
  group: string;
};

export type FacultyTimetable = { name: string; key: string; slots: FacultySlot[]; warnings: string[] };

const DAY_NAMES: Record<string, string> = { MO: 'Monday', TU: 'Tuesday', WE: 'Wednesday', TH: 'Thursday', FR: 'Friday', SA: 'Saturday' };
const CODE = /^((?:[A-Z]{2,4}\s?\d{3,4}(?:[A-Z](?![A-Z]))?)(?:\s*[\\/]\s*[A-Z]{2,4}\s?\d{3,4}(?:[A-Z](?![A-Z]))?)*)\s*[\\/]?\s*(.*)$/;
const ROOM = /^(CR\s*-?\s*\d+|[A-Z]{2,4}\s*LAB\s*-?\s*\d*|LAB\s*\d*|LH\s*-?\s*\d+|AUDI.*|SEMINAR.*|ONLINE|LIBRARY|[A-Z]?\d{3})$/i;
const GROUP = /^(Group|Div\.?|Batch|Entire)/i;

export function facultyKey(name: string): string {
  return name.toLowerCase().replace(/\b(dr|prof|mr|mrs|ms)\b\.?/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function timeOf(label: string, end: boolean): string {
  const parts = label.split(/\s*-\s*/);
  const raw = (end ? parts[1] : parts[0]) ?? '';
  const m = raw.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return '';
  let h = parseInt(m[1], 10);
  const mer = m[3] ?? (end ? '' : (parts[1] ?? '').match(/AM|PM/i)?.[0] ?? '');
  if (/pm/i.test(mer) && h !== 12) h += 12;
  if (/am/i.test(mer) && h === 12) h = 0;
  if (!mer && h >= 1 && h <= 7) h += 12;
  return `${h}:${m[2]}`;
}

function fixStartTimes(cols: { start: string; end: string }[]) {
  for (const c of cols) {
    const [sh] = c.start.split(':').map(Number);
    const [eh] = c.end.split(':').map(Number);
    if (sh > eh && sh >= 12) c.start = `${sh - 12}:${c.start.split(':')[1]}`;
    if (eh - sh > 2 && sh < 12) c.start = `${sh + 12}:${c.start.split(':')[1]}`;
  }
}

function joinClassLines(lines: string[]): string {
  const text = lines.join(' ').replace(/\s+/g, ' ').replace(/\s*\/\s*/g, ' / ').trim();
  return text.replace(/(\S)\s+(?=(SEM|MTECH|M\.TECH|PHD|PhD|RS)\b)/g, (m, a) => (a === '/' ? m : `${a} / `)).replace(/\/\s*\/+/g, '/').replace(/^\/\s*|\s*\/$/g, '');
}

export function parseFacultyPage(words: PdfWord[]): FacultyTimetable | null {
  const big = words.filter((w) => w.size >= 25);
  const dayLabels = big.filter((w) => DAY_NAMES[w.text.trim().toUpperCase()]).sort((a, b) => a.y - b.y);
  const titleCandidates = big.filter((w) => !DAY_NAMES[w.text.trim().toUpperCase()]).sort((a, b) => a.y - b.y);
  const name = titleCandidates[0]?.text.trim() ?? '';
  if (!name || dayLabels.length === 0) return null;

  const periodNums = words.filter((w) => /^\d{1,2}$/.test(w.text.trim()) && w.size >= 12 && w.y < dayLabels[0].y).sort((a, b) => a.x - b.x);
  const timeLabels = words.filter((w) => /\d{1,2}:\d{2}.*-.*\d{1,2}:\d{2}/.test(w.text)).sort((a, b) => a.x - b.x);
  if (periodNums.length < 2 || timeLabels.length < periodNums.length) return null;

  const centers = periodNums.map((p) => p.x + p.w / 2);
  const width = (centers[centers.length - 1] - centers[0]) / (centers.length - 1);
  const cols = centers.map((c) => {
    const t = timeLabels.reduce((best, w) => (Math.abs(w.x + w.w / 2 - c) < Math.abs(best.x + best.w / 2 - c) ? w : best));
    return { left: c - width / 2, right: c + width / 2, start: timeOf(t.text, false), end: timeOf(t.text, true) };
  });
  fixStartTimes(cols);

  const headerBottom = Math.max(...timeLabels.map((t) => t.y)) + 6;
  const rowH = dayLabels.length > 1 ? (dayLabels[dayLabels.length - 1].y - dayLabels[0].y) / (dayLabels.length - 1) : 87;
  const rows = dayLabels.map((d, i) => ({ day: DAY_NAMES[d.text.trim().toUpperCase()], top: headerBottom + i * rowH, bottom: headerBottom + (i + 1) * rowH }));

  const colOf = (x: number) => {
    let i = cols.findIndex((c) => x >= c.left - 2 && x < c.right + 2);
    if (i < 0) i = x < cols[0].left ? 0 : cols.length - 1;
    return i;
  };
  const rowOf = (y: number) => rows.findIndex((r) => y > r.top && y <= r.bottom);

  const grid = words.filter((w) => w.y > headerBottom && w.x > cols[0].left - 4 && !DAY_NAMES[w.text.trim().toUpperCase()] && w !== titleCandidates[0] && !/Timetable Committee|aSc Timetables/.test(w.text));
  const small = grid.filter((w) => w.size < 12);
  const large = grid.filter((w) => w.size >= 12);

  type Block = { row: number; c0: number; c1: number; y: number; code: string; room: string; group: string; classLines: { x: number; y: number; text: string }[] };
  const blocks: Block[] = [];
  const used = new Set<PdfWord>();

  for (const w of small.sort((a, b) => a.y - b.y || a.x - b.x)) {
    const m = w.text.trim().match(CODE);
    if (!m || GROUP.test(w.text)) continue;
    const r = rowOf(w.y);
    if (r < 0) continue;
    used.add(w);
    let room = (m[2] ?? '').trim();
    let right = w.x + w.w;
    if (!room || !ROOM.test(room)) {
      const nextCode = small
        .filter((o) => o !== w && Math.abs(o.y - w.y) < 1.5 && o.x > w.x + 2 && CODE.test(o.text.trim()))
        .reduce((min, o) => Math.min(min, o.x), Infinity);
      const sameLine = small
        .filter((o) => o !== w && !used.has(o) && Math.abs(o.y - w.y) < 1.5 && o.x > w.x + w.w * 0.5 && o.x < nextCode && !CODE.test(o.text.trim()))
        .sort((a, b) => a.x - b.x)[0];
      if (sameLine && rowOf(sameLine.y) === r) {
        room = [room, sameLine.text.trim()].filter(Boolean).join(' ');
        right = sameLine.x + sameLine.w;
        used.add(sameLine);
      }
    }
    const c0 = colOf(w.x);
    const c1 = Math.max(c0, colOf(right - 3));
    blocks.push({ row: r, c0, c1, y: w.y, code: m[1].replace(/\s*[\\/]\s*/g, ' / ').replace(/\s+/g, ' ').trim(), room, group: '', classLines: [] });
  }

  const blockFor = (x: number, y: number) => {
    const r = rowOf(y);
    const cands = blocks.filter((b) => b.row === r && x >= cols[b.c0].left - 4 && x <= cols[b.c1].right + 4 && b.y < y + 1);
    return cands.sort((a, b) => b.y - a.y || Math.abs(x - cols[a.c0].left) - Math.abs(x - cols[b.c0].left))[0];
  };

  for (const w of small) {
    if (used.has(w)) continue;
    if (GROUP.test(w.text.trim()) || /^(1|2|Group\s*\d)$/.test(w.text.trim())) {
      const b = blockFor(w.x, w.y);
      if (b) { b.group = [b.group, w.text.trim()].filter(Boolean).join(' '); used.add(w); }
    }
  }
  for (const w of [...large, ...small.filter((s) => !used.has(s))]) {
    const b = blockFor(w.x + Math.min(w.w, 10) / 2, w.y);
    if (b) b.classLines.push({ x: w.x, y: w.y, text: w.text.trim() });
  }

  const warnings: string[] = [];
  const slots: FacultySlot[] = blocks.map((b) => {
    const lines = b.classLines.sort((a, c) => a.y - c.y || a.x - c.x).map((l) => l.text);
    const groupBits = lines.filter((l) => GROUP.test(l));
    const classes = joinClassLines(lines.filter((l) => !GROUP.test(l)));
    if (!classes) warnings.push(`${rows[b.row].day} ${cols[b.c0].start}: class not found for ${b.code}`);
    return {
      day: rows[b.row].day,
      startTime: cols[b.c0].start,
      endTime: cols[b.c1].end,
      subjectCode: b.code,
      room: b.room,
      classes,
      group: [b.group, ...groupBits].filter(Boolean).join(' ').replace(/\s*\/\s*/g, ' / ').trim(),
    };
  });
  slots.sort((a, b) => Object.values(DAY_NAMES).indexOf(a.day) - Object.values(DAY_NAMES).indexOf(b.day) || a.startTime.localeCompare(b.startTime, undefined, { numeric: true }));
  const merged: FacultySlot[] = [];
  for (const s of slots) {
    const prev = merged[merged.length - 1];
    if (prev && prev.day === s.day && prev.endTime === s.startTime && prev.subjectCode === s.subjectCode && prev.room === s.room && prev.classes === s.classes && prev.group === s.group) prev.endTime = s.endTime;
    else merged.push({ ...s });
  }
  return { name, key: facultyKey(name), slots: merged, warnings };
}

type PdfjsLike = {
  getDocument: (src: { data: Uint8Array }) => { promise: Promise<any> };
  Util: { transform: (a: number[], b: number[]) => number[] };
};

export async function readFacultyTimetablePdf(pdfjs: PdfjsLike, data: Uint8Array): Promise<FacultyTimetable[]> {
  const pdf = await pdfjs.getDocument({ data }).promise;
  const out: FacultyTimetable[] = [];
  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const vp = page.getViewport({ scale: 1 });
      const tc = await page.getTextContent();
      const words: PdfWord[] = [];
      for (const it of tc.items as { str: string; transform: number[]; width: number }[]) {
        if (!it.str || !it.str.trim()) continue;
        const m = pdfjs.Util.transform(vp.transform, it.transform);
        words.push({ x: m[4], y: m[5], w: it.width, size: Math.hypot(m[2], m[3]), text: it.str });
      }
      const tt = parseFacultyPage(words);
      if (tt) out.push(tt);
    }
  } finally {
    pdf.destroy?.();
  }
  return out;
}
