"use client";

import { useEffect, useRef, useState } from "react";

type LabHeroSceneProps = {
  active: boolean;
  resetToken: number;
  anglesTextRef?: React.RefObject<HTMLSpanElement | null>;
  dialDotRef?: React.RefObject<HTMLDivElement | null>;
};

const VERT = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uRot;
uniform sampler2D uEnv;
uniform float uEnvReady;
uniform float uIntro;
uniform float uScroll;

const float PI = 3.14159265;
const float EXPOSURE = 0.42;

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

// 等边三角形有符号距离（顶点朝上），r 为边心距参数
float sdTri(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) {
    p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
  }
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

// 立体三角框：等边三角环沿 z 挤出，微倒角（s 为开场缩放系数）
float mapTriScaled(vec3 p, float s) {
  p.y -= 0.06 * s;
  vec3 q = p / s;
  float d2 = abs(sdTri(q.xy, 1.12)) - 0.155;
  vec2 w = vec2(d2, abs(q.z) - 0.19);
  float d = min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.035;
  return d * s;
}

vec3 triNormal(vec3 p) {
  const float e = 0.0016;
  vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * mapTriScaled(p + k.xyy * e, 1.0) +
    k.yyx * mapTriScaled(p + k.yyx * e, 1.0) +
    k.yxy * mapTriScaled(p + k.yxy * e, 1.0) +
    k.xxx * mapTriScaled(p + k.xxx * e, 1.0)
  );
}

mat3 triRotation(vec3 rot) {
  vec3 a = vec3(rot.x + 0.16, rot.y + 0.38, rot.z);
  mat3 rx = mat3(1,0,0, 0,cos(a.x),sin(a.x), 0,-sin(a.x),cos(a.x));
  mat3 ry = mat3(cos(a.y),0,-sin(a.y), 0,1,0, sin(a.y),0,cos(a.y));
  mat3 rz = mat3(cos(a.z),sin(a.z),0, -sin(a.z),cos(a.z),0, 0,0,1);
  return rz * ry * rx;
}

// 真实摄影棚 HDRI 环境采样（Poly Haven studio_small_03, CC0）：
// Python 预编码 c = 1 - exp(-hdr * EXPOSURE)，这里反解还原 HDR 高光并叠加冷蓝实验室色调
vec3 sampleStudioEnv(vec3 r, float roughness) {
  // 微旋转经度让主柔光箱落在左上侧，与 ALCHE 光影方向一致
  vec3 rr = normalize(r);
  rr.xz = rot2(1.15) * rr.xz;
  float u = atan(rr.z, rr.x) / (2.0 * PI) + 0.5;
  float v = asin(clamp(rr.y, -1.0, 1.0)) / PI + 0.5;
  float lod = roughness * 5.5;
  vec3 texSharp = textureLod(uEnv, vec2(u, v), lod).rgb;
  vec3 texBlur = textureLod(uEnv, vec2(u, v), lod + 2.5).rgb;
  vec3 enc = mix(texSharp, texBlur, roughness * 0.5);
  vec3 hdr = -log(max(vec3(1.0) - enc, vec3(0.0025))) / EXPOSURE;
  return hdr;
}

vec3 envMap(vec3 r) {
  vec3 hdr = sampleStudioEnv(r, 0.08);
  // 冷蓝金属调色：暗部偏冷钢蓝、亮部还原银白镀铬，映射到 ALCHE 冷蓝黑空间
  vec3 base = vec3(0.04, 0.07, 0.15) + hdr * vec3(0.72, 0.86, 1.35);

  // 明确主柔光条（镀铬锐利银白高光带）
  float keyBand = pow(max(dot(r, normalize(vec3(0.38, 0.82, 0.42))), 0.0), 26.0);
  base += vec3(3.2, 3.4, 3.8) * keyBand;
  float rimBand = pow(max(dot(r, normalize(vec3(-0.85, 0.25, 0.45))), 0.0), 48.0);
  base += vec3(2.4, 2.7, 3.2) * rimBand;

  // 侧壁冷蓝 / 紫蓝环境面补光
  base += vec3(0.16, 0.22, 0.62) * pow(max(dot(r, normalize(vec3(-0.85, 0.25, -0.4))), 0.0), 5.0);
  base += vec3(0.08, 0.28, 0.65) * pow(max(dot(r, normalize(vec3(0.85, -0.1, -0.5))), 0.0), 6.0);

  // 环境网格反射（让金属表面映出实验室网格）
  vec3 ar = abs(r);
  float m = max(ar.x, max(ar.y, ar.z));
  vec2 guv = (m == ar.x) ? r.yz / ar.x : ((m == ar.y) ? r.xz / ar.y : r.xy / ar.z);
  vec2 gf = abs(fract(guv * 3.0) - 0.5);
  float gline = smoothstep(0.465, 0.495, max(gf.x, gf.y));
  base += vec3(0.05, 0.08, 0.16) * gline;
  return base;
}

