import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebaseConfig';
import { applyLegend } from './facultyLegend';

export type Banner = { on: boolean; text: string; tone: 'info' | 'warning' | 'danger'; where: 'both' | 'app' | 'portal' };
export type Features = { app: Record<string, boolean>; portal: Record<string, boolean>; banner: Banner };

const EMPTY: Features = { app: {}, portal: {}, banner: { on: false, text: '', tone: 'info', where: 'both' } };

export function useLiveConfig(enabled: boolean): { features: Features; legendReady: boolean; legendTick: number } {
  const [features, setFeatures] = useState<Features>(EMPTY);
  const [legendTick, setLegendTick] = useState(0);
  const [legendReady, setLegendReady] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const stopF = onSnapshot(
      doc(db, 'config', 'features'),
      (s) => {
        const x = s.data() ?? {};
        setFeatures({ app: x.app ?? {}, portal: x.portal ?? {}, banner: { ...EMPTY.banner, ...(x.banner ?? {}) } });
      },
      () => setFeatures(EMPTY),
    );
    const timer = setTimeout(() => setLegendReady(true), 2500);
    const stopL = onSnapshot(
      doc(db, 'config', 'facultyLegend'),
      (s) => {
        applyLegend(s.exists() ? (s.get('map') as Record<string, unknown>) : null);
        setLegendTick((n) => n + 1);
        setLegendReady(true);
      },
      () => setLegendReady(true),
    );
    return () => {
      stopF();
      stopL();
      clearTimeout(timer);
    };
  }, [enabled]);

  return { features, legendReady, legendTick };
}
