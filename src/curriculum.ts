

export type CurriculumSubject = {
  code: string;
  name: string;
  credits?: number;
  elective?: string;
};

export type BranchCurriculum = Record<number, CurriculumSubject[]>;

type BranchKey = 'CSE' | 'ECE' | 'MNC';

export const newCurriculum: Record<BranchKey, BranchCurriculum> = {
  CSE: {
    1: [
      { code: 'CS101', name: 'Fundamentals of Computer & C Programming', credits: 4 },
      { code: 'AS101', name: 'Engineering Physics', credits: 4 },
      { code: 'MS101', name: 'Engineering Mathematics', credits: 4 },
      { code: 'AS102', name: 'Fundamentals of Biological Sciences', credits: 2 },
      { code: 'EC101', name: 'ICT Workshop - I', credits: 2 },
      { code: 'EC102', name: 'Introduction to Electrical Engineering', credits: 3 },
      { code: 'HS101', name: 'Communication Skills and Personality Development', credits: 2 },
    ],
    2: [
      { code: 'CS201', name: 'Data Structures and Algorithms using C', credits: 4 },
      { code: 'EC201', name: 'Digital Systems', credits: 4 },
      { code: 'MS201', name: 'Probability Theory and Stochastic Processes', credits: 4 },
      { code: 'MS202', name: 'Discrete Mathematics', credits: 4 },
      { code: 'CS202', name: 'ICT Workshop - II', credits: 2 },
      { code: 'HS201', name: 'Engineering Arts and Sciences', credits: 2 },
    ],
    3: [
      { code: 'CS301', name: 'Computer Organization and Architecture', credits: 3 },
      { code: 'CS302', name: 'Object Oriented Programming', credits: 4 },
      { code: 'CS303', name: 'Programming for Problem Solving', credits: 4 },
      { code: 'CS304', name: 'Database Management Systems', credits: 4 },
      { code: 'CS305', name: 'Software Engineering', credits: 3 },
      { code: 'HS301', name: 'Economics & Business Management', credits: 2 },
    ],
    4: [
      { code: 'CS401', name: 'Operating System', credits: 4 },
      { code: 'MS401', name: 'Numerical Analysis', credits: 4 },
      { code: 'CS402', name: 'Data Science', credits: 4 },
      { code: 'CS403', name: 'Design Analysis and Algorithm', credits: 3 },
      { code: 'CS404', name: 'Formal Language and Automata Theory', credits: 3 },
      { code: 'EC405', name: 'Analog & Digital Communication', credits: 3 },
    ],
    5: [
      { code: 'CS501', name: 'Compiler Design', credits: 4 },
      { code: 'CS502', name: 'Computer Networks', credits: 4 },
      { code: 'CS503', name: 'Artificial Intelligence', credits: 4 },
      { code: 'MS501', name: 'Mathematical Optimization', credits: 3 },
      { code: 'HS501', name: 'Innovation & Entrepreneurship', credits: 2 },
      { code: 'CS511', name: 'Computers & Law', credits: 3, elective: 'E-1' },
      { code: 'CS512', name: 'High Performance Computing', credits: 3, elective: 'E-1' },
      { code: 'EC512', name: 'Embedded Systems', credits: 3, elective: 'E-1' },
      { code: 'EC513', name: 'Image Processing', credits: 3, elective: 'E-1' },
      { code: 'AS512', name: 'Astronomy & Astrophysics', credits: 3, elective: 'E-1' },
    ],
    6: [
      { code: 'CS601', name: 'Machine Learning', credits: 4 },
      { code: 'CS602', name: 'Information Security', credits: 4 },
      { code: 'CS603', name: 'Cloud Computing', credits: 4 },
      { code: 'CS604', name: 'Mini Project', credits: 2 },
      { code: 'EC611', name: 'Smart Grid Analysis & Energy System', credits: 3, elective: 'E-2/E-3' },
      { code: 'CS611', name: 'Computer Vision', credits: 3, elective: 'E-2/E-3' },
      { code: 'CS612', name: 'Advanced Computer Networks', credits: 3, elective: 'E-2/E-3' },
      { code: 'AS613', name: 'Application of Histopathology', credits: 3, elective: 'E-2/E-3' },
      { code: 'CS613', name: 'Human-Computer Interface', credits: 3, elective: 'E-2/E-3' },
      { code: 'CS615', name: 'Advanced Database Management', credits: 3, elective: 'E-2/E-3' },
      { code: 'CS616', name: 'Augmented and Virtual Reality', credits: 3, elective: 'E-2/E-3' },
      { code: 'EC612', name: 'Information Theory & Coding', credits: 3, elective: 'E-2/E-3' },
      { code: 'HS617', name: 'Computational Finance', credits: 3, elective: 'E-2/E-3' },
      { code: 'AS612', name: 'Bioinformatics', credits: 3, elective: 'E-2/E-3' },
    ],
    7: [
      { code: 'CS701', name: 'Advanced AI/ML', credits: 4 },
      { code: 'CS702', name: 'Internet of Things', credits: 3 },
      { code: 'CS703', name: 'Parallel and Distributed Systems', credits: 4 },
      { code: 'HS701', name: 'Program Management', credits: 2 },
      { code: 'CS711', name: 'Information Retrieval', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS712', name: 'Block-Chain & Ledger', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS713', name: 'AI Ethics and Safety', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS714', name: 'Multiagent Systems', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS715', name: 'Computer Forensic', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS716', name: 'Cyber Security', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS717', name: 'Edge Computing', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS718', name: 'Computer Ethics & Public Policy', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS719', name: 'Intelligent Transportation System', credits: 3, elective: 'E-4/E-5' },
      { code: 'EC713', name: 'Quantum Computing & Communication', credits: 3, elective: 'E-4/E-5' },
      { code: 'EC717', name: 'Wireless Communication', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS720', name: 'Social Network Analysis', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS721', name: 'Computational Video Conferencing', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS722', name: 'Cinematics', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS723', name: 'Industry 5.0', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS724', name: 'Sustainability: AI for Environment & Climate Change', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS725', name: 'Autonomous and Automotive Systems', credits: 3, elective: 'E-4/E-5' },
      { code: 'CS726', name: 'Computational Photography', credits: 3, elective: 'E-4/E-5' },
      { code: 'EC714', name: 'Robotics and Automation', credits: 3, elective: 'E-4/E-5' },
      { code: 'EC716', name: 'Space Technology', credits: 3, elective: 'E-4/E-5' },
      { code: 'EC718', name: 'Digital Signal Processing', credits: 3, elective: 'E-4/E-5' },
      { code: 'AS711', name: 'Computational Molecular Biology', credits: 3, elective: 'E-4/E-5' },
    ],
    8: [
      { code: 'CS801', name: 'B.Tech. Project', credits: 20 },
    ],
  },
  ECE: {
    1: [
      { code: 'CS101', name: 'Fundamentals of Computers & Programming' },
      { code: 'AS101', name: 'Engineering Physics' },
      { code: 'MS101', name: 'Engineering Mathematics' },
      { code: 'AS102', name: 'Fundamentals of Biological Sciences' },
      { code: 'EC101', name: 'ICT Workshop - I' },
      { code: 'EC102', name: 'Introduction to Electrical Engineering' },
      { code: 'HS101', name: 'Communication Skills and Personality Development' },
    ],
    2: [
      { code: 'CS201', name: 'Data Structure and Algorithms using C' },
      { code: 'EC201', name: 'Digital Systems' },
      { code: 'MS201', name: 'Probability Theory and Stochastic Processes' },
      { code: 'MS202', name: 'Discrete Mathematics' },
      { code: 'CS202', name: 'ICT Workshop - II' },
      { code: 'HS201', name: 'Engineering Arts and Sciences' },
    ],
    3: [
      { code: 'CS301', name: 'Computer Organization and Architecture' },
      { code: 'EC301', name: 'Signal and Systems' },
      { code: 'CS303', name: 'Programming for Problem Solving' },
      { code: 'EC302', name: 'Electronics Devices and Circuits' },
      { code: 'EC303', name: 'Sensors and Instrumentation' },
      { code: 'HS301', name: 'Economics & Business Management' },
    ],
    4: [
      { code: 'CS401', name: 'Operating System' },
      { code: 'EC401', name: 'Control System' },
      { code: 'CS402', name: 'Data Science' },
      { code: 'EC402', name: 'Communication Systems' },
      { code: 'EC403', name: 'Engineering Electromagnetics' },
      { code: 'EC404', name: 'Modern Energy Systems' },
    ],
    5: [
      { code: 'EC501', name: 'Semiconductor Technology' },
      { code: 'CS502', name: 'Computer Networks' },
      { code: 'EC502', name: 'Analog Integrated Circuits' },
      { code: 'EC503', name: 'Embedded Systems' },
      { code: 'HS501', name: 'Innovation & Entrepreneurship' },
    ],
    6: [
      { code: 'EC601', name: 'Digital VLSI Design' },
      { code: 'CS603', name: 'Cloud Computing' },
      { code: 'CS605', name: 'Artificial Intelligence and Machine Learning' },
      { code: 'EC604', name: 'Mini Project' },
    ],
    7: [
      { code: 'EC701', name: 'Digital Signal Processing' },
      { code: 'CS702', name: 'Internet of Things' },
      { code: 'EC702', name: 'Wireless Communication' },
      { code: 'HS701', name: 'Program Management' },
    ],
    8: [
      { code: 'EC801', name: 'B.Tech. Project' },
    ],
  },

  MNC: {
    1: [
      { code: 'CS101', name: 'Fundamentals of Computer & C Programming' },
      { code: 'AS101', name: 'Engineering Physics' },
      { code: 'MS101', name: 'Engineering Mathematics' },
      { code: 'AS102', name: 'Fundamentals of Biological Sciences' },
      { code: 'EC101', name: 'ICT Workshop - I' },
      { code: 'EC102', name: 'Introduction to Electrical Engineering' },
      { code: 'HS101', name: 'Communication Skills and Personality Development' },
    ],
    2: [
      { code: 'CS201', name: 'Data Structures and Algorithms using C' },
      { code: 'EC201', name: 'Digital Systems' },
      { code: 'MS201', name: 'Probability Theory and Stochastic Processes' },
      { code: 'MS202', name: 'Discrete Mathematics' },
      { code: 'CS202', name: 'ICT Workshop - II' },
      { code: 'HS201', name: 'Engineering Arts and Sciences' },
    ],
    3: [
      { code: 'MS301', name: 'Elements of Analysis' },
      { code: 'CS302', name: 'Object-Oriented Programming' },
      { code: 'CS306', name: 'Artificial Intelligence' },
      { code: 'CS304', name: 'Database Management Systems' },
      { code: 'MS303', name: 'Linear Algebra for AI/ML' },
      { code: 'HS301', name: 'Economics & Business Management' },
    ],
    4: [
      { code: 'MS402', name: 'Machine Learning' },
      { code: 'MS401', name: 'Numerical Analysis' },
      { code: 'CS402', name: 'Foundations of Data Science' },
      { code: 'CS403', name: 'Design Analysis and Algorithm' },
      { code: 'CS404', name: 'Formal Language and Automata Theory' },
      { code: 'CS401', name: 'Operating System' },
    ],
    5: [
      { code: 'CS506', name: 'Deep Learning' },
      { code: 'MS503', name: 'Multivariate Calculus & Measure Theory' },
      { code: 'MS505', name: 'Partial Differential Equations & Transforms' },
      { code: 'MS501', name: 'Mathematical Optimization' },
      { code: 'MS504', name: 'Mini Project' },
    ],
    6: [
      { code: 'MS601', name: 'Introduction to Large Language Models in NLP' },
      { code: 'CS602', name: 'Cryptography & Information Security' },
      { code: 'MS602', name: 'Multivariate Statistical Analysis' },
      { code: 'HS601', name: 'Innovation & Entrepreneurship' },
    ],
    7: [
      { code: 'MS701', name: 'Matrix Computations' },
      { code: 'MS702', name: 'Applied Deep Learning' },
      { code: 'CS703', name: 'Parallel and Distributed Systems' },
      { code: 'HS701', name: 'Program Management / Cognitive Science / Data & Society' },
    ],
    8: [
      { code: 'CS801', name: 'B.Tech. Project' },
    ],
  },
};

