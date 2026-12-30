

export const FACULTY_LEGEND: Record<string, string> = {
  "K.D.": "Kaustubh Dhondge",
  "R.K.": "Ritesh Kumar",
  "RRP": "Reema Patel",
  "P.S.": "Pradeep Singh",
  "R.N": "Rachit Nimavat",
  "D.N": "Nidhi Desai",
  "PJM": "Prathana Jagat Mehta",
  "N B": "Nayan Behera",
  "A.D": "Abisek Dahal",
  "D.R.": "Diksha Rangwani",
  "T.G.": "Trupti Gondaliya",
  "K.Y.": "Khamosh Yadav",
  "SRS": "Sudeep Sharma",
  "SVR": "Sivavenkateswara Rao V.",
  "VAP": "Priyadarshini CVA",
  "H.G.": "Hemant Goklani",
  "T.D.": "Tanmay Dubey",
  "S.M.": "Shikha Maurya",
  "L.C.": "Lokendra Chouhan",
  "AN": "Neelima Agrawal",
  "MR": "Manish Rai",
  "DP": "Dhiraj K. Patel",
  "RDM": "Rahul D. Mishra",
  "RK": "Rahul K Patel",
  "SR": "Sejal K Rathod",
  "AT": "Anandatheertan Srinivasan",
  "BP": "Bikash Patra",
  "ND": "Nishad Deshpande",
  "APS": "Anand Pratap Singh",
  "AP": "Aarti Patle",
  "VP": "Vijay K Patel",
  "SKS": "Sameer Kumar Singh",
};

const BUILT_IN: Record<string, string> = { ...FACULTY_LEGEND };

export function applyLegend(map: Record<string, unknown> | null | undefined) {
  const next: Record<string, string> = map && Object.keys(map).length ? {} : { ...BUILT_IN };
  if (map) for (const [k, v] of Object.entries(map)) if (k.trim() && String(v ?? '').trim()) next[k] = String(v).trim();
  for (const k of Object.keys(FACULTY_LEGEND)) delete FACULTY_LEGEND[k];
  Object.assign(FACULTY_LEGEND, next);
}

export function legendOptions(): { initials: string; name: string }[] {
  return Object.entries(FACULTY_LEGEND)
    .map(([initials, name]) => ({ initials, name: name.trim() }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
