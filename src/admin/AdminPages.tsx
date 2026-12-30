import './admin.css';
import Overview from './Overview';
import Teachers from './Teachers';
import Students from './Students';
import Roles from './Roles';
import Features from './Features';
import Log from './Log';
import DataChecks from './DataChecks';
import type { Tab } from '../nav';

export type AdminView = 'adminOverview' | 'adminTeachers' | 'adminStudents' | 'adminRoles' | 'adminFeatures' | 'adminDataChecks' | 'adminLog';

export default function AdminPages({ view, onOpen }: { view: AdminView; onOpen: (t: Tab) => void }) {
  if (view === 'adminTeachers') return <Teachers />;
  if (view === 'adminStudents') return <Students />;
  if (view === 'adminRoles') return <Roles />;
  if (view === 'adminFeatures') return <Features />;
  if (view === 'adminLog') return <Log />;
  if (view === 'adminDataChecks') return <DataChecks />;
  return <Overview onOpen={onOpen} />;
}
