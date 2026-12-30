import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebaseConfig';

export type MyAccess = { nonTeaching: boolean; canEditTimetables: boolean };

export function useMyAccess(role: string | null, email: string | null): MyAccess {
  const [access, setAccess] = useState<MyAccess>({ nonTeaching: false, canEditTimetables: false });
  useEffect(() => {
    if (role !== 'faculty' || !email) {
      setAccess({ nonTeaching: false, canEditTimetables: role === 'admin' });
      return;
    }
    return onSnapshot(
      doc(db, 'allowlist', email.toLowerCase()),
      (s) => setAccess({ nonTeaching: s.data()?.nonTeaching === true, canEditTimetables: s.data()?.canEditTimetables === true && s.data()?.nonTeaching !== true }),
      () => setAccess({ nonTeaching: false, canEditTimetables: false }),
    );
  }, [role, email]);
  return access;
}
