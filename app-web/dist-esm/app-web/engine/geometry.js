/**
 * Procedural geometry primitives. Everything is composed from boxes, prisms,
 * and simple cylinders into interleaved [pos(3), normal(3)] vertex arrays.
 * All geometry here is original work authored in-repo (MIT).
 */
function pushQuad(out, a, b, c, d) {
    // normal from the first triangle
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const tri = (p) => out.push(p[0], p[1], p[2], nx, ny, nz);
    tri(a);
    tri(b);
    tri(c);
    tri(a);
    tri(c);
    tri(d);
}
/** Axis-aligned box centered at origin with half-extents (hx,hy,hz). */
export function box(hx, hy, hz, cx = 0, cy = 0, cz = 0) {
    const o = [];
    const x0 = cx - hx, x1 = cx + hx, y0 = cy - hy, y1 = cy + hy, z0 = cz - hz, z1 = cz + hz;
    pushQuad(o, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); // +z
    pushQuad(o, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); // -z
    pushQuad(o, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); // +x
    pushQuad(o, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); // -x
    pushQuad(o, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); // +y
    pushQuad(o, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); // -y
    return o;
}
/** A vertical cylinder along Y, radius r, height h, base at cy. */
export function cylinder(r, h, seg = 12, cx = 0, cy = 0, cz = 0) {
    const o = [];
    for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2;
        const a1 = ((i + 1) / seg) * Math.PI * 2;
        const x0 = cx + Math.cos(a0) * r, z0 = cz + Math.sin(a0) * r;
        const x1 = cx + Math.cos(a1) * r, z1 = cz + Math.sin(a1) * r;
        pushQuad(o, [x0, cy, z0], [x1, cy, z1], [x1, cy + h, z1], [x0, cy + h, z0]);
    }
    // top cap
    for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2;
        const a1 = ((i + 1) / seg) * Math.PI * 2;
        o.push(cx, cy + h, cz, 0, 1, 0);
        o.push(cx + Math.cos(a1) * r, cy + h, cz + Math.sin(a1) * r, 0, 1, 0);
        o.push(cx + Math.cos(a0) * r, cy + h, cz + Math.sin(a0) * r, 0, 1, 0);
    }
    return o;
}
/** A low 4-sided pyramid roof. */
export function roof(hx, hz, peak, cy) {
    const o = [];
    const apex = [0, cy + peak, 0];
    const a = [-hx, cy, -hz], b = [hx, cy, -hz], c = [hx, cy, hz], d = [-hx, cy, hz];
    const tri = (p, q, r) => {
        const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2];
        const vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1;
        o.push(p[0], p[1], p[2], nx / l, ny / l, nz / l);
        o.push(q[0], q[1], q[2], nx / l, ny / l, nz / l);
        o.push(r[0], r[1], r[2], nx / l, ny / l, nz / l);
    };
    tri(a, b, apex);
    tri(b, c, apex);
    tri(c, d, apex);
    tri(d, a, apex);
    return o;
}
export function merge(...parts) {
    const total = parts.reduce((n, p) => n + p.length, 0);
    const out = new Float32Array(total);
    let off = 0;
    for (const p of parts) {
        out.set(p, off);
        off += p.length;
    }
    return out;
}
//# sourceMappingURL=geometry.js.map