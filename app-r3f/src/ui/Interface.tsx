/**
 * Editorial UI for Track B (React). Same design language and CSS as Track A
 * (reuses ../../app-web/ui/styles.css). Presentation only — it reads the store
 * and dispatches store actions; no 3D or simulation logic here.
 */
import { useEffect } from 'react';
import { orderedScenarios } from '@world-core';
import { useWorld } from '../store';

export function Interface() {
  const s = useWorld();
  const scenarios = orderedScenarios(s.manifest);
  const story = s.openStoryId ? s.manifest.stories.find((x) => x.id === s.openStoryId) : null;
  const exploring = s.phase === 'exploring' || s.phase === 'interior';

  // Global hotkeys.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === '`') s.toggleDev();
      if (!exploring) return;
      if (k === 't' && !s.openStoryId && !s.paused) s.toggleScenario();
      if (k === 'm' && !s.openStoryId && !s.paused) s.toggleMap();
      if (k === 'escape') s.togglePause();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s, exploring]);

  return (
    <div id="ui-root">
      {s.phase === 'cinematic' && (
        <div className="cinematic fade-in">
          <div className="vignette" />
          <div className="masthead">
            <div className="eyebrow fade-up">Tomorrow District · Block 01</div>
            <h1 className="fade-up">TOMORROW WORLD</h1>
            <p className="lede fade-up">Walk through the futures we might build.</p>
            <button className="enter-btn" onClick={() => { s.enterWorld(); setTimeout(() => s.setPhase('exploring'), 1600); }}>
              Enter the World <span className="arrow">→</span>
            </button>
          </div>
          <div className="credits">A speculative place · Not a prediction</div>
        </div>
      )}

      {exploring && (
        <>
          <div className="topbar">
            <div className="locus">
              <div className="kicker">Now exploring</div>
              <div className="place">
                {s.insideBuildingId
                  ? s.manifest.locations[0].buildings.find((b) => b.id === s.insideBuildingId)?.name
                  : 'Block 01 — Main Street'}
              </div>
            </div>
            <div className="toolbar">
              <button className={`pill ${s.mapOpen ? 'active' : ''}`} onClick={s.toggleMap} title="Map (M)">◴</button>
              <button className={`pill ${s.paused ? 'active' : ''}`} onClick={s.togglePause} title="Pause (Esc)">❙❙</button>
            </div>
          </div>

          <div className="timeline">
            {scenarios.map((sc, i) => (
              <span key={sc.id} style={{ display: 'contents' }}>
                {i > 0 && <div className="sep" />}
                <button className={`year ${sc.id === s.scenarioId ? 'active' : ''}`} onClick={() => s.setScenario(sc.id)}>
                  <span className="y">{sc.year}</span>
                  <span className="lbl">{sc.label.split('·')[1]?.trim()}</span>
                </button>
              </span>
            ))}
          </div>

          {s.focusedInteractionPrompt && !s.paused && !s.openStoryId && (
            <div className="prompt">
              <div className="key">E</div>
              <div className="label">{s.focusedInteractionPrompt}</div>
            </div>
          )}
          <div className="reticle" />
          {s.mapOpen && <MapPanel />}
        </>
      )}

      {story && (
        <>
          <div className="scrim" onClick={s.closeStory} />
          <div className="story" role="dialog" aria-label={story.title}>
            <button className="pill close" onClick={s.closeStory}>✕</button>
            <div className="eyebrow">{story.eyebrow}</div>
            <h2>{story.title}</h2>
            {story.cards.map((c, i) => (
              <div className="card" key={i}><h3>{c.heading}</h3><p>{c.body}</p></div>
            ))}
          </div>
        </>
      )}

      {s.paused && <Settings />}
      {s.devOpen && <DevPanel />}
    </div>
  );
}

function MapPanel() {
  const cam = useWorld((s) => s.diag.cameraPos);
  const sx = Math.max(12, Math.min(250, 12 + ((cam[0] + 12) / 64) * 238));
  const sz = Math.max(20, Math.min(130, 20 + ((cam[2] + 13) / 28) * 110));
  return (
    <div className="map">
      <h4>Tomorrow District · Block 01</h4>
      <svg viewBox="0 0 260 150">
        <rect x="10" y="64" width="240" height="22" fill="#2f3134" />
        <rect x="150" y="20" width="44" height="30" fill="#8a9a6f" />
        <rect x="206" y="92" width="40" height="40" fill="#6f6a60" />
        <circle cx={sx} cy={sz} r="4" fill="#ffcf8f" />
      </svg>
    </div>
  );
}

function Settings() {
  const s = useWorld();
  return (
    <>
      <div className="scrim" />
      <div className="settings" role="dialog" aria-label="Settings">
        <h2>Settings</h2>
        <div className="sub">Audio, motion, graphics and controls.</div>
        <div className="row">
          <div className="name">Graphics quality</div>
          <div className="seg">
            {(['low', 'medium', 'high'] as const).map((q) => (
              <button key={q} className={s.settings.quality === q ? 'on' : ''} onClick={() => s.setSetting('quality', q)}>
                {q[0].toUpperCase() + q.slice(1)}
              </button>
            ))}
          </div>
        </div>
        {(['reducedMotion', 'muted', 'invertY'] as const).map((key) => (
          <div className="row" key={key}>
            <div className="name">{{ reducedMotion: 'Reduce motion', muted: 'Mute audio', invertY: 'Invert look (Y)' }[key]}</div>
            <div className={`toggle ${s.settings[key] ? 'on' : ''}`} onClick={() => s.setSetting(key, !s.settings[key])}><i /></div>
          </div>
        ))}
        <div className="actions">
          <button className="btn" onClick={() => s.setPhase('cinematic')}>Return to Overview</button>
          <button className="btn primary" onClick={s.togglePause}>Resume</button>
        </div>
      </div>
    </>
  );
}

function DevPanel() {
  const s = useWorld();
  const Row = ({ k, v, cls }: { k: string; v: string; cls?: string }) => (
    <div className="d"><span>{k}</span><span className={cls}>{v}</span></div>
  );
  return (
    <div className="devpanel">
      <h4><span>Developer · Diagnostics</span><span>` to close</span></h4>
      <Row k="Phase" v={s.phase} />
      <Row k="District" v={s.manifest.id} />
      <Row k="Scenario" v={s.scenarioId} />
      <Row k="FPS" v={String(s.diag.fps)} cls={s.diag.fps >= 50 ? 'ok' : ''} />
      <Row k="Camera" v={s.diag.cameraPos.join(', ')} />
      <Row k="Focused" v={s.focusedInteractionPrompt ?? '—'} />
      <Row k="Inside" v={s.insideBuildingId ?? '—'} />
      <Row k="Quality" v={s.settings.quality} />
    </div>
  );
}
