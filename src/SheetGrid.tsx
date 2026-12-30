export type GridSnippet = {
  cells: string[][];
  idCol: number;
  nameCol: number | null;
  dateRow: number | null;
  headerRow: number | null;
  dataRows: number[];
  classCols: number[];
  markCols: number[];
  skipped: number[];
  excluded: number[];
  absentCells: [number, number][];
  width: number;
};

export const letter = (c: number) => {
  let s = '';
  let n = c + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

export default function SheetGrid({ grid, kind, flipped, onToggleColumn }: { grid: GridSnippet; kind: 'attendance' | 'marks'; flipped: boolean; onToggleColumn: (c: number) => void }) {
  const data = new Set(grid.dataRows);
  const used = new Set(kind === 'attendance' ? grid.classCols : grid.markCols);
  const skipped = new Set(grid.skipped);
  const excluded = new Set(grid.excluded);
  const absent = new Set(grid.absentCells.map(([r, c]) => `${r}:${c}`));
  const width = grid.cells[0]?.length ?? 0;
  const head = grid.headerRow ?? grid.dateRow;

  const colClass = (c: number) =>
    c === grid.idCol ? 'id' : c === grid.nameCol ? 'name' : excluded.has(c) ? 'off' : skipped.has(c) ? 'skip' : used.has(c) ? 'use' : '';

  return (
    <div className="sg">
      <div className="sg-legend">
        <span><i className="sg-k id" /> Students</span>
        <span><i className="sg-k use" /> {kind === 'attendance' ? 'Classes' : 'Marks'}</span>
        <span><i className="sg-k head" /> {kind === 'attendance' ? 'Date row' : 'Heading row'}</span>
        {kind === 'attendance' && <span><i className="sg-k abs" /> Absent</span>}
        <span><i className="sg-k skip" /> Skipped</span>
        {flipped && <b>Shown turned around: students were across the top.</b>}
      </div>
      <div className="sg-scroll">
        <table className="sg-table">
          <thead>
            <tr>
              <th />
              {Array.from({ length: width }, (_, c) => (
                <th key={c} className={colClass(c)}>
                  {c === grid.idCol || c === grid.nameCol ? letter(c) : (
                    <button type="button" title={excluded.has(c) ? 'Use this column again' : 'Leave this column out'} onClick={() => onToggleColumn(c)}>
                      {letter(c)}{excluded.has(c) ? ' ✕' : ''}
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.cells.map((row, r) => (
              <tr key={r} className={r === head ? 'head' : data.has(r) ? 'data' : ''}>
                <th>{r + 1}</th>
                {row.map((t, c) => (
                  <td key={c} className={`${colClass(c)} ${data.has(r) && absent.has(`${r}:${c}`) ? 'abs' : ''}`}>{t}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="res-hint">Showing the top {grid.cells.length} rows and {width} of {grid.width} columns. Click a column letter to leave it out.</p>
    </div>
  );
}
