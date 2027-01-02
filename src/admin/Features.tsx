import { useEffect, useMemo, useState } from 'react';
import { adminCall, errText, stamp } from './api';
import { APP_FEATURE_GROUPS, PORTAL_FEATURE_GROUPS, type FeatureDef } from './catalog';
import { Loading, Msg, PageHead, Switch } from './ui';
import type { Banner } from '../liveConfig';

type State = { app: Record<string, boolean>; portal: Record<string, boolean>; banner: Banner; updatedAt?: number | null; updatedBy?: string };

const TONES: { v: Banner['tone']; l: string }[] = [
  { v: 'info', l: 'Information (blue)' },
  { v: 'warning', l: 'Heads up (yellow)' },
  { v: 'danger', l: 'Urgent (red)' },
];
const WHERE: { v: Banner['where']; l: string }[] = [
  { v: 'both', l: 'App and faculty portal' },
  { v: 'app', l: 'App only' },
  { v: 'portal', l: 'Faculty portal only' },
];

function Group({ title, items, values, onFlip }: { title: string; items: FeatureDef[]; values: Record<string, boolean>; onFlip: (k: string, on: boolean, f: FeatureDef) => void }) {
  return (
    <div className="adm-fgroup">
      <h3>{title}</h3>
      {items.map((f) => {
        const on = values[f.key] !== false;
        return (
          <div key={f.key} className={`adm-frow${on ? '' : ' off'}`}>
            <div>
              <b>{f.label}</b>
              <small>{f.hint}</small>
            </div>
            <Switch on={on} label={f.label} onChange={(v) => onFlip(f.key, v, f)} />
          </div>
        );
      })}
    </div>
  );
}

export default function Features() {
  const [saved, setSaved] = useState<State | null>(null);
  const [draft, setDraft] = useState<State | null>(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    adminCall<State>('featuresGet').then(
      (s) => {
        setSaved(s);
        setDraft(s);
      },
      (e) => setErr(errText(e)),
    );
  useEffect(() => {
    load();
  }, []);

  const dirty = useMemo(() => JSON.stringify(saved && { a: saved.app, p: saved.portal, b: saved.banner }) !== JSON.stringify(draft && { a: draft.app, p: draft.portal, b: draft.banner }), [saved, draft]);

  const flip = (scope: 'app' | 'portal') => (k: string, on: boolean, f: FeatureDef) => {
    if (!on && f.warn && !window.confirm(f.warn)) return;
    setOk('');
    setDraft((d) => {
      if (!d) return d;
      const next = { ...d[scope] };
      if (on) delete next[k];
      else next[k] = false;
      return { ...d, [scope]: next };
    });
  };

  const setBanner = (p: Partial<Banner>) => setDraft((d) => (d ? { ...d, banner: { ...d.banner, ...p } } : d));

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    setErr('');
    try {
      await adminCall('featuresSet', { app: draft.app, portal: draft.portal, banner: draft.banner });
      setOk('Saved. Everyone sees the change within a few seconds.');
      await load();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const offCount = (r: Record<string, boolean>) => Object.values(r).filter((v) => v === false).length;

  return (
    <div className="adm-page">
      <PageHead
        title="Features"
        sub="Turn any part of the app or the faculty portal off for everyone, instantly. Admins still see portal pages that are off."
        right={
          <div className="adm-save">
            {dirty && <span className="adm-unsaved">Unsaved changes</span>}
            <button type="button" className="button-secondary" disabled={!dirty || busy} onClick={() => setDraft(saved)}>Undo</button>
            <button type="button" disabled={!dirty || busy} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button>
          </div>
        }
      />
      <Msg
        err={err}
        ok={ok}
        onRetry={draft ? undefined : () => {
          setErr('');
          load();
        }}
      />
      {!draft ? (
        !err && <Loading />
      ) : (
        <>
          <section className="card adm-card">
            <div className="adm-card-head">
              <div>
                <h2>Banner</h2>
                <p className="adm-muted">A message at the top of the app home screen and the portal. Good for outages, deadlines and holidays.</p>
              </div>
              <Switch on={draft.banner.on} label="Show banner" onChange={(v) => setBanner({ on: v })} />
            </div>
            <div className="adm-form-grid">
              <div style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="b-text">Message</label>
                <textarea id="b-text" rows={2} maxLength={240} value={draft.banner.text} onChange={(e) => setBanner({ text: e.target.value })} placeholder="e.g. Mid sem marks will be up by Friday evening." />
              </div>
              <div>
                <label htmlFor="b-tone">Colour</label>
                <select id="b-tone" value={draft.banner.tone} onChange={(e) => setBanner({ tone: e.target.value as Banner['tone'] })}>
                  {TONES.map((t) => (
                    <option key={t.v} value={t.v}>{t.l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="b-where">Show in</label>
                <select id="b-where" value={draft.banner.where} onChange={(e) => setBanner({ where: e.target.value as Banner['where'] })}>
                  {WHERE.map((t) => (
                    <option key={t.v} value={t.v}>{t.l}</option>
                  ))}
                </select>
              </div>
            </div>
            {draft.banner.text.trim() && (
              <div className={`live-banner live-banner-${draft.banner.tone}`} style={{ marginTop: '1rem' }}>
                {draft.banner.text}
              </div>
            )}
          </section>

          <div className="adm-grid2">
            <section className="card adm-card">
              <div className="adm-card-head">
                <h2>App <span className="adm-count">{offCount(draft.app)} off</span></h2>
              </div>
              <p className="adm-muted">Off means the feature disappears from menus and shows "turned off for now" if someone opens it from a link.</p>
              {APP_FEATURE_GROUPS.map((g) => (
                <Group key={g.title} title={g.title} items={g.items} values={draft.app} onFlip={flip('app')} />
              ))}
            </section>
            <section className="card adm-card">
              <div className="adm-card-head">
                <h2>Faculty portal <span className="adm-count">{offCount(draft.portal)} off</span></h2>
              </div>
              <p className="adm-muted">Off hides the page from teachers. Admins still see it, marked Off.</p>
              {PORTAL_FEATURE_GROUPS.map((g) => (
                <Group key={g.title} title={g.title} items={g.items} values={draft.portal} onFlip={flip('portal')} />
              ))}
            </section>
          </div>
          {saved?.updatedAt ? <p className="adm-muted">Last changed {stamp(saved.updatedAt)} by {saved.updatedBy}.</p> : null}
        </>
      )}
    </div>
  );
}
