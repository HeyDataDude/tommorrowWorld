/**
 * WebGL2 renderer core for Track A.
 *
 * Responsibilities: compile the lit shader, own per-geometry GPU buffers,
 * draw meshes (single + instanced), apply the directional-sun + hemisphere
 * ambient + fog + emissive lighting model. It knows NOTHING about cafés,
 * years, or the content model — it only draws what the scene gives it.
 */
import type { Mat4, Vec3 } from './math.js';
import { normalMatrix } from './math.js';

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in mat4 aInstance; // locations 2..5 for instanced draws
uniform mat4 uView;
uniform mat4 uProj;
uniform mat4 uModel;
uniform mat3 uNormalMat;
uniform int uInstanced;
out vec3 vNormal;
out vec3 vWorld;
void main() {
  mat4 model = (uInstanced == 1) ? aInstance : uModel;
  vec4 world = model * vec4(aPos, 1.0);
  vWorld = world.xyz;
  // Cheap normal transform; our transforms are rotation+uniform-ish scale.
  mat3 nm = (uInstanced == 1) ? mat3(model) : uNormalMat;
  vNormal = normalize(nm * aNormal);
  gl_Position = uProj * uView * world;
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vWorld;
uniform vec3 uCamPos;
uniform vec3 uSunDir;      // toward the sun
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uSkyColor;    // hemisphere up
uniform vec3 uGroundColor; // hemisphere down
uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;
uniform float uRoughness;
uniform float uMetalness;
uniform float uOpacity;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uGrade;
out vec4 fragColor;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  vec3 L = normalize(uSunDir);

  // Hemisphere ambient with a gentle floor so shadowed faces never crush to black.
  float hemi = 0.5 + 0.5 * N.y;
  vec3 ambient = (mix(uGroundColor, uSkyColor, hemi) + vec3(0.06)) * (0.7 + 0.25 * (1.0 - uMetalness));

  // Diffuse.
  float ndl = max(dot(N, L), 0.0);
  vec3 diffuse = uBaseColor * uSunColor * uSunIntensity * ndl;

  // Specular (Blinn-Phong approximation of roughness).
  vec3 H = normalize(L + V);
  float shininess = mix(4.0, 128.0, 1.0 - clamp(uRoughness, 0.03, 1.0));
  float spec = pow(max(dot(N, H), 0.0), shininess);
  vec3 specColor = mix(vec3(0.04), uBaseColor, uMetalness);
  vec3 specular = specColor * spec * uSunIntensity * ndl;

  vec3 color = ambient * uBaseColor + diffuse + specular + uEmissive * uEmissiveIntensity;

  // Distance fog (exp2).
  float dist = length(uCamPos - vWorld);
  float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
  color = mix(color, uFogColor, clamp(fog, 0.0, 1.0));

  // Tonemap (ACES-ish) + gentle grade. Not used to hide design — just comfort.
  color *= 1.0 + uGrade * 0.25;
  color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
  // Linear -> sRGB.
  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));

  fragColor = vec4(color, uOpacity);
}`;

export interface Geometry {
  vao: WebGLVertexArrayObject;
  count: number;
  /** Optional instance buffer (set when used for instanced draws). */
  instanceBuffer?: WebGLBuffer;
  instanceCount?: number;
}

export interface MaterialUniforms {
  baseColor: Vec3;
  emissive: Vec3;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  opacity: number;
}

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private uloc: Record<string, WebGLUniformLocation | null> = {};
  private geoms = new Set<Geometry>();

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.gl = gl;
    this.program = this.link(VERT, FRAG);
    gl.useProgram(this.program);
    for (const name of [
      'uView', 'uProj', 'uModel', 'uNormalMat', 'uInstanced', 'uCamPos', 'uSunDir', 'uSunColor',
      'uSunIntensity', 'uSkyColor', 'uGroundColor', 'uBaseColor', 'uEmissive', 'uEmissiveIntensity',
      'uRoughness', 'uMetalness', 'uOpacity', 'uFogColor', 'uFogDensity', 'uGrade',
    ]) {
      this.uloc[name] = gl.getUniformLocation(this.program, name);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  private compile(type: number, src: string): WebGLShader {
    const gl = this.gl;
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      throw new Error(`Shader compile error: ${log}`);
    }
    return sh;
  }

  private link(vs: string, fs: string): WebGLProgram {
    const gl = this.gl;
    const p = gl.createProgram()!;
    gl.attachShader(p, this.compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, this.compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(`Program link error: ${gl.getProgramInfoLog(p)}`);
    }
    return p;
  }

  /** Upload interleaved [px,py,pz, nx,ny,nz] vertices. */
  createGeometry(vertices: Float32Array): Geometry {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    const stride = 6 * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.bindVertexArray(null);
    const geo: Geometry = { vao, count: vertices.length / 6 };
    this.geoms.add(geo);
    return geo;
  }

  /** Attach per-instance model matrices (mat4 at attrib locations 2..5). */
  setInstances(geo: Geometry, matrices: Float32Array, instanceCount: number): void {
    const gl = this.gl;
    gl.bindVertexArray(geo.vao);
    const buf = geo.instanceBuffer ?? gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, matrices, gl.DYNAMIC_DRAW);
    const stride = 16 * 4;
    for (let i = 0; i < 4; i++) {
      const loc = 2 + i;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, stride, i * 4 * 4);
      gl.vertexAttribDivisor(loc, 1);
    }
    gl.bindVertexArray(null);
    geo.instanceBuffer = buf;
    geo.instanceCount = instanceCount;
  }

  beginFrame(width: number, height: number, view: Mat4, proj: Mat4, camPos: Vec3, env: EnvUniforms): void {
    const gl = this.gl;
    gl.viewport(0, 0, width, height);
    gl.clearColor(env.fogColor[0], env.fogColor[1], env.fogColor[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.uloc.uView, false, view);
    gl.uniformMatrix4fv(this.uloc.uProj, false, proj);
    gl.uniform3fv(this.uloc.uCamPos, camPos);
    gl.uniform3fv(this.uloc.uSunDir, env.sunDir);
    gl.uniform3fv(this.uloc.uSunColor, env.sunColor);
    gl.uniform1f(this.uloc.uSunIntensity, env.sunIntensity);
    gl.uniform3fv(this.uloc.uSkyColor, env.skyColor);
    gl.uniform3fv(this.uloc.uGroundColor, env.groundColor);
    gl.uniform3fv(this.uloc.uFogColor, env.fogColor);
    gl.uniform1f(this.uloc.uFogDensity, env.fogDensity);
    gl.uniform1f(this.uloc.uGrade, env.grade);
  }

  drawMesh(geo: Geometry, model: Mat4, mat: MaterialUniforms): void {
    const gl = this.gl;
    gl.bindVertexArray(geo.vao);
    gl.uniform1i(this.uloc.uInstanced, 0);
    gl.uniformMatrix4fv(this.uloc.uModel, false, model);
    gl.uniformMatrix3fv(this.uloc.uNormalMat, false, normalMatrix(model));
    this.applyMaterial(mat);
    gl.drawArrays(gl.TRIANGLES, 0, geo.count);
    gl.bindVertexArray(null);
  }

  drawInstanced(geo: Geometry, mat: MaterialUniforms): void {
    if (!geo.instanceBuffer || !geo.instanceCount) return;
    const gl = this.gl;
    gl.bindVertexArray(geo.vao);
    gl.uniform1i(this.uloc.uInstanced, 1);
    this.applyMaterial(mat);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, geo.count, geo.instanceCount);
    gl.bindVertexArray(null);
  }

  private applyMaterial(m: MaterialUniforms): void {
    const gl = this.gl;
    gl.uniform3fv(this.uloc.uBaseColor, m.baseColor);
    gl.uniform3fv(this.uloc.uEmissive, m.emissive);
    gl.uniform1f(this.uloc.uEmissiveIntensity, m.emissiveIntensity);
    gl.uniform1f(this.uloc.uRoughness, m.roughness);
    gl.uniform1f(this.uloc.uMetalness, m.metalness);
    gl.uniform1f(this.uloc.uOpacity, m.opacity);
  }

  /** Dispose all GPU geometry (scene teardown). */
  disposeAll(): void {
    const gl = this.gl;
    for (const g of this.geoms) {
      gl.deleteVertexArray(g.vao);
      if (g.instanceBuffer) gl.deleteBuffer(g.instanceBuffer);
    }
    this.geoms.clear();
  }
}

export interface EnvUniforms {
  sunDir: Vec3;
  sunColor: Vec3;
  sunIntensity: number;
  skyColor: Vec3;
  groundColor: Vec3;
  fogColor: Vec3;
  fogDensity: number;
  grade: number;
}