export const scheme2023: Partial<Record<BranchKey, BranchCurriculum>> = {
  CSE: {
    1: [
      { code: 'CS101', name: 'Fundamentals of Computers & Programming', credits: 4 },
      { code: 'EC102', name: 'Digital Design', credits: 4 },
      { code: 'AS103', name: 'Engineering Physics', credits: 4 },
      { code: 'AS104', name: 'Engineering Mathematics', credits: 3 },
      { code: 'EC105', name: 'ICT Workshop - I', credits: 2 },
      { code: 'EC106', name: 'Engineering Circuit Analysis', credits: 2 },
      { code: 'HM107', name: 'Indian Constitution', credits: 2 },
    ],
    2: [
      { code: 'CS201', name: 'Data Structure and Algorithm', credits: 4 },
      { code: 'EC202', name: 'Electronic Devices and Circuits', credits: 4 },
      { code: 'CS203', name: 'Computer Architecture & Organisation', credits: 3 },
      { code: 'AS204', name: 'Discrete Mathematics', credits: 3 },
      { code: 'CS205', name: 'ICT Workshop - II', credits: 2 },
      { code: 'HM206', name: 'Yoga Practice', credits: 2 },
    ],
    3: [
      { code: 'CS301', name: 'Operating System', credits: 4 },
      { code: 'CS302', name: 'Database Management Systems', credits: 4 },
      { code: 'CS303', name: 'Programming for Problem Solving', credits: 4 },
      { code: 'CS304', name: 'Automata & Formal Languages', credits: 3 },
      { code: 'AS305', name: 'Probability & Statistical Analysis', credits: 3 },
      { code: 'HM306', name: 'Economics & Business Management', credits: 2 },
    ],
    4: [
      { code: 'CS401', name: 'Software Engineering', credits: 4 },
      { code: 'CS402', name: 'Computer Networks', credits: 4 },
      { code: 'CS403', name: 'System Software', credits: 4 },
      { code: 'CS404', name: 'Object Oriented Technology', credits: 4 },
      { code: 'CS405', name: 'Design Analysis and Algorithm', credits: 3 },
      { code: 'EC407', name: 'Analog & Digital Communication', credits: 3 },
    ],
    5: [
      { code: 'CS501', name: 'Data Science', credits: 4 },
      { code: 'CS502', name: 'Computer Graphics', credits: 4 },
      { code: 'CS503', name: 'High Performance Computing', credits: 4 },
      { code: 'CS504', name: 'Cloud Computing & Big Data Infrastructure', credits: 4 },
      { code: 'HM505', name: 'Innovation & Entrepreneurship', credits: 2 },
      { code: 'CS511', name: 'Advanced Database Management', credits: 3, elective: 'E-1' },
      { code: 'CS512', name: 'Probabilistic Graphical Model', credits: 3, elective: 'E-1' },
      { code: 'CS513', name: 'Game Theory', credits: 3, elective: 'E-1' },
      { code: 'CS514', name: 'Fuzzy & Neural Networks', credits: 3, elective: 'E-1' },
      { code: 'CS515', name: 'Compiler Design', credits: 3, elective: 'E-1' },
      { code: 'EC511', name: 'Mathematical Optimization', credits: 3, elective: 'E-1' },
      { code: 'EC512', name: 'Microprocessors', credits: 3, elective: 'E-1' },
    ],
    6: [
      { code: 'CS601', name: 'Machine Learning', credits: 4 },
      { code: 'CS602', name: 'Information Security', credits: 4 },
      { code: 'CS603', name: 'Web Engineering', credits: 4 },
      { code: 'CS604', name: 'Mini Project', credits: 3 },
      { code: 'CS621', name: 'Cloud Computing & Big Data Infrastructure', credits: 3, elective: 'E-2' },
      { code: 'CS622', name: 'Introduction to Game Design', credits: 3, elective: 'E-2' },
      { code: 'CS623', name: 'Human Computer Interface', credits: 3, elective: 'E-2' },
      { code: 'CS624', name: 'Data Mining and Data Warehousing', credits: 3, elective: 'E-2' },
      { code: 'CS625', name: 'Wireless Sensor Networks', credits: 3, elective: 'E-2' },
      { code: 'EC621', name: 'Sensors & Instrumentation', credits: 3, elective: 'E-2' },
      { code: 'EC622', name: 'Embedded Systems', credits: 3, elective: 'E-2' },
      { code: 'CS631', name: 'Augmented & Virtual Reality', credits: 3, elective: 'E-3' },
      { code: 'CS632', name: 'Cognitive Psychology', credits: 3, elective: 'E-3' },
      { code: 'CS633', name: 'Hardware Security', credits: 3, elective: 'E-3' },
      { code: 'CS634', name: 'Advanced Internet Technologies', credits: 3, elective: 'E-3' },
      { code: 'CS635', name: 'Linux Administration and Programming', credits: 3, elective: 'E-3' },
      { code: 'CS636', name: 'Bioinformatics', credits: 3, elective: 'E-3' },
      { code: 'CS637', name: 'Computing Technology', credits: 3, elective: 'E-3' },
      { code: 'EC631', name: 'Information Theory & Coding', credits: 3, elective: 'E-3' },
      { code: 'EC632', name: 'Digital Signal Processors', credits: 3, elective: 'E-3' },
      { code: 'EC633', name: 'Robotics and Humanoids', credits: 3, elective: 'E-3' },
    ],
    7: [
      { code: 'CS701', name: 'Artificial Intelligence', credits: 4 },
      { code: 'CS702', name: 'Natural Language Processing', credits: 4 },
      { code: 'CS741', name: 'Block-Chain and Ledger', credits: 3, elective: 'E-4' },
      { code: 'CS742', name: 'Cyber Security', credits: 3, elective: 'E-4' },
      { code: 'CS743', name: 'Deep Learning', credits: 3, elective: 'E-4' },
      { code: 'CS744', name: 'Quantum Computing', credits: 3, elective: 'E-4' },
      { code: 'EC741', name: 'Wireless Communication', credits: 3, elective: 'E-4' },
      { code: 'EC742', name: 'Satellite Communication', credits: 3, elective: 'E-4' },
      { code: 'CS751', name: 'Information Retrieval', credits: 3, elective: 'E-5' },
      { code: 'CS752', name: 'Grid and Peer-to-Peer Computing', credits: 3, elective: 'E-5' },
      { code: 'CS753', name: 'Computer Ethics & Public Policy', credits: 3, elective: 'E-5' },
      { code: 'CS754', name: 'Ethical Hacking', credits: 3, elective: 'E-5' },
      { code: 'EC751', name: 'Image Processing & Computer Vision', credits: 3, elective: 'E-5' },
      { code: 'CS761', name: 'Distributed Computing Systems', credits: 3, elective: 'E-6' },
      { code: 'CS762', name: 'Mobile Computing', credits: 3, elective: 'E-6' },
      { code: 'CS763', name: 'Social Network Analysis', credits: 3, elective: 'E-6' },
      { code: 'CS764', name: 'Web 2.0', credits: 3, elective: 'E-6' },
      { code: 'EC761', name: 'Internet of Things', credits: 3, elective: 'E-6' },
    ],
    8: [
      { code: 'CS801', name: 'B.Tech. Project', credits: 20 },
    ],
  },
};

