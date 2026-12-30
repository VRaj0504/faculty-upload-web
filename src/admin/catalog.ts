export type FeatureDef = { key: string; label: string; hint: string; warn?: string };

export const APP_FEATURE_GROUPS: { title: string; items: FeatureDef[] }[] = [
  {
    title: 'Academics',
    items: [
      { key: 'attendance', label: 'Attendance', hint: 'Students see their %, teachers mark from the phone' },
      { key: 'marks', label: 'Marks, transcript and exam status', hint: 'Quiz, mid sem and end sem marks, grades, backlogs' },
      { key: 'exams', label: 'Exams and quizzes', hint: 'Date sheets and quiz schedules' },
      { key: 'resources', label: 'Resources', hint: 'Notes, papers and downloads' },
      { key: 'curriculum', label: 'Curriculum', hint: 'Subjects and credits' },
      { key: 'calendar', label: 'Academic calendar', hint: 'Holidays and semester dates' },
      { key: 'rooms', label: 'Empty classrooms', hint: 'Find a free room' },
    ],
  },
  {
    title: 'Campus',
    items: [
      { key: 'notices', label: 'Notices', hint: 'Notice board and posting notices' },
      { key: 'announcements', label: 'Announcements', hint: 'Class announcements from teachers' },
      { key: 'clubs', label: 'Clubs and events', hint: 'Clubs tab, events, poster scan' },
      { key: 'placements', label: 'Placements', hint: 'Placement numbers page' },
      { key: 'directory', label: 'Faculty directory', hint: 'Teacher cabins, phone and email' },
      { key: 'meetings', label: 'Meetings', hint: "Director's office meetings" },
      { key: 'mess', label: 'Mess', hint: 'Mess menu and thali pass' },
      { key: 'idcard', label: 'Digital ID', hint: 'ID card in the app' },
    ],
  },
  {
    title: 'Requests and wellbeing',
    items: [
      { key: 'leave', label: 'Leave', hint: 'Apply for leave and leave approvals' },
      { key: 'excusal', label: 'Event excusal', hint: 'Duty leave for events' },
      { key: 'complaints', label: 'Complaints and doubts', hint: 'Students raise, staff answer' },
      { key: 'counselling', label: 'Counselling', hint: 'Wellness requests' },
      { key: 'sos', label: 'Emergency SOS', hint: 'SOS button and alerts', warn: 'Students will not be able to send an emergency alert from the app. Turn it off only if you are sure.' },
    ],
  },
  {
    title: 'Extras',
    items: [
      { key: 'prep', label: 'CollegeGo Prep', hint: 'The Prep screen in the app' },
      { key: 'planners', label: 'Leave planner', hint: 'Plan how many classes you can miss' },
    ],
  },
];

export const PORTAL_FEATURE_GROUPS: { title: string; items: FeatureDef[] }[] = [
  {
    title: 'Teaching',
    items: [
      { key: 'resources', label: 'Resources', hint: 'Upload notes and papers' },
      { key: 'notices', label: 'Notices', hint: 'Post to the app notice board' },
      { key: 'announcements', label: 'Announcements', hint: 'Notify a class' },
      { key: 'myTimetable', label: 'My timetable', hint: "A teacher's own week" },
    ],
  },
  {
    title: 'Students',
    items: [
      { key: 'roster', label: 'Students', hint: 'Roster and profiles' },
      { key: 'attendance', label: 'Attendance', hint: 'Mark, register, upload, download' },
    ],
  },
  {
    title: 'Exam cell',
    items: [
      { key: 'exams', label: 'Date sheets', hint: 'Mid sem and end sem timetables' },
      { key: 'quizzes', label: 'Quizzes', hint: 'Quiz dates and rooms' },
      { key: 'examNotices', label: 'Exam notices', hint: 'Supplementary and room changes' },
      { key: 'marks', label: 'Marks', hint: 'Upload marks' },
      { key: 'grades', label: 'Grades', hint: 'Letter grades' },
      { key: 'examResults', label: 'Result sheet', hint: 'Official result sheets' },
      { key: 'examStatus', label: 'Backlogs and status', hint: 'Backlogs and year back' },
      { key: 'cgpa', label: 'Class CGPA', hint: 'SGPA and CGPA for a class' },
    ],
  },
  {
    title: 'Requests',
    items: [
      { key: 'sos', label: 'SOS alerts', hint: 'Live emergencies board', warn: 'Teachers will not see live SOS alerts in the portal. Turn it off only if you are sure.' },
      { key: 'medicalLeaves', label: 'Medical leaves', hint: 'Leave approvals' },
      { key: 'complaints', label: 'Complaints and doubts', hint: 'From students' },
    ],
  },
  {
    title: 'Schedules and staff',
    items: [
      { key: 'timetable', label: 'Class timetables', hint: 'Import and edit' },
      { key: 'holidays', label: 'Holidays', hint: 'Add a day off' },
      { key: 'roomCleanup', label: 'Room names', hint: 'Fix duplicate room names' },
      { key: 'classChanges', label: 'Class changes', hint: 'Cancelled or moved classes' },
      { key: 'curriculum', label: 'Curriculum', hint: 'Subjects per semester' },
      { key: 'messSubscribers', label: 'Mess', hint: 'Menu, prices and subscribers' },
    ],
  },
];

export const ROLE_DEFS: { key: string; label: string; hint: string; institute: boolean; ownerOnly?: boolean }[] = [
  { key: 'admin', label: 'Admins', hint: 'Full control of this Admin section. Only the owner can change this list.', institute: false, ownerOnly: true },
  { key: 'timetableEditor', label: 'Can edit class timetables', hint: 'Only these teachers (and admins) can import or edit class timetables.', institute: true },
  { key: 'examCell', label: 'Exam cell', hint: 'Date sheets, holidays, result sheets.', institute: true },
  { key: 'leadership', label: "Director's office", hint: 'Overview dashboard and calling meetings.', institute: true },
  { key: 'complaints', label: 'Complaint committee', hint: 'Sees and handles every student complaint.', institute: true },
  { key: 'sosResponders', label: 'SOS responders', hint: 'Get a push alert when a student presses SOS.', institute: true },
  { key: 'organiser', label: 'Contest organisers', hint: 'Can run contests on CollegeGo Prep.', institute: false },
  { key: 'prepReviewer', label: 'Prep question reviewers', hint: 'Approve interview questions on CollegeGo Prep.', institute: false },
];

export const OP_LABEL: Record<string, string> = {
  'teacher.add': 'Added teacher',
  'teacher.edit': 'Edited teacher',
  'teacher.remove': 'Removed teacher',
  'initials.add': 'Added initials',
  'initials.edit': 'Edited initials',
  'initials.remove': 'Removed initials',
  'student.edit': 'Changed student class',
  'student.free': 'Freed roll number',
  'plus.grant': 'Gave Plus',
  'plus.revoke': 'Removed Plus',
  'role.add': 'Gave role',
  'role.remove': 'Removed role',
  'features.set': 'Changed features',
  'owner.set': 'Set owner',
  'data.fix': 'Fixed subject codes',
};
