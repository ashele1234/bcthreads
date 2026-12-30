"use client";
import { useEffect, useRef } from "react";

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D A,B,T;uniform float t,f;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
float s(vec2 u){return texture2D(T,u).r;}
void main(){
float nz=n(v*vec2(7.,8.)+t*vec2(.35,-.2))*.55+n(v*vec2(17.,19.)-t*.5)*.45;
float raw=s(v),tr=raw+(nz-.5)*.16*step(.001,raw);
vec4 c=mix(texture2D(A,v),texture2D(B,v),max(smoothstep(.40,.47,tr),f));
vec2 e=vec2(1.6/264.,1.6/300.);
float grad=length(vec2(s(v+vec2(e.x,0))-s(v-vec2(e.x,0)),s(v+vec2(0,e.y))-s(v-vec2(0,e.y))));
float edge=smoothstep(.012,.07,grad)*(1.-f);
float glow=edge*(1.-smoothstep(0.,.2,abs(tr-.43)));
float line=edge*smoothstep(.405,.43,tr)*(1.-smoothstep(.43,.455,tr));
vec3 rgb=mix(c.rgb,vec3(.62,.64,.68)*c.a,glow*.78);
gl_FragColor=vec4(mix(rgb,vec3(c.a),line*.95),c.a);}`;

const W = 264, H = 300;

/** Paints the reveal trail on a WebGL canvas. Falls back to plain images without WebGL or with reduced motion. */
export function useReveal(flipped: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef({ stamp: (_u: number, _v: number) => {}, lift: () => {}, flip: (_b: boolean) => {} });

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = cv.getContext("webgl2", { premultipliedAlpha: true });
    if (!gl) return;

    let dead = false, raf = 0, prev = 0, energy = 0, mix = 0, goal = 0;
    let last: [number, number] | null = null;
    const trail = document.createElement("canvas");
    trail.width = W; trail.height = H;
    const tc = trail.getContext("2d")!;
    const clear = () => { tc.fillStyle = "#000"; tc.fillRect(0, 0, W, H); };
    clear();

    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(prog, "t"), uF = gl.getUniformLocation(prog, "f");

    const texture = (unit: number, img: TexImageSource) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (unit < 2) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit < 2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    };

    let ready = false;
    const draw = (t: number) => {
      if (!ready) return;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trail);
      gl.uniform1f(uT, (t / 1000) % 1000);
      gl.uniform1f(uF, mix);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const tick = (t: number) => {
      const dt = Math.max(0, Math.min(50, t - prev)); prev = t;
      tc.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.05, dt / 850)})`; tc.fillRect(0, 0, W, H);
      energy *= Math.pow(0.05, dt / 900);
      mix += (goal - mix) * (1 - Math.exp(-dt / 120));
      if (Math.abs(goal - mix) < 0.005) mix = goal;
      if (energy <= 0.004) { clear(); energy = 0; last = null; }
      draw(t);
      raf = energy || mix !== goal ? requestAnimationFrame(tick) : 0;
    };
    const run = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(tick); } };
    const blob = (x: number, y: number, r: number) => {
      const g = tc.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(0.6, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
      tc.fillStyle = g; tc.fillRect(x - r, y - r, 2 * r, 2 * r);
    };

    api.current = {
      stamp(u, v) {
        const x = u * W, y = v * H;
        let d = last ? Math.hypot(x - last[0], y - last[1]) : 0;
        if (d > 70) { last = null; d = 0; }
        const r = 30 + 12 * Math.min(1, d / 18), steps = Math.max(1, Math.ceil(d / (r * 0.25)));
        tc.globalCompositeOperation = "lighter";
        for (let i = 1; i <= steps; i++) {
          const k = i / steps;
          blob(last ? last[0] + (x - last[0]) * k : x, last ? last[1] + (y - last[1]) * k : y, r);
        }
        tc.globalCompositeOperation = "source-over";
        last = [x, y]; energy = 1; run();
      },
      lift() { last = null; },
      flip(b) { goal = b ? 1 : 0; run(); },
    };

    const size = () => {
      const w = Math.round(Math.min(1306, cv.clientWidth * Math.min(2, devicePixelRatio || 1)));
      if (!w) return;
      cv.width = w; cv.height = Math.round((w * 600) / 527);
      draw(performance.now());
    };
    const ro = new ResizeObserver(size);
    const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
    });
    Promise.all([load("/front.webp"), load("/back.webp")]).then(([a, b]) => {
      if (dead) return;
      texture(0, a); texture(1, b); texture(2, trail);
      ["A", "B", "T"].forEach((k, i) => gl.uniform1i(gl.getUniformLocation(prog, k), i));
      ready = true; ro.observe(cv); size();
      cv.parentElement!.classList.add("gl");
    }).catch(() => {});
    const lost = () => { ready = false; cv.parentElement!.classList.remove("gl"); };
    cv.addEventListener("webglcontextlost", lost);

    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener("webglcontextlost", lost); };
  }, []);

  useEffect(() => { api.current.flip(flipped); }, [flipped]);
  return { canvas, api };
}