const SEM5_2024_COMMON: CurriculumSubject[] = [
  { code: 'CS504', name: 'Cloud Computing & Big Data Infrastructure', credits: 4 },
  { code: 'HM505', name: 'Innovation & Entrepreneurship', credits: 2 },
  { code: 'CS514', name: 'Fuzzy & Neural Networks', credits: 3 },
  { code: 'EC513', name: 'Hardware Description Languages', credits: 3 },
];

const SEM7_2023_COMMON: CurriculumSubject[] = [
  { code: 'CS701', name: 'Artificial Intelligence', credits: 4 },
  { code: 'CS743', name: 'Deep Learning', credits: 3 },
  { code: 'CS742', name: 'Cyber Security', credits: 3 },
  { code: 'EC761', name: 'Internet of Things', credits: 3 },
  { code: 'CS753', name: 'Computer Ethics & Public Policy', credits: 3 },
];

export const legacyCurriculum: Record<number, Partial<Record<BranchKey, BranchCurriculum>>> = {
  2024: {
    CSE: {
      5: [
        { code: 'CS501', name: 'Data Science', credits: 4 },
        { code: 'CS502', name: 'Computer Graphics', credits: 4 },
        { code: 'CS503', name: 'High Performance Computing', credits: 4 },
        ...SEM5_2024_COMMON,
      ],
    },
    ECE: {
      5: [
        { code: 'EC501', name: 'Wireless Communication' },
        { code: 'EC502', name: 'Nanoscale Device Engineering' },
        { code: 'EC503', name: 'Image Processing & Computer Vision' },
        ...SEM5_2024_COMMON,
      ],
    },
  },
  2023: {
    CSE: {
      7: [...SEM7_2023_COMMON.slice(0, 3), { code: 'CS702', name: 'Natural Language Processing', credits: 4 }, ...SEM7_2023_COMMON.slice(3)],
    },
    ECE: {
      7: [...SEM7_2023_COMMON.slice(0, 3), { code: 'EC702', name: 'Electric Vehicle Technology' }, ...SEM7_2023_COMMON.slice(3)],
    },
  },
};

