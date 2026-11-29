/**
 * Editorial UI layer (Track A). Presentation only: it subscribes to the store
 * and calls the app's public API. It contains no simulation or content logic.
 *
 * Panels: cinematic entry, contextual nav, timeline, interaction prompt,
 * story panel, map, settings/pause, developer panel, touch controls.
 */
import type { TomorrowApp } from '../engine/app.js';
import type { WorldState } from '../engine/world-store.js';
import { el, clear } from './dom.js';

export class UI {
  private root: HTMLElement;
  private unsub: () => void;
  private prev: WorldState;

  // persistent nodes
  private cinematic!: HTMLElement;
  private hud!: HTMLElement;
  private prompt!: HTMLElement;
  private timeline!: HTMLElement;
  private storyLayer!: HTMLElement;
  private mapNode!: HTMLElement;
  private settingsNode!: HTMLElement;
  private devNode!: HTMLElement;
  private locusPlace!: HTMLElement;
  private touchLayer!: HTMLElement;

  constructor(private readonly app: TomorrowApp, mount: HTMLElement) {
    this.root = el('div', { id: 'ui-root' });
    mount.append(this.root);
    this.prev = app.store.getState();
    this.build();
    this.unsub = app.store.subscribe((s) => this.onState(s));
    this.render(this.prev);
  }

  dispose(): void { this.unsub(); this.root.remove(); }

  private build(): void {
    this.buildCinematic();
    this.buildHud();
    this.buildStoryLayer();
    this.buildSettings();
    this.buildDev();
    if (this.app.touch.isTouch) this.buildTouch();
  }

  // ---- Cinematic entry ----
  private buildCinematic(): void {
    const btn = el('button', { class: 'enter-btn', id: 'enter-btn' }, [
      'Enter the World', el('span', { class: 'arrow', text: '→' }),
    ]);
    btn.addEventListener('click', () => this.app.enterWorld());
    this.cinematic = el('div', { class: 'cinematic fade-in' }, [
      el('div', { class: 'vignette' }),
      el('div', { class: 'masthead' }, [
        el('div', { class: 'eyebrow fade-up', text: 'Tomorrow District · Block 01' }),
        el('h1', { class: 'fade-up', text: 'TOMORROW WORLD' }),
        el('p', { class: 'lede fade-up', text: 'Walk through the futures we might build.' }),
        btn,
      ]),
      el('div', { class: 'credits', text: 'A speculative place · Not a prediction' }),
    ]);
    this.root.append(this.cinematic);
  }

  // ---- HUD (nav + timeline + prompt + reticle) ----
  private buildHud(): void {
    this.locusPlace = el('div', { class: 'place', text: 'Block 01' });
    const topbar = el('div', { class: 'topbar' }, [
      el('div', { class: 'locus' }, [
        el('div', { class: 'kicker', text: 'Now exploring' }),
        this.locusPlace,
      ]),
      el('div', { class: 'toolbar' }, [
        this.toolBtn('map', '◴', () => this.app.toggleMap(), 'Map (M)'),
        this.toolBtn('pause', '❙❙', () => this.app.togglePause(), 'Pause (Esc)'),
      ]),
    ]);

    this.timeline = el('div', { class: 'timeline' });
    this.prompt = el('div', { class: 'prompt hidden' });
    this.mapNode = el('div', { class: 'map hidden' });
    const reticle = el('div', { class: 'reticle' });

    this.hud = el('div', { class: 'hud hidden' }, [topbar, this.timeline, this.prompt, this.mapNode, reticle]);
    this.root.append(this.hud);
    this.buildTimeline();
    this.buildMap();
  }

  private toolBtn(id: string, glyph: string, on: () => void, title: string): HTMLElement {
    const b = el('button', { class: 'pill', id: `btn-${id}`, title }, [glyph]);
    b.addEventListener('click', on);
    return b;
  }

