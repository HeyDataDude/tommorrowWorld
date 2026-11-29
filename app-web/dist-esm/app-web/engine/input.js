export class Input {
    canvas;
    keys = new Set();
    edges = new Set();
    yaw = 0;
    pitch = 0;
    touchMove = { x: 0, z: 0 };
    touchLook = { yaw: 0, pitch: 0 };
    isTouch;
    constructor(canvas) {
        this.canvas = canvas;
        this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
        addEventListener('keydown', this.onKeyDown);
        addEventListener('keyup', this.onKeyUp);
        canvas.addEventListener('click', this.requestLock);
        document.addEventListener('pointerlockchange', this.onLockChange);
        document.addEventListener('mousemove', this.onMouseMove);
    }
    dispose() {
        removeEventListener('keydown', this.onKeyDown);
        removeEventListener('keyup', this.onKeyUp);
        this.canvas.removeEventListener('click', this.requestLock);
        document.removeEventListener('pointerlockchange', this.onLockChange);
        document.removeEventListener('mousemove', this.onMouseMove);
    }
    locked = false;
    pointerLockEnabled = true;
    setPointerLockEnabled(on) { this.pointerLockEnabled = on; if (!on)
        this.exitLock(); }
    requestLock = () => {
        if (this.pointerLockEnabled && !this.isTouch && !this.locked)
            this.canvas.requestPointerLock();
    };
    exitLock() { if (document.pointerLockElement)
        document.exitPointerLock(); }
    onLockChange = () => { this.locked = document.pointerLockElement === this.canvas; };
    onMouseMove = (e) => {
        if (!this.locked)
            return;
        this.yaw -= e.movementX * 0.0022;
        this.pitch -= e.movementY * 0.0022;
        this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch));
    };
    onKeyDown = (e) => {
        const k = e.key.toLowerCase();
        if (!this.keys.has(k))
            this.edges.add(k);
        this.keys.add(k);
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k))
            e.preventDefault();
    };
    onKeyUp = (e) => { this.keys.delete(e.key.toLowerCase()); };
    // Touch API (wired by the UI layer's on-screen controls).
    setTouchMove(x, z) { this.touchMove = { x, z }; }
    addTouchLook(dyaw, dpitch) {
        this.touchLook.yaw += dyaw;
        this.touchLook.pitch += dpitch;
    }
    touchEdges = new Set();
    fireTouchEdge(name) { this.touchEdges.add(name); }
    /** Sample intent for this frame and clear per-frame accumulators. */
    sample() {
        const down = (k) => this.keys.has(k);
        let moveX = (down('d') ? 1 : 0) - (down('a') ? 1 : 0);
        let moveZ = (down('w') || down('arrowup') ? 1 : 0) - (down('s') || down('arrowdown') ? 1 : 0);
        moveX += this.touchMove.x;
        moveZ += this.touchMove.z;
        moveX = Math.max(-1, Math.min(1, moveX));
        moveZ = Math.max(-1, Math.min(1, moveZ));
        const yawDelta = this.yaw + this.touchLook.yaw;
        const pitchDelta = this.pitch + this.touchLook.pitch;
        this.yaw = 0;
        this.pitch = 0;
        this.touchLook = { yaw: 0, pitch: 0 };
        const edge = (k) => this.edges.has(k) || this.touchEdges.has(k);
        const state = {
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
//# sourceMappingURL=input.js.map