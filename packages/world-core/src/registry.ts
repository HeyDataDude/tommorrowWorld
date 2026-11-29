/**
 * District registration & discovery.
 *
 * Districts register themselves into a registry; the engine discovers and loads
 * them by id. Adding a district = calling registerDistrict() with a validated
 * manifest. The core engine never hardcodes a district list.
 */

import type { DistrictManifest, EntityId } from './types.js';
import { assertValidDistrict } from './schema.js';

export class DistrictRegistry {
  private districts = new Map<EntityId, DistrictManifest>();

  /** Register a manifest. Validates it first and throws on any problem. */
  register(manifest: DistrictManifest): this {
    assertValidDistrict(manifest);
    if (this.districts.has(manifest.id)) {
      throw new Error(`District "${manifest.id}" is already registered.`);
    }
    this.districts.set(manifest.id, manifest);
    return this;
  }

  /** Remove a district (used by Test D — disabling an optional module). */
  unregister(id: EntityId): boolean {
    return this.districts.delete(id);
  }

  has(id: EntityId): boolean {
    return this.districts.has(id);
  }

  get(id: EntityId): DistrictManifest {
    const d = this.districts.get(id);
    if (!d) {
      throw new Error(
        `District "${id}" is not registered. Known: ${this.ids().join(', ') || '(none)'}`,
      );
    }
    return d;
  }

  ids(): EntityId[] {
    return [...this.districts.keys()];
  }

  all(): DistrictManifest[] {
    return [...this.districts.values()];
  }
}
