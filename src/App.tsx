import { warmCaches } from './cachedCollection';
import BrandLoader from './BrandLoader';
import HelpButton from './HelpButton';
import { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { lazyRetry } from './lazyRetry';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebaseConfig';
import Header from './Header';
import Login from './Login';
import FacultySetup from './FacultySetup';
import SegmentedControl from './SegmentedControl';
import Sidebar, { initialsOf, type Profile, openHelp } from './Sidebar';
import Home from './Home';
import { Icon } from './icons';
import { ALL_NAV_TABS, findTab, toneVars, type Tab } from './nav';
import { useIsLeader } from './useIsLeader';
import { useMyAccess } from './useNonTeaching';
import { useLiveConfig } from './liveConfig';
import { COLLEGE_EMAIL_DOMAIN } from './college';
import { useMedicalWaiting } from './useMedicalWaiting';
import { useActiveSos } from './useActiveSos';

const Upload = lazyRetry(() => import('./Upload'));
const RosterUpload = lazyRetry(() => import('./RosterUpload'));
const RosterBrowser = lazyRetry(() => import('./RosterBrowser'));
const CurriculumUpload = lazyRetry(() => import('./CurriculumUpload'));
const CurriculumBrowser = lazyRetry(() => import('./CurriculumBrowser'));
const TimetableEditor = lazyRetry(() => import('./TimetableEditor'));
const RoomCleanup = lazyRetry(() => import('./RoomCleanup'));
const MyTimetable = lazyRetry(() => import('./MyTimetable'));
const ExamSchedule = lazyRetry(() => import('./ExamSchedule'));
const AddHoliday = lazyRetry(() => import('./AddHoliday'));
const MessSubscribersUpload = lazyRetry(() => import('./MessSubscribersUpload'));
const PlacementStats = lazyRetry(() => import('./PlacementStats'));
const ClassChanges = lazyRetry(() => import('./ClassChanges'));
const EventExcusalSetup = lazyRetry(() => import('./EventExcusalSetup'));
const MessAlwaysAvailable = lazyRetry(() => import('./MessAlwaysAvailable'));
const MessMenuEditor = lazyRetry(() => import('./MessMenuEditor'));
const AppHealth = lazyRetry(() => import('./AppHealth'));
const ReportedPosts = lazyRetry(() => import('./ReportedPosts'));
const AttendanceUpload = lazyRetry(() => import('./AttendanceUpload'));
const AssignGrades = lazyRetry(() => import('./AssignGrades'));
const UploadMarks = lazyRetry(() => import('./UploadMarks'));
const ClassCGPA = lazyRetry(() => import('./ClassCGPA'));
const ExamCell = lazyRetry(() => import('./ExamCell'));
const ExamCellGate = lazyRetry(() => import('./ExamCellGate'));
const Quizzes = lazyRetry(() => import('./Quizzes'));
const MarkAttendance = lazyRetry(() => import('./MarkAttendance'));
const AttendanceExport = lazyRetry(() => import('./AttendanceExport'));
const SheetLinks = lazyRetry(() => import('./SheetLinks'));
const AttendanceRegister = lazyRetry(() => import('./AttendanceRegister'));
const Announcements = lazyRetry(() => import('./Announcements'));
const Notices = lazyRetry(() => import('./Notices'));
const Complaints = lazyRetry(() => import('./Complaints'));
const MedicalLeaves = lazyRetry(() => import('./MedicalLeaves'));
const SosBoard = lazyRetry(() => import('./SosBoard'));
const DirectorDashboard = lazyRetry(() => import('./DirectorDashboard'));
const Meetings = lazyRetry(() => import('./Meetings'));
const AdminPages = lazyRetry(() => import('./admin/AdminPages'));

function TabLoading() {
  return (
    <div style={{ padding: '4rem 0' }}>
      <BrandLoader />
    </div>
  );
}

const ALL_TABS = new Set<Tab>(['home', ...ALL_NAV_TABS]);
const TEACHING_ONLY = new Set<Tab>(['attendance', 'marks', 'grades', 'quizzes', 'roster', 'curriculum', 'timetable', 'roomCleanup']);
const EDITOR_ONLY = new Set<Tab>(['timetable', 'roomCleanup']);
const ADMIN_VIEWS = new Set<Tab>(['adminOverview', 'adminTeachers', 'adminStudents', 'adminRoles', 'adminFeatures', 'adminDataChecks', 'adminLog']);
const tabFromHash = (): Tab => {
  const h = window.location.hash.replace(/^#\/?/, '') as Tab;
  return ALL_TABS.has(h) ? h : 'home';
};

const prefetchPrimary = () => {
  if (auth.currentUser) warmCaches();
  import('./Upload');
  import('./MedicalLeaves');
  import('./MarkAttendance');
  import('./Announcements');
};

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [setup, setSetup] = useState<'verify' | 'create' | null>(null);
  const [activeTab, setActiveTabState] = useState<Tab>(tabFromHash);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rosterMode, setRosterMode] = useState<'upload' | 'browse'>('browse');
  const [curriculumMode, setCurriculumMode] = useState<'upload' | 'browse'>('upload');
  const [attendanceMode, setAttendanceMode] = useState<'mark' | 'register' | 'excel' | 'export' | 'sheets'>('mark');
  const [marksMode, setMarksMode] = useState<'enter' | 'sheets'>('enter');

  const medicalWaiting = useMedicalWaiting(role === 'faculty' || role === 'admin' ? profile?.email ?? null : null);

  const sosAlerts = useActiveSos(role === 'faculty' || role === 'admin');
  const isLeader = useIsLeader(role, profile?.email ?? null);
  const { nonTeaching, canEditTimetables } = useMyAccess(role, profile?.email ?? null);
  const { features, legendReady } = useLiveConfig(role === 'faculty' || role === 'admin');
  const isAdmin = role === 'admin';
  const offTabs = useMemo(() => new Set(Object.entries(features.portal).filter(([, v]) => v === false).map(([k]) => k as Tab)), [features.portal]);
  const hidden = useMemo(() => {
    if (isAdmin) return new Set<Tab>();
    const h = new Set<Tab>(offTabs);
    if (!canEditTimetables) EDITOR_ONLY.forEach((t) => h.add(t));
    return h;
  }, [isAdmin, offTabs, canEditTimetables]);
  const banner = features.banner.on && features.banner.text && features.banner.where !== 'app' ? features.banner : null;
  const sosOpen = sosAlerts?.filter((a) => a.status === 'open').length ?? 0;
  useEffect(() => {
    const base = 'CollegeGo Faculty';
    document.title = sosOpen > 0 ? `(${sosOpen}) SOS · ${base}` : base;
  }, [sosOpen]);

  const openTab = useCallback((tab: Tab) => {
    setMenuOpen(false);
    setActiveTabState(tab);
    if (tabFromHash() !== tab) window.history.pushState(null, '', tab === 'home' ? '#' : `#${tab}`);
    window.scrollTo({ top: 0 });
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    const onPop = () => setActiveTabState(tabFromHash());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const id = setTimeout(prefetchPrimary, 1200);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      const cacheKey = firebaseUser ? `cg-portal-profile:${firebaseUser.uid}` : '';
      let cached: { role: string | null; profile: Profile } | null = null;
      if (firebaseUser) {
        try {
          cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
        } catch {
          cached = null;
        }
        if (cached) {
          setRole(cached.role);
          setProfile(cached.profile);
          setCheckingAuth(false);
        }
      }

      try {
        if (firebaseUser) {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          const data = userDoc.exists()
            ? (userDoc.data() as { role?: string; name?: string; email?: string; isAdmin?: boolean })
            : null;

          const signedEmail = (firebaseUser.email ?? '').toLowerCase();
          if (!userDoc.exists() && !signedEmail.endsWith(COLLEGE_EMAIL_DOMAIN)) {
            try {
              sessionStorage.setItem('cg-portal-notice', `${signedEmail || 'That account'} is not an admin account. Use your institute email, or ask the owner to add you as an admin.`);
            } catch {

            }
            await signOut(auth);
            return;
          }

          if (!userDoc.exists()) {
            const passwordOnly =
              firebaseUser.providerData.length > 0 && firebaseUser.providerData.every((p) => p.providerId === 'password');
            setSetup(passwordOnly && !firebaseUser.emailVerified ? 'verify' : 'create');
          } else {
            setSetup(null);
          }

          const nextRole = data?.isAdmin === true ? 'admin' : data?.role ?? null;
          if (nextRole === 'student') {
            try {
              sessionStorage.setItem('cg-portal-notice', 'This portal is only for faculty and admin accounts. Students can use the CollegeGo app.');
            } catch {

            }
            await signOut(auth);
            return;
          }
          setRole(nextRole);
          if (nextRole === 'admin' && !window.location.hash.replace(/^#\/?/, '')) {
            window.history.replaceState(null, '', '#adminOverview');
            setActiveTabState('adminOverview');
          }

          const email = (data?.email ?? firebaseUser.email ?? '').toLowerCase();
          const nextProfile = { name: data?.name?.trim() || firebaseUser.displayName || email, email };
          setProfile(nextProfile);
          try {
            localStorage.setItem(cacheKey, JSON.stringify({ role: nextRole, profile: nextProfile }));
          } catch {

          }
        } else {
          setSetup(null);
          setRole(null);
          setProfile(null);
          try {
            Object.keys(localStorage)
              .filter((k) => k.startsWith('cg-portal-profile:'))
              .forEach((k) => localStorage.removeItem(k));
          } catch {

          }
        }
      } catch {

        if (!cached) setRole(null);
      } finally {
        setCheckingAuth(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (checkingAuth) {
    return (
      <div className="status-shell">
        <BrandLoader large label="Opening CollegeGo…" />
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  if (setup && role !== 'faculty' && role !== 'admin') {
    return (
      <FacultySetup
        key={`${user.uid}-${setup}`}
        user={user}
        step={setup}
        onReady={(name) => {
          const email = (user.email ?? '').toLowerCase();
          setProfile({ name, email });
          setRole('faculty');
          setSetup(null);
        }}
      />
    );
  }

  if (role !== 'faculty' && role !== 'admin') {
    return (
      <>
        <Header user={user} />
        <div className="status-shell">
          <div className="card" style={{ width: 380, maxWidth: '100%', padding: '2.25rem', textAlign: 'center' }}>
            <span className="group-card-icon" style={{ ...toneVars('peach'), margin: '0 auto 1rem', width: 48, height: 48, borderRadius: 15 }}>
              <Icon name="lock" size={22} />
            </span>
            <h2 style={{ fontSize: '1.25rem', margin: '0 0 0.4rem' }}>Faculty only</h2>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
              This portal is for faculty and admin accounts. Students can use the CollegeGo app.
            </p>
          </div>
        </div>
      </>
    );
  }

  const me = profile ?? { name: user.email ?? 'Faculty', email: user.email ?? '' };
  const leaderTab = activeTab === 'directorOverview' || activeTab === 'meetings';
  const where = leaderTab && !isLeader ? null : findTab(activeTab);
  const teachingBlocked = nonTeaching && TEACHING_ONLY.has(activeTab);
  const pageOff = !isAdmin && hidden.has(activeTab);
  const adminBlocked = !isAdmin && ADMIN_VIEWS.has(activeTab);
  const pageTitle = where ? where.item.label : 'Home';

  return (
    <div className={`shell${menuOpen ? ' sidebar-open' : ''}`}>
      <div className="sidebar-scrim" onClick={closeMenu} aria-hidden="true" />
      <Sidebar
        active={activeTab}
        onSelect={openTab}
        profile={me}
        medicalWaiting={medicalWaiting}
        sosCount={sosAlerts?.length ?? null}
        isLeader={isLeader}
        isAdmin={isAdmin}
        hidden={hidden}
        offTabs={isAdmin ? offTabs : new Set()}
        open={menuOpen}
        onClose={closeMenu}
      />

      <HelpButton role={role} name={me.name} email={me.email} currentPage={pageTitle} />

      <main className="main">

        <div className="topbar">
          <button type="button" className="icon-button" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Icon name="menu" size={22} />
          </button>
          <span className="topbar-title">{pageTitle}</span>
          {medicalWaiting ? (
            <button
              type="button"
              className="icon-button"
              onClick={() => openTab('medicalLeaves')}
              aria-label={`${medicalWaiting} medical leave steps waiting`}
              style={{ position: 'relative' }}
            >
              <Icon name="medical" size={20} />
              <span className="nav-item-badge" style={{ position: 'absolute', top: -2, right: -4, transform: 'scale(0.85)' }}>
                {medicalWaiting}
              </span>
            </button>
          ) : null}
          <button type="button" className="icon-button" onClick={openHelp} aria-label="Help: report a problem">
            <Icon name="help" size={20} />
          </button>
          <span className="avatar" aria-hidden="true">{initialsOf(me.name)}</span>
        </div>

        <div className="main-inner">
          {banner && <div className={`live-banner live-banner-${banner.tone}`} role="status">{banner.text}</div>}
          {sosAlerts && sosAlerts.length > 0 && activeTab !== 'sos' && (
            <button type="button" className="sos-banner" onClick={() => openTab('sos')}>
              <Icon name="alert" size={22} />
              <span>
                <b>
                  {sosAlerts.length === 1
                    ? `SOS: ${sosAlerts[0].studentName}${sosAlerts[0].status === 'acknowledged' ? ' (someone is on the way)' : ''}`
                    : `${sosAlerts.length} active SOS alerts`}
                </b>
                <small>Location, phone and actions on the SOS board</small>
              </span>
              <span className="sos-banner-go">Open →</span>
            </button>
          )}

          {where && (
            <div className="crumb">
              <span className="crumb-tone" style={toneVars(where.group.tone)}>{where.group.label}</span>
              <Icon name="chevron" size={14} />
              <span>{where.item.label}</span>
            </div>
          )}
          {where?.item.sub && (
            <div className="subtab-bar subtab-section">
              <SegmentedControl<Tab>
                size="sm"
                options={where.item.sub.filter((s) => !hidden.has(s.tab)).map((s) => ({ value: s.tab, label: s.label }))}
                value={activeTab}
                onChange={openTab}
              />
              {where.sub && <p className="subtab-hint">{where.sub.hint}</p>}
            </div>
          )}

          {!legendReady ? (
            <TabLoading />
          ) : adminBlocked || pageOff ? (
            <div className="card" style={{ maxWidth: 560, margin: '3rem auto', padding: '1.8rem' }}>
              <h2 style={{ fontSize: '1.2rem', margin: '0 0 0.5rem' }}>
                {adminBlocked ? 'Admins only' : EDITOR_ONLY.has(activeTab) && !offTabs.has(activeTab) ? 'Timetable editors only' : 'Turned off for now'}
              </h2>
              <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
                {adminBlocked
                  ? 'This page is only for admins.'
                  : EDITOR_ONLY.has(activeTab) && !offTabs.has(activeTab)
                    ? 'Class timetables are edited by the timetable team. Ask the admin if you need to make a change.'
                    : 'The admin has turned this page off for now. It will come back here when it is switched on.'}
              </p>
            </div>
          ) : teachingBlocked ? (
            <div className="card" style={{ maxWidth: 560, margin: '3rem auto', padding: '1.8rem' }}>
              <h2 style={{ fontSize: '1.2rem', margin: '0 0 0.5rem' }}>Teaching staff only</h2>
              <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
                This page is for faculty who teach classes. Your account is set up as non-teaching staff. If you do teach, ask the admin to change it.
              </p>
            </div>
          ) : (
          <Suspense fallback={<TabLoading />}>
            {(activeTab === 'home' || (leaderTab && !isLeader)) && <Home name={me.name} medicalWaiting={medicalWaiting} onOpen={openTab} isLeader={isLeader} isAdmin={isAdmin} hidden={hidden} />}

            {activeTab === 'directorOverview' && isLeader && (
              <div className="panel-enter" key="directorOverview">
                <DirectorDashboard onOpen={openTab} />
              </div>
            )}

            {activeTab === 'meetings' && isLeader && (
              <div className="panel-enter" key="meetings">
                <Meetings myName={me.name} />
              </div>
            )}

            {ADMIN_VIEWS.has(activeTab) && isAdmin && (
              <div className="panel-enter" key={activeTab}>
                <AdminPages view={activeTab as 'adminOverview'} onOpen={openTab} />
              </div>
            )}

            {activeTab === 'resources' && (
              <div className="panel-enter" key="resources">
                <Upload />
              </div>
            )}

            {activeTab === 'notices' && (
              <div className="panel-enter" key="notices">
                <Notices />
              </div>
            )}

            {activeTab === 'announcements' && (
              <div className="panel-enter" key="announcements">
                <Announcements />
              </div>
            )}

            {activeTab === 'complaints' && (
              <div className="panel-enter" key="complaints">
                <Complaints email={me.email} isAdmin={role === 'admin'} isLeader={isLeader} />
              </div>
            )}

            {activeTab === 'sos' && (
              <div className="panel-enter" key="sos">
                <SosBoard alerts={sosAlerts} me={{ name: me.name, email: me.email }} viewOnly={isLeader && role !== 'admin'} />
              </div>
            )}

            {activeTab === 'medicalLeaves' && (
              <div className="panel-enter" key="medicalLeaves">
                <MedicalLeaves />
              </div>
            )}

            {activeTab === 'roster' && (
              <div className="panel-enter" key="roster">
                <div className="subtab-bar" style={{ paddingTop: '0.75rem' }}>
                  <SegmentedControl<'upload' | 'browse'>
                    size="sm"
                    options={[
                      { value: 'browse', label: 'Browse & profiles' },
                      { value: 'upload', label: 'Bulk upload' },
                    ]}
                    value={rosterMode}
                    onChange={setRosterMode}
                  />
                </div>
                <div className="panel-enter" key={rosterMode}>
                  {rosterMode === 'upload' ? <RosterUpload /> : <RosterBrowser email={me.email} role={role} />}
                </div>
              </div>
            )}

            {activeTab === 'curriculum' && (
              <div className="panel-enter" key="curriculum">
                <div className="subtab-bar" style={{ paddingTop: '0.75rem' }}>
                  <SegmentedControl<'upload' | 'browse'>
                    size="sm"
                    options={[
                      { value: 'upload', label: 'Bulk upload' },
                      { value: 'browse', label: 'Browse & edit' },
                    ]}
                    value={curriculumMode}
                    onChange={setCurriculumMode}
                  />
                </div>
                <div className="panel-enter" key={curriculumMode}>
                  {curriculumMode === 'upload' ? <CurriculumUpload /> : <CurriculumBrowser />}
                </div>
              </div>
            )}

            {activeTab === 'timetable' && (
              <div className="panel-enter" key="timetable">
                <TimetableEditor />
              </div>
            )}

            {activeTab === 'myTimetable' && (
              <div className="panel-enter" key="myTimetable">
                <MyTimetable role={role} name={me.name} />
              </div>
            )}

            {activeTab === 'roomCleanup' && (
              <div className="panel-enter" key="roomCleanup">
                <RoomCleanup />
              </div>
            )}

            {activeTab === 'exams' && (
              <div className="panel-enter" key="exams">
                <ExamCellGate email={me.email} role={role} what="exam schedules">
                  <ExamSchedule />
                </ExamCellGate>
              </div>
            )}

            {activeTab === 'classChanges' && (
              <div className="panel-enter" key="classChanges">
                <ClassChanges />
              </div>
            )}

            {activeTab === 'holidays' && (
              <div className="panel-enter" key="holidays">
                <ExamCellGate email={me.email} role={role} what="holidays">
                  <AddHoliday />
                </ExamCellGate>
              </div>
            )}

            {activeTab === 'appHealth' && (
              <div className="panel-enter" key="appHealth">
                {role === 'admin' ? (
                  <AppHealth />
                ) : (
                  <div className="card" style={{ maxWidth: 640, padding: '2rem', margin: '2rem auto' }}>
                    <h1 style={{ fontSize: '1.3rem' }}>App health</h1>
                    <p style={{ color: 'var(--ink-soft)' }}>Only admins can see usage and crash reports.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'reportedPosts' && (
              <div className="panel-enter" key="reportedPosts">
                {role === 'admin' ? (
                  <ReportedPosts />
                ) : (
                  <div className="card" style={{ maxWidth: 640, padding: '2rem', margin: '2rem auto' }}>
                    <h1 style={{ fontSize: '1.3rem' }}>Reported posts</h1>
                    <p style={{ color: 'var(--ink-soft)' }}>Only admins can review reported posts.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'excusalSetup' && (
              <div className="panel-enter" key="excusalSetup">
                {role === 'admin' ? (
                  <EventExcusalSetup />
                ) : (
                  <div className="card" style={{ maxWidth: 640, padding: '2rem', margin: '2rem auto' }}>
                    <h1 style={{ fontSize: '1.3rem' }}>Event excusal signers</h1>
                    <p style={{ color: 'var(--ink-soft)' }}>Only admins can change these.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'placementStats' && (
              <div className="panel-enter" key="placementStats">
                {role === 'admin' ? (
                  <PlacementStats />
                ) : (
                  <div className="card" style={{ maxWidth: 640, padding: '2rem', margin: '2rem auto' }}>
                    <h1 style={{ fontSize: '1.3rem' }}>Placement numbers</h1>
                    <p style={{ color: 'var(--ink-soft)' }}>Only admins can change these.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'messSubscribers' && (
              <div className="panel-enter" key="messSubscribers">
                <MessMenuEditor canEdit={role === 'admin'} />
                <MessAlwaysAvailable />
                <MessSubscribersUpload />
              </div>
            )}

            {activeTab === 'attendance' && (
              <div className="panel-enter" key="attendance">
                <div className="subtab-bar" style={{ paddingTop: '0.75rem' }}>
                  <SegmentedControl<'mark' | 'register' | 'excel' | 'export' | 'sheets'>
                    size="sm"
                    options={[
                      { value: 'mark', label: 'Mark' },
                      { value: 'register', label: 'Register' },
                      { value: 'excel', label: 'Upload' },
                      { value: 'export', label: 'Download' },
                      { value: 'sheets', label: 'Sheet or file' },
                    ]}
                    value={attendanceMode}
                    onChange={setAttendanceMode}
                  />
                </div>
                <div className="panel-enter" key={attendanceMode}>
                  {attendanceMode === 'mark' ? (
                    <MarkAttendance />
                  ) : attendanceMode === 'register' ? (
                    <AttendanceRegister />
                  ) : attendanceMode === 'excel' ? (
                    <AttendanceUpload />

                  ) : attendanceMode === 'sheets' ? (
                    <SheetLinks defaultType="attendance" />
                  ) : (
                    <AttendanceExport />
                  )}
                </div>
              </div>
            )}

            {activeTab === 'marks' && (
              <div className="panel-enter" key="marks">
                <div className="subtab-bar" style={{ paddingTop: '0.75rem' }}>
                  <SegmentedControl<'enter' | 'sheets'>
                    size="sm"
                    options={[
                      { value: 'enter', label: 'Enter marks' },
                      { value: 'sheets', label: 'Sheet or file' },
                    ]}
                    value={marksMode}
                    onChange={setMarksMode}
                  />
                </div>
                <div className="panel-enter" key={marksMode}>
                  {marksMode === 'sheets' ? <SheetLinks defaultType="marks" /> : <UploadMarks />}
                </div>
              </div>
            )}

            {activeTab === 'grades' && (
              <div className="panel-enter" key="grades">
                <AssignGrades />
              </div>
            )}

            {activeTab === 'cgpa' && (
              <div className="panel-enter" key="cgpa">
                <ClassCGPA />
              </div>
            )}

            {activeTab === 'examStatus' && (
              <div className="panel-enter" key="examStatus">
                <ExamCell email={me.email} role={role} view="status" />
              </div>
            )}

            {activeTab === 'examResults' && (
              <div className="panel-enter" key="examResults">
                <ExamCell email={me.email} role={role} view="results" />
              </div>
            )}

            {activeTab === 'quizzes' && (
              <div className="panel-enter" key="quizzes">
                <Quizzes canManageAll={role === 'admin'} />
              </div>
            )}

            {activeTab === 'examNotices' && (
              <div className="panel-enter" key="examNotices">
                <ExamCell email={me.email} role={role} view="notices" />
              </div>
            )}
          </Suspense>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