  private buildTimeline(): void {
    clear(this.timeline);
    const scenarios = this.app.scenarios();
    scenarios.forEach((sc, i) => {
      if (i > 0) this.timeline.append(el('div', { class: 'sep' }));
      const b = el('button', { class: 'year', 'data-id': sc.id }, [
        el('span', { class: 'y', text: String(sc.year) }),
        el('span', { class: 'lbl', text: sc.label.split('·')[1]?.trim() ?? '' }),
      ]);
      b.addEventListener('click', () => this.app.setScenario(sc.id));
      this.timeline.append(b);
    });
  }

  private buildMap(): void {
    // A compact top-down schematic of Block 01 (hand-authored SVG).
    this.mapNode.append(
      el('h4', { text: 'Tomorrow District · Block 01' }),
      el('div', {
        html: `<svg viewBox="0 0 260 150" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="64" width="240" height="22" fill="#2f3134"/>
          <rect x="10" y="58" width="240" height="6" fill="#55504a"/>
          <rect x="10" y="86" width="240" height="6" fill="#55504a"/>
          <rect x="22" y="18" width="46" height="34" fill="#6f6a60"/>
          <rect x="96" y="96" width="60" height="30" fill="#6f6a60"/>
          <rect x="150" y="20" width="44" height="30" fill="#8a9a6f"/><text x="150" y="16" fill="#ffcf8f" font-size="8" font-family="sans-serif">Café</text>
          <rect x="206" y="92" width="40" height="40" fill="#6f6a60"/><text x="206" y="146" fill="#aaa" font-size="8" font-family="sans-serif">Plaza</text>
          <circle id="map-you" cx="24" cy="75" r="4" fill="#ffcf8f"/>
        </svg>`,
      }),
    );
  }

  // ---- Story panel ----
  private buildStoryLayer(): void {
    this.storyLayer = el('div', { class: 'hidden' });
    this.root.append(this.storyLayer);
  }

  private renderStory(storyId: string | null): void {
    clear(this.storyLayer);
    if (!storyId) { this.storyLayer.classList.add('hidden'); return; }
    const story = this.app.story(storyId);
    if (!story) { this.storyLayer.classList.add('hidden'); return; }
    this.storyLayer.classList.remove('hidden');
    const scrim = el('div', { class: 'scrim' });
    scrim.addEventListener('click', () => this.app.closeStory());
    const close = el('button', { class: 'pill close', title: 'Close' }, ['✕']);
    close.addEventListener('click', () => this.app.closeStory());
    const panel = el('div', { class: 'story', role: 'dialog', 'aria-label': story.title }, [
      close,
      el('div', { class: 'eyebrow', text: story.eyebrow ?? '' }),
      el('h2', { text: story.title }),
      ...story.cards.map((c) =>
        el('div', { class: 'card' }, [el('h3', { text: c.heading }), el('p', { text: c.body })]),
      ),
    ]);
    this.storyLayer.append(scrim, panel);
  }

  // ---- Settings / pause ----
  private buildSettings(): void {
    this.settingsNode = el('div', { class: 'hidden' });
    this.root.append(this.settingsNode);
  }

  private renderSettings(s: WorldState): void {
    clear(this.settingsNode);
    if (!s.paused) { this.settingsNode.classList.add('hidden'); return; }
    this.settingsNode.classList.remove('hidden');
    const scrim = el('div', { class: 'scrim' });

    const qualityRow = this.segRow('Graphics quality', ['low', 'medium', 'high'], s.settings.quality, (v) =>
      this.app.setQuality(v as WorldState['settings']['quality']));
    const motionRow = this.toggleRow('Reduce motion', s.settings.reducedMotion, (v) => this.app.setSetting('reducedMotion', v));
    const muteRow = this.toggleRow('Mute audio', s.settings.muted, (v) => this.app.setSetting('muted', v));
    const invertRow = this.toggleRow('Invert look (Y)', s.settings.invertY, (v) => this.app.setSetting('invertY', v));

    const resume = el('button', { class: 'btn primary', text: 'Resume' });
    resume.addEventListener('click', () => this.app.togglePause());
    const toOverview = el('button', { class: 'btn', text: 'Return to Overview' });
    toOverview.addEventListener('click', () => this.app.returnToCinematic());

    const panel = el('div', { class: 'settings', role: 'dialog', 'aria-label': 'Settings' }, [
      el('h2', { text: 'Settings' }),
      el('div', { class: 'sub', text: 'Audio, motion, graphics and controls.' }),
      qualityRow, motionRow, muteRow, invertRow,
      el('div', { class: 'actions' }, [toOverview, resume]),
    ]);
    this.settingsNode.append(scrim, panel);
  }

