/**
 * Camera system: a cinematic rig (scripted approach for the opening) and a
 * first-person rig (driven by the controller), plus a smooth blend between
 * them so "ENTER THE WORLD" is a real, continuous transition — never a cut to
 * a different page.
 */
import { lookAt, perspective, mat4, type Mat4, type Vec3, lerp, smoothstep } from './math.js';

export type CameraMode = 'cinematic' | 'transition' | 'firstPerson';

export class Camera {
  readonly proj: Mat4 = mat4();
  readonly view: Mat4 = mat4();
  position: Vec3 = [0, 2, 0];
  private target: Vec3 = [0, 1.6, 0];
  mode: CameraMode = 'cinematic';

  // transition state
  private tFrom: { pos: Vec3; tgt: Vec3 } | null = null;
  private tTo: { pos: Vec3; tgt: Vec3 } | null = null;
  private tElapsed = 0;
  private tDuration = 1.6;
  private onArrive: (() => void) | null = null;

  private cineTime = 0;

  setPerspective(aspect: number): void {
    perspective(this.proj, (60 * Math.PI) / 180, aspect, 0.1, 400);
  }

  /** Slow cinematic approach toward the street during golden hour. */
  updateCinematic(dt: number): void {
    this.cineTime += dt;
    const t = this.cineTime;
    // Dolly from high/far to a lower approach, gentle arc.
    const p = Math.min(t / 14, 1);
    const ease = smoothstep(p);
    const x = lerp(-34, -16, ease);
    const y = lerp(14, 6.5, ease);
    const z = lerp(16, 7, ease) * (1 - 0.15 * Math.sin(t * 0.15));
    this.position = [x, y, z];
    this.target = [lerp(6, 10, ease), lerp(3, 2.2, ease), lerp(0, 0, ease)];
    lookAt(this.view, this.position, this.target, [0, 1, 0]);
  }

  /** Begin a smooth blend from the current cinematic pose to a FP pose. */
  beginTransition(toPos: Vec3, toTarget: Vec3, duration: number, onArrive: () => void): void {
    this.mode = 'transition';
    this.tFrom = { pos: [...this.position] as Vec3, tgt: [...this.target] as Vec3 };
    this.tTo = { pos: toPos, tgt: toTarget };
    this.tElapsed = 0;
    this.tDuration = duration;
    this.onArrive = onArrive;
  }

  updateTransition(dt: number): void {
    if (!this.tFrom || !this.tTo) return;
    this.tElapsed += dt;
    const p = Math.min(this.tElapsed / this.tDuration, 1);
    const e = smoothstep(p);
    const mix = (a: Vec3, b: Vec3): Vec3 => [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)];
    this.position = mix(this.tFrom.pos, this.tTo.pos);
    this.target = mix(this.tFrom.tgt, this.tTo.tgt);
    lookAt(this.view, this.position, this.target, [0, 1, 0]);
    if (p >= 1) {
      this.mode = 'firstPerson';
      const cb = this.onArrive; this.onArrive = null;
      cb?.();
    }
  }

  /** First-person: position = eye, yaw/pitch define the look target. */
  updateFirstPerson(eye: Vec3, yaw: number, pitch: number): void {
    this.position = eye;
    const dir: Vec3 = [
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    ];
    this.target = [eye[0] + dir[0], eye[1] + dir[1], eye[2] + dir[2]];
    lookAt(this.view, this.position, this.target, [0, 1, 0]);
  }

  resetCinematic(): void { this.cineTime = 0; this.mode = 'cinematic'; }
}