// 背景：内凹圆柱网格空间墙 + 十字交叉标记 + 冷蓝环境光斑
vec3 renderWall(vec3 ro, vec3 rd, float tHitWall, out float hitT) {
  // 圆柱圆心 (0, y, 3.0)，半径 R
  const float R = 11.5;
  vec2 oc = ro.xz - vec2(0.0, 3.0);
  float a = dot(rd.xz, rd.xz);
  float b = dot(oc, rd.xz);
  float c = dot(oc, oc) - R * R;
  float disc = b * b - a * c;
  float t = (disc > 0.0 && a > 0.0001) ? (-b + sqrt(disc)) / a : -1.0;
  hitT = t;

  // 远端深黑兜底
  if (t < 0.0 || t > 42.0) {
    return vec3(0.004, 0.007, 0.014);
  }

  vec3 pos = ro + t * rd;
  float u = atan(pos.x, 3.0 - pos.z) * R;
  float v = pos.y;

  float cell = 1.05;
  vec2 gridPos = vec2(u, v) / cell;
  vec2 fw = max(fwidth(gridPos), vec2(0.0005));
  vec2 gf = abs(fract(gridPos - 0.5) - 0.5);
  vec2 lineDist = (0.5 - gf) / fw; // 到最近网格线的像素距离
  float linePx = min(lineDist.x, lineDist.y);
  float gridLine = 1.0 - smoothstep(0.35, 1.25, linePx);

  // 交叉点 '+' 标记（世界尺寸计算）
  vec2 cellFrac = fract(gridPos) - 0.5;
  vec2 crossPx = abs(cellFrac) * cell / max(fw * cell, vec2(1e-4));
  float crossX = (1.0 - smoothstep(0.5, 1.4, crossPx.y)) * (1.0 - smoothstep(4.0, 7.5, crossPx.x));
  float crossY = (1.0 - smoothstep(0.5, 1.4, crossPx.x)) * (1.0 - smoothstep(4.0, 7.5, crossPx.y));
  float crossMark = max(crossX, crossY) * 0.85;

  // 冷蓝/靛蓝环境光斑（缓慢呼吸漂移，克制亮度保持深黑底）
  float glow1 = exp(-pow(length((pos.xy - vec2(sin(uTime * 0.14) * 2.2, 0.8 + cos(uTime * 0.18) * 0.6)) / vec2(4.6, 3.4)), 2.0));
  float glow2 = exp(-pow(length((pos.xy - vec2(-3.8 + cos(uTime * 0.11) * 1.4, -1.6)) / vec2(4.0, 3.0)), 2.0));
  float glow3 = exp(-pow(length((pos.xy - vec2(4.2, 1.9 - sin(uTime * 0.13) * 0.8)) / vec2(3.8, 2.8)), 2.0));

  vec3 col = vec3(0.006, 0.01, 0.018);
  col += vec3(0.045, 0.075, 0.22) * glow1 * 0.95;
  col += vec3(0.05, 0.04, 0.17) * glow2 * 0.8;
  col += vec3(0.03, 0.08, 0.20) * glow3 * 0.75;

  float atten = exp(-max(t - 11.0, 0.0) * 0.055);
  col += vec3(0.10, 0.16, 0.30) * gridLine * (0.42 + 0.7 * glow1) * atten;
  col += vec3(0.38, 0.46, 0.62) * crossMark * (0.35 + 0.65 * glow1) * atten;

  // 中央大三角后方的环境蓝紫辉光
  vec2 screenUv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  float halo = exp(-dot(screenUv * vec2(1.15, 1.0), screenUv * vec2(1.15, 1.0)) * 3.2);
  col += vec3(0.035, 0.06, 0.19) * halo;
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  // 视差推进：滚动时镜头微推近并上抬，配合前景字标反向位移
  vec3 ro = vec3(0.0, -uScroll * 0.55, 6.2 - uScroll * 0.35);
  vec3 rd = normalize(vec3(uv * 0.92, -1.55));

  float wallT;
  vec3 col = renderWall(ro, rd, 0.0, wallT);

  // 开场：三角由深处推近放大归位；结束后随滚动上移产生纵深视差
  float introE = clamp(uIntro, 0.0, 1.0);
  float triScale = mix(0.42, 1.48, introE);
  vec3 center = vec3(0.0, mix(-0.3, 0.07, introE) + uScroll * 1.35, mix(-3.2, 0.45, introE));

  mat3 Rm = triRotation(uRot + vec3((1.0 - introE) * 0.9, (1.0 - introE) * -1.4, 0.0));
  mat3 RmInv = transpose(Rm);
  vec3 roL = RmInv * (ro - center);
  vec3 rdL = RmInv * rd;

  // 包围球快速裁剪：只有命中包围球的光线进入步进循环
  float boundR = 2.05 * triScale;
  float b = dot(roL, rdL);
  float c = dot(roL, roL) - boundR * boundR;
  float h = b * b - c;

  if (h > 0.0) {
    float t = max(-b - sqrt(h), 0.0);
    float tMax = min(-b + sqrt(h), wallT > 0.0 ? wallT : 40.0);
    bool hit = false;
    for (int i = 0; i < 48; i++) {
      float d = mapTriScaled(roL + t * rdL, triScale);
      if (d < 0.0014) {
        hit = true;
        break;
      }
      t += d * 0.92;
      if (t > tMax) break;
    }

    if (hit) {
      vec3 pL = roL + t * rdL;
      vec3 nL = triNormal(pL);
      vec3 n = normalize(Rm * nL);
      vec3 r = reflect(rd, n);

      float fresnel = pow(1.0 - max(dot(-rd, n), 0.0), 4.0);
      vec3 refl = envMap(r);
      // 金属反射（高 metalness）+ 菲涅尔白边
      vec3 metal = refl * vec3(0.88, 0.92, 1.0);
      vec3 colMetal = metal + vec3(0.75, 0.85, 1.0) * fresnel * 0.65;
      // 柔化高光并保对比
      colMetal = 1.0 - exp(-colMetal * 1.15);
      col = mix(col, colMetal, 0.98);
    }
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

/** 无 WebGL2 / 关闭开关时的静态视觉兜底：纯 CSS/SVG，零 GPU 持续开销 */
function StaticLabBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 55% 45% at 50% 44%, rgba(46,76,190,0.22), rgba(5,8,16,0.7) 60%, #000 100%), #000",
      }}
    >
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(rgba(120,150,230,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(120,150,230,0.12) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          transform: "perspective(900px) rotateX(12deg) scale(1.18)",
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <svg width="440" height="400" viewBox="0 0 440 400" className="h-[38vh] w-auto opacity-80">
          <defs>
            <linearGradient id="labStaticMetal" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e8eeff" />
              <stop offset="45%" stopColor="#4c6be8" />
              <stop offset="100%" stopColor="#151d38" />
            </linearGradient>
          </defs>
          <path
            d="M220 34 L412 364 H28 Z M220 136 L312 300 H128 Z"
            fill="none"
            stroke="url(#labStaticMetal)"
            strokeWidth="34"
            strokeLinejoin="round"
            fillRule="evenodd"
          />
        </svg>
      </div>
    </div>
  );
}