export function batchInSemester(semester: number, today: Date = new Date()): number {
  const odd = today.getMonth() >= 6;
  const step = Math.floor((semester - 1) / 2);
  return odd ? today.getFullYear() - step : today.getFullYear() - 1 - step;
}

const keyOf = (branch: string) => String(branch).toUpperCase() as BranchKey;

export const OLD_SCHEME_LAST_BATCH = 2024;
export type Scheme = '2023' | '2025';
export const SCHEMES: { value: Scheme; label: string }[] = [
  { value: '2025', label: '2025 scheme (2025 batch onwards)' },
  { value: '2023', label: '2023 scheme (2024 batch and earlier)' },
];
export const schemeOf = (admissionYear: number): Scheme => (admissionYear <= OLD_SCHEME_LAST_BATCH ? '2023' : '2025');
export const schemeForSemester = (semester: number, today: Date = new Date()): Scheme => schemeOf(batchInSemester(semester, today));
export const docScheme = (d: { scheme?: unknown }): Scheme => (d.scheme === '2023' ? '2023' : '2025');

export function pickScheme<T extends { branch?: string; semester?: number; scheme?: unknown }>(docs: T[], want?: Scheme): T[] {
  const groups = new Map<string, T[]>();
  for (const d of docs) {
    const k = `${String(d.branch ?? '').toUpperCase()}|${Number(d.semester)}`;
    const g = groups.get(k);
    if (g) g.push(d);
    else groups.set(k, [d]);
  }
  const out: T[] = [];
  for (const g of groups.values()) {
    const sem = Number(g[0].semester);
    const wanted = want ?? schemeForSemester(sem);
    if (wanted === '2025') {
      out.push(...g.filter((d) => docScheme(d) === '2025'));
      continue;
    }
    const old = g.filter((d) => docScheme(d) === '2023');
    if (old.length) out.push(...old);
    else if (!hasOldStatic(String(g[0].branch ?? ''), sem)) out.push(...g.filter((d) => docScheme(d) === '2025'));
  }
  return out;
}

