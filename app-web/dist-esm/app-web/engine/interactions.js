export class InteractionSystem {
    active = new Map();
    disabled = new Set();
    /** The building id each interaction belongs to (for enter/exit routing). */
    owner = new Map();
    setActive(defs) {
        this.active.clear();
        for (const d of defs)
            this.active.set(d.id, d);
    }
    setDisabled(ids) { this.disabled = new Set(ids); }
    bindOwner(interactionId, info) {
        this.owner.set(interactionId, info);
    }
    /** Nearest in-range, non-disabled interaction to the given position. */
    focused(pos) {
        let best = null;
        let bestD = Infinity;
        for (const d of this.active.values()) {
            if (this.disabled.has(d.id))
                continue;
            const dx = pos[0] - d.position[0];
            const dz = pos[2] - d.position[2];
            const dist = Math.hypot(dx, dz);
            if (dist <= d.radius && dist < bestD) {
                bestD = dist;
                best = d;
            }
        }
        return best;
    }
    activate(def, ctx) {
        switch (def.kind) {
            case 'story':
            case 'inspect':
                if (def.storyId)
                    ctx.openStory(def.storyId);
                break;
            case 'enter': {
                const o = this.owner.get(def.id);
                if (o?.buildingId && o.spawn)
                    ctx.enterBuilding(o.buildingId, o.spawn);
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
//# sourceMappingURL=interactions.js.map