  private segRow(name: string, opts: string[], current: string, on: (v: string) => void): HTMLElement {
    const seg = el('div', { class: 'seg' }, opts.map((o) => {
      const b = el('button', { class: o === current ? 'on' : '', text: o[0].toUpperCase() + o.slice(1) });
      b.addEventListener('click', () => on(o));
      return b;
    }));
    return el('div', { class: 'row' }, [el('div', { class: 'name', text: name }), seg]);
  }

  private toggleRow(name: string, on: boolean, cb: (v: boolean) => void): HTMLElement {
    const t = el('div', { class: `toggle ${on ? 'on' : ''}` }, [el('i', {})]);
    t.addEventListener('click', () => cb(!on));
    return el('div', { class: 'row' }, [el('div', { class: 'name', text: name }), t]);
  }

  // ---- Developer panel ----
  private buildDev(): void {
    this.devNode = el('div', { class: 'devpanel hidden' });
    this.root.append(this.devNode);
  }

  private renderDev(s: WorldState): void {
    if (!s.devOpen) { this.devNode.classList.add('hidden'); return; }
    this.devNode.classList.remove('hidden');
    clear(this.devNode);
    const d = s.diag;
    const row = (k: string, v: string, cls = '') => el('div', { class: 'd' }, [el('span', { text: k }), el('span', { class: cls, text: v })]);
    this.devNode.append(
      el('h4', {}, [el('span', { text: 'Developer · Diagnostics' }), el('span', { text: '` to close' })]),
      row('Phase', s.phase),
      row('District', s.districtId),
      row('Scenario', s.scenarioId),
      row('FPS', String(d.fps), d.fps >= 50 ? 'ok' : d.fps >= 30 ? '' : 'err'),
      row('Draw calls', String(d.drawCalls)),
      row('Loaded assets', String(d.loadedAssets)),
      row('Camera', `${d.cameraPos[0]}, ${d.cameraPos[1]}, ${d.cameraPos[2]}`),
      row('Focused', s.focusedInteractionPrompt ?? '—'),
      row('Inside', s.insideBuildingId ?? '—'),
      row('Quality', s.settings.quality),
      row('Scene', d.sceneState, d.sceneState === 'ready' ? 'ok' : ''),
      row('Error', d.lastError ?? 'none', d.lastError ? 'err' : 'ok'),
    );
  }

  // ---- Touch controls ----
  private buildTouch(): void {
    const joy = el('div', { class: 'joystick' }, [el('div', { class: 'nub' })]);
    const nub = joy.firstChild as HTMLElement;
    const look = el('div', { class: 'look-pad' });
    const btns = el('div', { class: 'touch-btns' }, [
      this.touchBtn('E', 'interact'),
      this.touchBtn('T', 'year'),
    ]);
    this.touchLayer = el('div', { class: 'touch-layer hidden' }, [joy, look, btns]);
    this.root.append(this.touchLayer);

    let joyId = -1; const joyCenter = { x: 0, y: 0 };
    joy.addEventListener('pointerdown', (e) => {
      joyId = e.pointerId; const r = joy.getBoundingClientRect();
      joyCenter.x = r.left + r.width / 2; joyCenter.y = r.top + r.height / 2;
    });
    const moveJoy = (e: PointerEvent) => {
      if (e.pointerId !== joyId) return;
      const dx = (e.clientX - joyCenter.x) / 50, dy = (e.clientY - joyCenter.y) / 50;
      const cx = Math.max(-1, Math.min(1, dx)), cy = Math.max(-1, Math.min(1, dy));
      nub.style.transform = `translate(${cx * 28}px, ${cy * 28}px)`;
      this.app.touch.move(cx, -cy);
    };
    joy.addEventListener('pointermove', moveJoy);
    const endJoy = (e: PointerEvent) => { if (e.pointerId === joyId) { joyId = -1; nub.style.transform = ''; this.app.touch.move(0, 0); } };
    joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);

