/**
 * Minimal procedural audio (WebAudio) — no external audio assets needed.
 * Produces a soft ambient pad per scenario and a subtle transition swell.
 * Respects the muted setting. Fully optional: if WebAudio is unavailable the
 * app runs silently.
 */
export class AudioEngine {
    ctx = null;
    master = null;
    osc = [];
    muted = false;
    started = false;
    ensure() {
        if (this.ctx)
            return true;
        try {
            const AC = (window.AudioContext || window.webkitAudioContext);
            this.ctx = new AC();
            this.master = this.ctx.createGain();
            this.master.gain.value = this.muted ? 0 : 0.0;
            this.master.connect(this.ctx.destination);
            return true;
        }
        catch {
            return false;
        }
    }
    /** Begin ambient pad (call on first user gesture). */
    startAmbient(baseHz) {
        if (!this.ensure() || !this.ctx || !this.master)
            return;
        if (this.started)
            return;
        this.started = true;
        for (const f of [baseHz, baseHz * 1.5, baseHz * 2.01]) {
            const o = this.ctx.createOscillator();
            o.type = 'sine';
            o.frequency.value = f;
            const g = this.ctx.createGain();
            g.gain.value = 0.04;
            o.connect(g);
            g.connect(this.master);
            o.start();
            this.osc.push(o);
        }
        this.master.gain.linearRampToValueAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime + 2);
    }
    /** Shift ambient toward a new scenario base frequency + a short swell. */
    transition(baseHz) {
        if (!this.ctx || !this.master)
            return;
        const t = this.ctx.currentTime;
        this.osc.forEach((o, i) => {
            const mult = [1, 1.5, 2.01][i] ?? 1;
            o.frequency.linearRampToValueAtTime(baseHz * mult, t + 0.9);
        });
        if (!this.muted) {
            this.master.gain.cancelScheduledValues(t);
            this.master.gain.setValueAtTime(this.master.gain.value, t);
            this.master.gain.linearRampToValueAtTime(0.7, t + 0.2);
            this.master.gain.linearRampToValueAtTime(0.5, t + 1.2);
        }
    }
    setMuted(m) {
        this.muted = m;
        if (this.ctx && this.master) {
            this.master.gain.linearRampToValueAtTime(m ? 0 : 0.5, this.ctx.currentTime + 0.3);
        }
    }
}
//# sourceMappingURL=audio.js.map