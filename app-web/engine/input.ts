/**
 * Input system: keyboard, pointer-lock mouse look, and touch controls.
 * Produces a normalized intent (move vector + look delta + action flags).
 * Knows nothing about the world — just raw intent.
 */
export interface InputState {
  moveX: number; // strafe -1..1
  moveZ: number; // forward -1..1 (+ = forward)
  lookYaw: number; // accumulated delta this frame (radians)
  lookPitch: number;
  interact: boolean; // edge-triggered (E)
  toggleYear: boolean; // T
  toggleMap: boolean; // M
  toggleDev: boolean; // `
  pause: boolean; // Esc
}

export class Input {
  private keys = new Set<string>();
  private edges = new Set<string>();
  private yaw = 0;
  private pitch = 0;
  private touchMove = { x: 0, z: 0 };
  private touchLook = { yaw: 0, pitch: 0 };
  readonly isTouch: boolean;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    addEventListener('keydown', this.onKeyDown);
    addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('click', this.requestLock);
    document.addEventListener('pointerlockchange', this.onLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
  }

  dispose(): void {
    removeEventListener('keydown', this.onKeyDown);
    removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('click', this.requestLock);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
  }

  private locked = false;
  private pointerLockEnabled = true;
  setPointerLockEnabled(on: boolean): void { this.pointerLockEnabled = on; if (!on) this.exitLock(); }

  private requestLock = (): void => {
    if (this.pointerLockEnabled && !this.isTouch && !this.locked) this.canvas.requestPointerLock();
  };
  exitLock(): void { if (document.pointerLockElement) document.exitPointerLock(); }
  private onLockChange = (): void => { this.locked = document.pointerLockElement === this.canvas; };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.locked) return;
    this.yaw -= e.movementX * 0.0022;
    this.pitch -= e.movementY * 0.0022;
    this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch));
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (!this.keys.has(k)) this.edges.add(k);
    this.keys.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  };
  private onKeyUp = (e: KeyboardEvent): void => { this.keys.delete(e.key.toLowerCase()); };

  // Touch API (wired by the UI layer's on-screen controls).
  setTouchMove(x: number, z: number): void { this.touchMove = { x, z }; }
  addTouchLook(dyaw: number, dpitch: number): void {
    this.touchLook.yaw += dyaw;
    this.touchLook.pitch += dpitch;
  }
  private touchEdges = new Set<string>();
  fireTouchEdge(name: string): void { this.touchEdges.add(name); }

  /** Sample intent for this frame and clear per-frame accumulators. */
  sample(): InputState {
    const down = (k: string) => this.keys.has(k);
    let moveX = (down('d') ? 1 : 0) - (down('a') ? 1 : 0);
    let moveZ = (down('w') || down('arrowup') ? 1 : 0) - (down('s') || down('arrowdown') ? 1 : 0);
    moveX += this.touchMove.x;
    moveZ += this.touchMove.z;
    moveX = Math.max(-1, Math.min(1, moveX));
    moveZ = Math.max(-1, Math.min(1, moveZ));

    const yawDelta = this.yaw + this.touchLook.yaw;
    const pitchDelta = this.pitch + this.touchLook.pitch;
    this.yaw = 0; this.pitch = 0; this.touchLook = { yaw: 0, pitch: 0 };

    const edge = (k: string) => this.edges.has(k) || this.touchEdges.has(k);
    const state: InputState = {
      moveX, moveZ,
      lookYaw: yawDelta, lookPitch: pitchDelta,
      interact: edge('e') || edge('interact'),
      toggleYear: edge('t') || edge('year'),
      toggleMap: edge('m') || edge('map'),
      toggleDev: edge('`') || edge('dev'),
      pause: edge('escape') || edge('pause'),
    };
    this.edges.clear();
    this.touchEdges.clear();
    return state;
  }
}
