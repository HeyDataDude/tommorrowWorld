import { clamp } from './math.js';
export class Controller {
    collision;
    position = [0, 0, 0];
    yaw = 0;
    pitch = 0;
    vel = [0, 0, 0];
    eyeHeight = 1.68;
    radius = 0.4;
    maxSpeed = 4.2; // m/s, calm walking pace
    accel = 26;
    damp = 12;
    constructor(collision) {
        this.collision = collision;
    }
    reset(pos, yaw) {
        this.position = [pos[0], 0, pos[2]];
        this.yaw = yaw;
        this.pitch = 0;
        this.vel = [0, 0, 0];
    }
    /** Place at a safe position (after a year change may block the old spot). */
    placeSafe(pos) {
        this.position = this.collision.findSafe(pos[0], pos[2], this.radius);
    }
    get eye() {
        return [this.position[0], this.eyeHeight, this.position[2]];
    }
    update(input, dt) {
        this.yaw += input.lookYaw;
        this.pitch = clamp(this.pitch + input.lookPitch, -1.3, 1.3);
        // Desired velocity in world space (forward is +Z rotated by yaw).
        const fwdX = Math.sin(this.yaw), fwdZ = Math.cos(this.yaw);
        const rightX = Math.cos(this.yaw), rightZ = -Math.sin(this.yaw);
        let dx = fwdX * input.moveZ + rightX * input.moveX;
        let dz = fwdZ * input.moveZ + rightZ * input.moveX;
        const len = Math.hypot(dx, dz);
        if (len > 1) {
            dx /= len;
            dz /= len;
        }
        const targetVx = dx * this.maxSpeed;
        const targetVz = dz * this.maxSpeed;
        // Smooth accelerate toward target; damp when no input.
        const moving = len > 0.001;
        const rate = moving ? this.accel : this.damp;
        this.vel[0] += (targetVx - this.vel[0]) * Math.min(1, rate * dt);
        this.vel[2] += (targetVz - this.vel[2]) * Math.min(1, rate * dt);
        const delta = [this.vel[0] * dt, 0, this.vel[2] * dt];
        this.position = this.collision.resolveXZ(this.position, delta, this.radius);
    }
}
//# sourceMappingURL=controller.js.map