import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebaseConfig';

const fn = httpsCallable<Record<string, unknown>, unknown>(functions, 'adminOps', { timeout: 300000 });

export async function adminCall<T>(op: string, data: Record<string, unknown> = {}): Promise<T> {
  const res = await fn({ op, ...data });
  return res.data as T;
}

export function errText(e: unknown): string {
  const m = (e as { message?: string })?.message ?? '';
  const code = (e as { code?: string })?.code ?? '';
  // Firebase only says "internal" when the server never answered (no internet, or the server is down).
  if (/^internal\b/i.test(m) || /(unavailable|deadline-exceeded)$/.test(code)) {
    return "The CollegeGo server didn't answer. Check your internet, then try again in a minute.";
  }
  return m.replace(/^(functions\/[a-z-]+|FirebaseError):?\s*/i, '') || 'Something went wrong. Try again.';
}

export const when = (ms: number | null | undefined): string => {
  if (!ms) return 'Never';
  const d = Math.floor((Date.now() - ms) / 86400000);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 30) return `${d} days ago`;
  return new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const stamp = (ms: number | null | undefined): string =>
  ms ? new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
