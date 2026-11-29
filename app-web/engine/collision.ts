/**
 * AABB collision world. Colliders are axis-aligned boxes (center + half).
 * The controller resolves horizontal movement against them with a capsule
 * approximated as a circle of a given radius in the XZ plane.
 */
import type { Vec3 } from './math.js';

export interface AABB {
  id: string;
  min: Vec3;
  max: Vec3;
}

export class CollisionWorld {
  private boxes: AABB[] = [];

  clear(): void { this.boxes = []; }

  addBox(id: string, center: Vec3, half: Vec3): void {
    this.boxes.push({
      id,
      min: [center[0] - half[0], center[1] - half[1], center[2] - half[2]],
      max: [center[0] + half[0], center[1] + half[1], center[2] + half[2]],
    });
  }

  remove(id: string): void { this.boxes = this.boxes.filter((b) => b.id !== id); }

  /**
   * Resolve a desired XZ move from `from` by `delta`, keeping a circle of
   * `radius` out of every box. Returns the corrected position (Y unchanged).
   * Axis-separated resolution for stable sliding along walls.
   */
  resolveXZ(from: Vec3, delta: Vec3, radius: number): Vec3 {
    let x = from[0] + delta[0];
    let z = from[2];
    // resolve X
    for (const b of this.boxes) {
      if (this.overlapsCircle(x, z, radius, b)) {
        x = x > (b.min[0] + b.max[0]) / 2 ? b.max[0] + radius : b.min[0] - radius;
      }
    }
    z = from[2] + delta[2];
    // resolve Z
    for (const b of this.boxes) {
      if (this.overlapsCircle(x, z, radius, b)) {
        z = z > (b.min[2] + b.max[2]) / 2 ? b.max[2] + radius : b.min[2] - radius;
      }
    }
    return [x, from[1], z];
  }

  private overlapsCircle(x: number, z: number, r: number, b: AABB): boolean {
    const cx = Math.max(b.min[0], Math.min(x, b.max[0]));
    const cz = Math.max(b.min[2], Math.min(z, b.max[2]));
    const dx = x - cx, dz = z - cz;
    return dx * dx + dz * dz < r * r;
  }

  /** True if a point (with radius) is currently inside any collider. */
  isBlocked(x: number, z: number, radius: number): boolean {
    return this.boxes.some((b) => this.overlapsCircle(x, z, radius, b));
  }

  /** Find a nearby free position by spiraling outward (used after year change). */
  findSafe(x: number, z: number, radius: number): Vec3 {
    if (!this.isBlocked(x, z, radius)) return [x, 0, z];
    for (let r = 0.5; r <= 8; r += 0.5) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
        const nx = x + Math.cos(a) * r;
        const nz = z + Math.sin(a) * r;
        if (!this.isBlocked(nx, nz, radius)) return [nx, 0, nz];
      }
    }
    return [x, 0, z];
  }
}