    let lookId = -1; let lx = 0; let ly = 0;
    look.addEventListener('pointerdown', (e) => { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; });
    look.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lookId) return;
      this.app.touch.look((lx - e.clientX) * 0.005, (ly - e.clientY) * 0.005);
      lx = e.clientX; ly = e.clientY;
    });
    const endLook = (e: PointerEvent) => { if (e.pointerId === lookId) lookId = -1; };
    look.addEventListener('pointerup', endLook); look.addEventListener('pointercancel', endLook);
  }

  private touchBtn(label: string, fire: string): HTMLElement {
    const b = el('div', { class: 'tb', text: label });
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.app.touch.fire(fire); });
    return b;
  }

  // ---- State -> DOM ----
  private onState(s: WorldState): void { this.render(s); this.prev = s; }

  private render(s: WorldState): void {
    const exploring = s.phase === 'exploring' || s.phase === 'interior';

    // Cinematic visibility.
    this.cinematic.classList.toggle('hidden', s.phase !== 'cinematic');

    // HUD.
    this.hud.classList.toggle('hidden', !exploring && s.phase !== 'transition');
    this.locusPlace.textContent = s.insideBuildingId
      ? (this.app.districtManifest().locations[0].buildings.find((b) => b.id === s.insideBuildingId)?.name ?? 'Interior')
      : 'Block 01 — Main Street';

    // Timeline active state.
    for (const btn of Array.from(this.timeline.querySelectorAll<HTMLElement>('.year'))) {
      btn.classList.toggle('active', btn.getAttribute('data-id') === s.scenarioId);
    }

    // Prompt.
    if (exploring && s.focusedInteractionPrompt && !s.paused && !s.openStoryId) {
      clear(this.prompt);
      this.prompt.append(el('div', { class: 'key', text: this.app.touch.isTouch ? 'E' : 'E' }), el('div', { class: 'label', text: s.focusedInteractionPrompt }));
      this.prompt.classList.remove('hidden');
    } else {
      this.prompt.classList.add('hidden');
    }

    // Map.
    this.mapNode.classList.toggle('hidden', !s.mapOpen || !exploring);
    this.updateMapMarker(s);

    // Tool button active states.
    this.root.querySelector('#btn-map')?.classList.toggle('active', s.mapOpen);
    this.root.querySelector('#btn-pause')?.classList.toggle('active', s.paused);

    // Story.
    if (s.openStoryId !== this.prev.openStoryId || this.storyLayer.classList.contains('hidden') === Boolean(s.openStoryId)) {
      this.renderStory(s.openStoryId);
    }

    // Settings & dev.
    this.renderSettings(s);
    this.renderDev(s);

    // Touch layer visibility.
    if (this.touchLayer) this.touchLayer.classList.toggle('hidden', !exploring || s.paused || Boolean(s.openStoryId));
  }

  private updateMapMarker(s: WorldState): void {
    const you = this.mapNode.querySelector<SVGCircleElement>('#map-you');
    if (!you) return;
    // Map world X [-12..52] -> svg [12..250], world Z [-13..15] -> svg [20..130].
    const [x, , z] = s.diag.cameraPos;
    const sx = 12 + ((x + 12) / 64) * 238;
    const sz = 20 + ((z + 13) / 28) * 110;
    you.setAttribute('cx', String(Math.max(12, Math.min(250, sx))));
    you.setAttribute('cy', String(Math.max(20, Math.min(130, sz))));
  }
}
