/**
 * Interaction system: given the player eye position and a set of active
 * InteractionDefs, find the nearest one within its radius (the "focused"
 * interaction), and resolve activation. Reusable: the engine never hardcodes
 * café-specific logic. Handlers are registered by interaction `kind`.
 */
import type { InteractionDef, EntityId } from '../../packages/world-core/src/index.js';
import type { Vec3 } from './math.js';

export interface InteractionContext {
  openStory(storyId: EntityId): void;
  enterBuilding(buildingId: EntityId, spawn: Vec3): void;
  exitBuilding(): void;
  custom(def: InteractionDef): void;
}

export class InteractionSystem {
  private active = new Map<EntityId, InteractionDef>();
  private disabled = new Set<EntityId>();
  /** The building id each interaction belongs to (for enter/exit routing). */
  private owner = new Map<EntityId, { buildingId?: EntityId; spawn?: Vec3 }>();

  setActive(defs: InteractionDef[]): void {
    this.active.clear();
    for (const d of defs) this.active.set(d.id, d);
  }
  setDisabled(ids: Iterable<EntityId>): void { this.disabled = new Set(ids); }
  bindOwner(interactionId: EntityId, info: { buildingId?: EntityId; spawn?: Vec3 }): void {
    this.owner.set(interactionId, info);
  }

  /** Nearest in-range, non-disabled interaction to the given position. */
  focused(pos: Vec3): InteractionDef | null {
    let best: InteractionDef | null = null;
    let bestD = Infinity;
    for (const d of this.active.values()) {
      if (this.disabled.has(d.id)) continue;
      const dx = pos[0] - d.position[0];
      const dz = pos[2] - d.position[2];
      const dist = Math.hypot(dx, dz);
      if (dist <= d.radius && dist < bestD) { bestD = dist; best = d; }
    }
    return best;
  }

  activate(def: InteractionDef, ctx: InteractionContext): void {
    switch (def.kind) {
      case 'story':
      case 'inspect':
        if (def.storyId) ctx.openStory(def.storyId);
        break;
      case 'enter': {
        const o = this.owner.get(def.id);
        if (o?.buildingId && o.spawn) ctx.enterBuilding(o.buildingId, o.spawn);
        break;
      }
      case 'exit':
        ctx.exitBuilding();
        break;
      case 'custom':
        ctx.custom(def);
        break;
    }
  }
}