export function hasOldStatic(branch: string, semester: number): boolean {
  const b = keyOf(branch);
  if (scheme2023[b]?.[semester]) return true;
  return Object.entries(legacyCurriculum).some(([y, byBranch]) => Number(y) <= OLD_SCHEME_LAST_BATCH && !!byBranch[b]?.[semester]);
}

export function curriculumFor(branch: string, semester: number, admissionYear: number): CurriculumSubject[] {
  const b = keyOf(branch);
  const legacy = legacyCurriculum[admissionYear]?.[b]?.[semester];
  if (legacy) return legacy;
  if (schemeOf(admissionYear) === '2023' && scheme2023[b]?.[semester]) return scheme2023[b]![semester];
  return newCurriculum[b]?.[semester] ?? [];
}

function current(): Record<BranchKey, BranchCurriculum> {
  const out = {} as Record<BranchKey, BranchCurriculum>;
  for (const b of Object.keys(newCurriculum) as BranchKey[]) {
    out[b] = {};
    for (const sem of Object.keys(newCurriculum[b]).map(Number)) out[b][sem] = curriculumFor(b, sem, batchInSemester(sem));
  }
  return out;
}

export const curriculum: Record<BranchKey, BranchCurriculum> = current();

export function subjectsFor(branch: string, semester: number, admissionYear?: number): CurriculumSubject[] {
  return curriculumFor(branch, semester, admissionYear ?? batchInSemester(semester));
}