export function LabHeroScene({ active, resetToken, anglesTextRef, dialDotRef }: LabHeroSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const resetRef = useRef(resetToken);
  const [glFailed, setGlFailed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    resetRef.current = resetToken;
  }, [resetToken]);

  useEffect(() => {
    if (!active || reduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) {
      setGlFailed(true);
      return;
    }

    function compile(type: number, src: string) {
      const sh = gl!.createShader(type)!;
      gl!.shaderSource(sh, src);
      gl!.compileShader(sh);
      if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) {
        const log = gl!.getShaderInfoLog(sh);
        gl!.deleteShader(sh);
        throw new Error(log || "shader compile failed");
      }
      return sh;
    }

    let program: WebGLProgram;
    let vs: WebGLShader;
    let fs: WebGLShader;
    try {
      vs = compile(gl.VERTEX_SHADER, VERT);
      fs = compile(gl.FRAGMENT_SHADER, FRAG);
      program = gl.createProgram()!;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || "link failed");
      }
    } catch {
      setGlFailed(true);
      return;
    }

    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uRot = gl.getUniformLocation(program, "uRot");
    const uEnv = gl.getUniformLocation(program, "uEnv");
    const uEnvReady = gl.getUniformLocation(program, "uEnvReady");
    const uIntro = gl.getUniformLocation(program, "uIntro");
    const uScroll = gl.getUniformLocation(program, "uScroll");

    // 加载 CC0 摄影棚环境贴图（载入前先给 1x1 深灰占位纹理）
    const envTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, envTex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([8, 10, 18, 255]),
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(uEnv, 0);
    let envLoaded = false;
    let disposed = false;

    const img = new Image();
    img.onload = () => {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, envTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      envLoaded = true;
    };
    img.src = "/media/lab/studio-env.png";

    // 状态：目标角度由指针与滚动驱动；复位时平滑归零
    let curX = 0;
    let curY = 0;
    let targetX = 0;
    let targetY = 0;
    let lastReset = resetRef.current;
    let scrollAngle = 0;
    let smoothScroll = 0;

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetY = nx * 0.55;
      targetX = -ny * 0.38;
    };
    const onScroll = () => {
      scrollAngle = Math.min(window.scrollY / window.innerHeight, 1.5) * 1.1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 },
    );
    io.observe(canvas);

    let raf = 0;
    let lastDraw = 0;
    const start = performance.now();
    let frameCount = 0;

    const resize = () => {
      // 限制最大渲染像素量，避免高分屏 GPU 过载
      const maxPixels = 2_300_000;
      const rawDpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const cssW = canvas.clientWidth || window.innerWidth;
      const cssH = canvas.clientHeight || window.innerHeight;
      const scale = Math.min(rawDpr, Math.sqrt(maxPixels / (cssW * cssH)));
      const w = Math.max(1, Math.round(cssW * scale));
      const h = Math.max(1, Math.round(cssH * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      // 30fps 节流，兼顾流畅与 GPU 压力
      if (now - lastDraw < 31) return;
      lastDraw = now;

      if (resetRef.current !== lastReset) {
        lastReset = resetRef.current;
        targetX = 0;
        targetY = 0;
      }
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      smoothScroll += (Math.min(window.scrollY / window.innerHeight, 1.6) - smoothScroll) * 0.12;

      const t = (now - start) / 1000;
      // 1.25s 苹果式缓出（easeOutQuart）入场进度
      const ix = Math.min(Math.max((t - 0.08) / 1.25, 0), 1);
      const introProgress = 1 - Math.pow(1 - ix, 4);
      const ry = curY + Math.sin(t * 0.34) * 0.5 + scrollAngle;
      const rx = curX + Math.cos(t * 0.27) * 0.24;
      const rz = Math.sin(t * 0.2) * 0.06;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform3f(uRot, rx, ry, rz);
      gl.uniform1f(uEnvReady, envLoaded ? 1 : 0);
      gl.uniform1f(uIntro, introProgress);
      gl.uniform1f(uScroll, smoothScroll);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 低频直接更新 HUD DOM（约 10fps，不触发 React 重渲染）
      frameCount++;
      if (frameCount % 3 === 0) {
        if (anglesTextRef?.current) {
          anglesTextRef.current.textContent = `${rx.toFixed(2)}  ${ry.toFixed(2)}  ${rz.toFixed(2)}`;
        }
        if (dialDotRef?.current) {
          dialDotRef.current.style.transform = `rotate(${(ry * 42).toFixed(1)}deg)`;
        }
      }
    };

    raf = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      gl.deleteTexture(envTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      const ext = gl.getExtension("WEBGL_lose_context");
      ext?.loseContext();
    };
  }, [active, reduceMotion, anglesTextRef, dialDotRef]);

  if (!active || reduceMotion || glFailed) {
    return <StaticLabBackdrop />;
  }

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
