/**
 * v4.4 扩展背景 bg 6–11（由主 agent 原样拼接进 SMOKE_FRAG 的 if/else 链）。
 * 片段格式：以 `else if (uBgStyle < 6.5) {` 开头（不带前导 `}`），以 bg11 自身的闭合 `}` 收尾。
 * 主 agent 插入方式：把原 bg5 末尾衔接 `} else {` 替换为 `} ` + BG_EXTRA_GLSL + ` else {`。
 * 仅依赖 NOISE_GLSL 的 fbm/vnoise/rot2 与既有 uniform / 局部变量（p, uv, t, aspect, col）。
 */
export const BG_EXTRA_GLSL = /* glsl */ `else if (uBgStyle < 6.5) {
  // 6 深海斜射光束 Deep Rays：右上外侧光源向左下斜射 5 道宽柔体积光束，横跨左右外侧带
  vec2 drSrc = vec2(aspect * 0.62, 0.78);
  vec2 drD = p - drSrc;
  float drDist = length(drD);
  float drAng = atan(drD.x, -drD.y);
  float drMist = fbm(vec2(drAng * 3.2 + t * 0.45, drDist * 1.25 - t * 0.6));
  float drBeams = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float drA0 = -1.20 + fi * 0.23 + 0.03 * sin(t * 0.8 + fi * 1.7);
    float drW = 0.068 + fi * 0.007;
    float drQ = (drAng - drA0) / drW;
    float drBand = exp(-drQ * drQ);
    float drMod = 0.6 + 0.7 * fbm(vec2(fi * 5.3 + t * 0.25, drAng * 7.0 - t * 0.5));
    drBeams += drBand * drMod;
  }
  float drDepth = 0.38 + 0.62 * smoothstep(-0.46, 0.42, p.y);
  float drAtten = exp(-drDist * 0.55) * smoothstep(0.12, 0.62, drDist);
  vec3 drBase = mix(vec3(0.003, 0.008, 0.015), vec3(0.008, 0.020, 0.032), smoothstep(-0.45, 0.5, p.y));
  vec3 drCol = mix(vec3(0.14, 0.32, 0.40), mix(uBgA, uBgC, 0.25), 0.35);
  col = drBase + mix(uBgA, uBgC, 0.3) * (drMist * 0.016);
  col += drCol * drBeams * drAtten * drDepth * 0.52;
  float drMenu = (1.0 - smoothstep(-aspect * 0.48, -aspect * 0.26, p.x)) * (1.0 - smoothstep(-0.10, 0.30, p.y));
  col *= 1.0 - 0.28 * drMenu;
} else if (uBgStyle < 7.5) {
  // 7 层叠薄雾远山 Mist Layers：5 道明度分层山脊（远浅雾青灰、近深墨蓝），基准 y 从 +0.08 递减至 -0.35
  col = mix(vec3(0.011, 0.018, 0.031), vec3(0.004, 0.007, 0.014), smoothstep(-0.15, 0.5, p.y));
  col += uBgB * 0.002;
  float mlHazeQ = (p.y + 0.06) / 0.18;
  col += mix(uBgB, uBgC, 0.3) * (exp(-mlHazeQ * mlHazeQ) * 0.005);
  vec3 mlFar = vec3(0.019, 0.032, 0.048) + uBgB * 0.003;
  vec3 mlNear = vec3(0.0018, 0.0038, 0.009) + uBgA * 0.0008;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float mlBaseY = 0.08 - fi * 0.108;
    float mlAmp = 0.036 + fi * 0.004;
    float mlFreq = 1.65 + fi * 0.38;
    float mlRidge = mlBaseY + mlAmp * (fbm(vec2(p.x * mlFreq + fi * 7.31 + t * (0.10 + fi * 0.03), fi * 3.7)) - 0.44);
    float mlGlowQ = (p.y - mlRidge) / 0.030;
    float mlGlow = exp(-mlGlowQ * mlGlowQ) * (1.0 - fi * 0.12);
    vec3 mlGlowC = vec3(0.12, 0.18, 0.25) + mix(uBgB, uBgC, 0.25) * 0.025;
    col += mlGlowC * mlGlow * 0.092 * (1.0 - fi * 0.10);
    vec3 mlLayerCol = mix(mlFar, mlNear, pow(fi / 4.0, 0.85));
    float mlMask = 1.0 - smoothstep(mlRidge - 0.010, mlRidge + 0.010, p.y);
    col = mix(col, mlLayerCol, mlMask);
  }
} else if (uBgStyle < 8.5) {
  // 8 轨道巨环光弧 Orbital Halo：大半径倾斜椭圆双弧环抱，主弧扫过右外侧带与左上区域
  vec2 ohC = vec2(0.04, -0.08);
  vec2 ohQ = rot2(-0.38) * (p - ohC);
  float ohA = 1.02;
  float ohB = 0.42;
  float ohR = length(vec2(ohQ.x / ohA, ohQ.y / ohB));
  float ohGrad = length(vec2(ohQ.x / (ohA * ohA), ohQ.y / (ohB * ohB)));
  float ohD = (ohR - 1.0) * max(ohR, 0.05) / max(ohGrad, 0.0001);
  float ohR2 = length(vec2(ohQ.x / (ohA * 1.22), ohQ.y / (ohB * 1.22)));
  float ohD2 = (ohR2 - 1.0) * 0.42;
  float ohAng = atan(ohQ.y, ohQ.x);
  float ohSeg = 0.52 + 0.48 * smoothstep(-0.45, 0.75, sin(ohAng + 0.9 + t * 0.28));
  float ohMist = fbm(p * 1.7 + vec2(t * 0.35, -t * 0.25));
  float ohOcc = mix(0.42, 1.0, smoothstep(0.28, 0.72, ohMist));
  float ohArc1A = ohD / 0.048;
  float ohArc1B = ohD / 0.14;
  float ohArc1 = exp(-ohArc1A * ohArc1A) * 0.62 + exp(-ohArc1B * ohArc1B) * 0.38;
  float ohArc2A = ohD2 / 0.068;
  float ohArc2B = ohD2 / 0.20;
  float ohArc2 = exp(-ohArc2A * ohArc2A) * 0.55 + exp(-ohArc2B * ohArc2B) * 0.30;
  float ohCenterDim = mix(0.62, 1.0, smoothstep(0.16, 0.62, length((p - vec2(0.02, 0.0)) * vec2(0.85, 1.25))));
  vec3 ohCol1 = mix(vec3(0.30, 0.44, 0.72), mix(uBgA, uBgC, 0.32), 0.42);
  vec3 ohCol2 = mix(vec3(0.55, 0.44, 0.25), mix(uBgC, uBgB, 0.35), 0.45);
  col = vec3(0.004, 0.006, 0.011) + uBgA * 0.010 * (0.6 + ohMist);
  col += ohCol1 * ohArc1 * ohSeg * ohOcc * ohCenterDim * 0.32;
  col += ohCol2 * ohArc2 * ohOcc * ohCenterDim * 0.12;
} else if (uBgStyle < 9.5) {
  // 9 液态镜面地平线 Liquid Horizon：地平线 uv.y≈0.33（p.y=-0.17），暮色蓝紫渐变 + 亮地平线 + 双倍波纹反光
  float lhHor = -0.17;
  float lhSkyT = smoothstep(lhHor, 0.5, p.y);
  vec3 lhSky = mix(vec3(0.005, 0.008, 0.020), vec3(0.0025, 0.0038, 0.009), lhSkyT) + uBgB * (0.0015 * (1.0 - lhSkyT));
  vec3 lhHorC = mix(vec3(0.30, 0.48, 0.80), mix(uBgA, uBgB, 0.45), 0.35);
  col = lhSky + lhHorC * exp(-abs(p.y - lhHor) * 11.0) * 0.045;
  if (p.y < lhHor) {
    float lhD = max(lhHor - p.y, 0.0);
    float lhZ = 0.20 / (lhD + 0.04);
    vec2 lhUv = vec2(p.x * lhZ * 0.55, lhZ * 0.42 - t * 1.6);
    float lhN = fbm(lhUv + vec2(t * 0.25, 0.0));
    float lhWave = sin(lhUv.y * 7.0 + lhN * 6.5 + p.x * 2.2);
    float lhBand = 0.5 + 0.5 * lhWave;
    float lhRefl = exp(-lhD * 6.0) * smoothstep(0.0, 0.025, lhD) * (0.3 + 0.7 * (lhBand * lhBand));
    vec3 lhWater = mix(vec3(0.003, 0.005, 0.011), vec3(0.012, 0.022, 0.042), exp(-lhD * 3.0));
    lhWater += lhHorC * lhRefl * 0.20;
    lhWater += uBgA * smoothstep(0.46, 0.78, lhN) * exp(-lhD * 4.2) * 0.09;
    col = lhWater;
  }
  col += lhHorC * exp(-abs(p.y - lhHor) * 28.0) * 0.23;
  col += uBgC * exp(-abs(p.y - lhHor) * 6.5) * 0.018;
} else if (uBgStyle < 10.5) {
  // 10 冷暖双色柔雾 Twin Mist：左下暖琥珀雾团 + 右中冷青蓝雾团均衡分布，取消左下压黑
  vec2 tmQ = vec2(fbm(p * 0.85 + vec2(t * 0.32, -t * 0.24)), fbm(p * 0.85 + vec2(4.7 - t * 0.28, 2.3 + t * 0.26)));
  float tmN = fbm(p * 1.55 + (tmQ - 0.5) * 1.7 + vec2(-t * 0.2, t * 0.24));
  vec2 tmCw = vec2(-aspect * 0.40 + 0.04 * sin(t * 0.4), -0.12 + 0.03 * cos(t * 0.35));
  vec2 tmCc = vec2(aspect * 0.40 + 0.04 * cos(t * 0.3), 0.09 + 0.03 * sin(t * 0.32));
  vec2 tmPw = (p - tmCw) * vec2(0.72, 0.95) + (tmQ - 0.5) * 0.38;
  vec2 tmPc = (p - tmCc) * vec2(0.72, 0.95) + (tmQ.yx - 0.5) * 0.38;
  float tmWarmM = exp(-dot(tmPw, tmPw) / 0.20) * (0.62 + 0.55 * tmN);
  float tmCoolM = exp(-dot(tmPc, tmPc) / 0.24) * (0.62 + 0.55 * tmN);
  vec3 tmWarmC = vec3(0.063, 0.028, 0.0105) + uBgB * 0.0165;
  vec3 tmCoolC = vec3(0.0125, 0.040, 0.089) + uBgA * 0.0215;
  col = vec3(0.0015, 0.0022, 0.004) + tmWarmC * tmWarmM + tmCoolC * tmCoolM;
  float tmCenter = exp(-dot(p * vec2(0.9, 1.35), p * vec2(0.9, 1.35)) / 0.10);
  col *= 1.0 - 0.20 * tmCenter;
} else if (uBgStyle < 11.5) {
  // 11 垂落丝绸光幕 Silk Veil：宽幅竖向垂坠褶皱从上方垂落，左右包络放宽覆盖两侧采样带
  float svWarp = fbm(vec2(p.x * 1.55 + t * 0.16, p.y * 0.50 - t * 0.38));
  float svFlow = fbm(vec2(p.x * 2.8 - t * 0.12, p.y * 1.05 - t * 1.35));
  float svX = p.x * 21.0 + (svWarp - 0.5) * 4.2 + 0.42 * sin(p.y * 2.1 - t * 0.85);
  float svFold = 0.5 + 0.5 * sin(svX);
  float svFold2 = 0.5 + 0.5 * sin(p.x * 41.0 + svWarp * 5.2 - t * 0.30);
  float svHi = pow(svFold, 2.4) * max(0.0, 0.60 + 0.40 * sin(p.y * 4.2 - t * 2.0 + svWarp * 3.0));
  float svEnv = 0.38 + 0.62 * smoothstep(-0.48, 0.45, p.y);
  float svSide = 1.0 - smoothstep(0.62, 0.84, abs(p.x));
  vec3 svCol = mix(vec3(0.20, 0.29, 0.48), uBgA, 0.40);
  vec3 svHiC = mix(vec3(0.45, 0.54, 0.72), uBgB, 0.35);
  col = vec3(0.004, 0.006, 0.012);
  col += svCol * (svFold * 0.68 + svFold2 * 0.32) * (0.75 + 0.45 * svFlow) * svEnv * svSide * 0.41;
  col += svHiC * svHi * svEnv * svSide * 0.135;
}`;
