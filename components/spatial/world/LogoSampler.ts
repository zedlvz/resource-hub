import * as THREE from "three";

export type PeelDebug = {
  candidateLightBg: boolean;
  applied: boolean;
  reason: string;
  refColor: [number, number, number] | null;
  origOpaque: number;
  removedPixels: number;
  keptOpaque: number;
  keptValid: number;
  keptLumStd: number;
  /** 内嵌白砖剥离分支诊断（未走该分支时 innerApplied=false） */
  innerApplied?: boolean;
  innerReason?: string;
  markRatio?: number;
  chromaRatio?: number;
  innerSeedCount?: number;
  innerBfsRemoved?: number;
  invertedDarkCount?: number;
};

export type LogoSampleResult = {
  /** 紧致内容局部坐标（max 维度跨度恒为 1.0，另一维度等比），z 为局部微抖动 */
  positions: Float32Array;
  colors: Float32Array;
  count: number;
  /** 真实格距 max(cellW, cellH) 对应的局部尺寸 */
  spacingLocal: number;
  /** 平均有效亮度（0..1 sRGB） */
  meanLum: number;
  /** 采样点中 sRGB 亮度 <65 的深色点占比（0..1） */
  darkRatio: number;
  dominant: THREE.Color;
  aspect: number;
  peel: PeelDebug;
};

const SIZE = 512;

/**
 * 边缘连通浅色底剥离：
 * - 取四角与四边中点 8×8 区域均值，仅统计 alpha>200 的不透明像素，要求块内不透明像素 >=32；
 * - 边缘主色 lum>170 且低饱和(max-min<32) 或近白(min>190) 时，优先取合格角块均值作参考底色 ref；
 * - 从外缘 4px 内与 ref 色差 <=36（max 通道绝对差）且 alpha>200 的种子出发做 BFS 四邻域洪泛，
 *   仅剥离与外部连通且近似 ref 色的底，绝不全局按颜色删白（保住内部白圆/白字）；
 * - 若剥离后剩余有效像素(alpha>48)或剩余不透明像素少于原不透明像素的 8% 或少于 300 像素，整体回退。
 */
const lum255 = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function keptLumStdOf(d: Uint8ClampedArray): number {
  let lS = 0,
    l2S = 0,
    ln = 0;
  for (let o = 0; o < d.length; o += 4) {
    if (d[o + 3] <= 96) continue;
    const Lp = lum255(d[o], d[o + 1], d[o + 2]) / 255;
    lS += Lp;
    l2S += Lp * Lp;
    ln += 1;
  }
  const lMean = ln ? lS / ln : 0;
  return +(ln ? Math.sqrt(Math.max(0, l2S / ln - lMean * lMean)) : 0).toFixed(4);
}

function peelTraditionalLightBg(d: Uint8ClampedArray): PeelDebug {
  const blockStarts: [number, number, boolean][] = [
    [0, 0, true],
    [SIZE - 8, 0, true],
    [0, SIZE - 8, true],
    [SIZE - 8, SIZE - 8, true],
    [SIZE / 2 - 4, 0, false],
    [SIZE / 2 - 4, SIZE - 8, false],
    [0, SIZE / 2 - 4, false],
    [SIZE - 8, SIZE / 2 - 4, false],
  ];
  const lightBlocks: { r: number; g: number; b: number; corner: boolean }[] = [];
  for (const [sx, sy, corner] of blockStarts) {
    let rS = 0,
      gS = 0,
      bS = 0,
      n = 0;
    for (let y = sy; y < sy + 8; y += 1) {
      for (let x = sx; x < sx + 8; x += 1) {
        const o = (y * SIZE + x) * 4;
        if (d[o + 3] <= 200) continue;
        rS += d[o];
        gS += d[o + 1];
        bS += d[o + 2];
        n += 1;
      }
    }
    if (n < 32) continue;
    const r = rS / n,
      g = gS / n,
      b = bS / n;
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (lum > 170 && (mx - mn < 32 || mn > 190)) lightBlocks.push({ r, g, b, corner });
  }

  let origOpaque = 0;
  let origValid = 0;
  for (let o = 0; o < d.length; o += 4) {
    if (d[o + 3] > 200) origOpaque += 1;
    if (d[o + 3] > 48) origValid += 1;
  }
  const corners = lightBlocks.filter((b) => b.corner);
  const pool = corners.length >= 2 ? corners : lightBlocks.length >= 2 ? lightBlocks : [];
  if (!pool.length) {
    return {
      candidateLightBg: false,
      applied: false,
      reason: "no-light-border",
      refColor: null,
      origOpaque,
      removedPixels: 0,
      keptOpaque: origOpaque,
      keptValid: origValid,
      keptLumStd: 0,
    };
  }
  const bgR = pool.reduce((s, b) => s + b.r, 0) / pool.length;
  const bgG = pool.reduce((s, b) => s + b.g, 0) / pool.length;
  const bgB = pool.reduce((s, b) => s + b.b, 0) / pool.length;
  const refColor: [number, number, number] = [Math.round(bgR), Math.round(bgG), Math.round(bgB)];

  const refLum = 0.2126 * bgR + 0.7152 * bgG + 0.0722 * bgB;
  // 种子匹配按指令 ΔRGB <=36；传播匹配收紧到 ΔRGB <=14 且不得跨入比底色亮 18 以上的环带，
  // 防止 webp 压缩把「灰底-白圆-同色灰主体」边界模糊成过渡桥而误吞白圈内的同色主体
  const matchesSeed = (idx: number) => {
    const o = idx * 4;
    if (d[o + 3] <= 200) return false;
    return (
      Math.abs(d[o] - bgR) <= 36 && Math.abs(d[o + 1] - bgG) <= 36 && Math.abs(d[o + 2] - bgB) <= 36
    );
  };
  const matchesSpread = (idx: number) => {
    const o = idx * 4;
    if (d[o + 3] <= 200) return false;
    const lum = 0.2126 * d[o] + 0.7152 * d[o + 1] + 0.0722 * d[o + 2];
    if (lum > refLum + 18) return false;
    return (
      Math.abs(d[o] - bgR) <= 14 && Math.abs(d[o + 1] - bgG) <= 14 && Math.abs(d[o + 2] - bgB) <= 14
    );
  };

  const visited = new Uint8Array(SIZE * SIZE);
  const queue = new Int32Array(SIZE * SIZE);
  const removed = new Int32Array(SIZE * SIZE);
  let qh = 0,
    qt = 0,
    rn = 0;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (x >= 4 && x < SIZE - 4 && y >= 4 && y < SIZE - 4) continue;
      const idx = y * SIZE + x;
      if (!visited[idx] && matchesSeed(idx)) {
        visited[idx] = 1;
        queue[qt++] = idx;
      }
    }
  }
  while (qh < qt) {
    const cur = queue[qh++];
    removed[rn++] = cur;
    const cx = cur % SIZE;
    const cy = (cur - cx) / SIZE;
    if (cx > 0) {
      const nb = cur - 1;
      if (!visited[nb] && matchesSpread(nb)) {
        visited[nb] = 1;
        queue[qt++] = nb;
      }
    }
    if (cx < SIZE - 1) {
      const nb = cur + 1;
      if (!visited[nb] && matchesSpread(nb)) {
        visited[nb] = 1;
        queue[qt++] = nb;
      }
    }
    if (cy > 0) {
      const nb = cur - SIZE;
      if (!visited[nb] && matchesSpread(nb)) {
        visited[nb] = 1;
        queue[qt++] = nb;
      }
    }
    if (cy < SIZE - 1) {
      const nb = cur + SIZE;
      if (!visited[nb] && matchesSpread(nb)) {
        visited[nb] = 1;
        queue[qt++] = nb;
      }
    }
  }

  const keptValid = origValid - rn;
  const keptOpaque = origOpaque - rn;
  if (rn === 0) {
    return {
      candidateLightBg: true,
      applied: false,
      reason: "empty-bfs",
      refColor,
      origOpaque,
      removedPixels: 0,
      keptOpaque,
      keptValid,
      keptLumStd: 0,
    };
  }
  const minKeep = Math.max(300, origOpaque * 0.08);
  if (keptValid < minKeep || keptOpaque < minKeep) {
    return {
      candidateLightBg: true,
      applied: false,
      reason: "rollback-too-few-kept",
      refColor,
      origOpaque,
      removedPixels: 0,
      keptOpaque: origOpaque,
      keptValid: origValid,
      keptLumStd: 0,
    };
  }
  for (let i = 0; i < rn; i += 1) d[removed[i] * 4 + 3] = 0;

  return {
    candidateLightBg: true,
    applied: true,
    reason: "applied",
    refColor,
    origOpaque,
    removedPixels: rn,
    keptOpaque,
    keptValid,
    keptLumStd: keptLumStdOf(d),
  };
}

/**
 * 内嵌白砖剥离（v4.3.2）：
 * - 第一步仍走传统外缘浅色底剥离；若其生效且剩余深色像素充足（>=max(120, 85%基线)），直接保留，不再二次剥离。
 * - 否则回退到原图，依次执行：
 *   1) 画布外缘 alpha<40 四邻域 BFS 标记外部空气掩码 T；
 *   2) 护栏：markRatio = darkN(alpha>128, lum<90)/opaqueN(alpha>128) ∈ [0.035,0.45]，且彩色像素占比 chromaRatio <=0.02（保护纯白标与彩色图标）；
 *   3) 种子 = 四邻接 T 的近白不透明像素（min>195 或 lum>200 且 max-min<28，alpha>128），向内四邻域 BFS，
 *      仅吞相邻像素逐通道 max 绝对差 <=18 的近白像素，不跨深色笔画；
 *      要求 BFS 实吞占比 >=50% 且封闭白残留 <=12%（确认剥的是实心白砖而非贴纸白边，避免掏空 mcp/ponytail 等内部白面）；
 *   4) 清除砖底与 O 内封闭白心，仅保留深色内标笔画；回退护栏：keptValid(alpha>48) < 原不透明 10% 或 darkAfter < darkBefore 85% 则整体回退原图；
 *   5) 通过后将保留的深色内标像素 RGB 反白为 (236,240,246)，使 O| 字形与圆环内空洞清晰立于暗背景上。
 */
function peelEdgeLightBackground(d: Uint8ClampedArray): PeelDebug {
  const orig = new Uint8ClampedArray(d);
  const trad = peelTraditionalLightBg(d);

  let opaqueN = 0,
    darkBefore = 0,
    chromaN = 0,
    origValid = 0,
    origOpaque200 = 0;
  for (let o = 0; o < orig.length; o += 4) {
    const a = orig[o + 3];
    if (a > 48) origValid += 1;
    if (a > 200) origOpaque200 += 1;
    if (a > 128) {
      opaqueN += 1;
      const r = orig[o],
        g = orig[o + 1],
        b = orig[o + 2];
      if (lum255(r, g, b) < 90) darkBefore += 1;
      if (Math.max(r, g, b) - Math.min(r, g, b) > 32) chromaN += 1;
    }
  }
  const markRatio = opaqueN ? darkBefore / opaqueN : 0;
  const chromaRatio = opaqueN ? chromaN / opaqueN : 0;

  let darkTradAfter = 0;
  for (let o = 0; o < d.length; o += 4) {
    if (d[o + 3] > 128 && lum255(d[o], d[o + 1], d[o + 2]) < 90) darkTradAfter += 1;
  }
  const innerBase = {
    markRatio: +markRatio.toFixed(4),
    chromaRatio: +chromaRatio.toFixed(4),
  };
  if (trad.applied && darkTradAfter >= Math.max(120, darkBefore * 0.8)) {
    return { ...trad, innerApplied: false, innerReason: "trad-ok-dark-sufficient", ...innerBase };
  }

  const skipInner = (innerReason: string): PeelDebug => {
    d.set(orig);
    return {
      candidateLightBg: trad.candidateLightBg,
      applied: false,
      reason: trad.applied ? "inner-skipped-restore-orig" : trad.reason,
      refColor: trad.refColor,
      origOpaque: origOpaque200,
      removedPixels: 0,
      keptOpaque: opaqueN,
      keptValid: origValid,
      keptLumStd: 0,
      innerApplied: false,
      innerReason,
      ...innerBase,
    };
  };

  if (markRatio < 0.035 || markRatio > 0.45) return skipInner("mark-ratio-guard");
  if (chromaRatio > 0.02) return skipInner("chroma-guard");
  d.set(orig);

  // 1) 外部空气透明掩码 T（四边界 alpha<40 出发，仅沿 alpha<40 四邻域扩展）
  const T = new Uint8Array(SIZE * SIZE);
  const tq = new Int32Array(SIZE * SIZE);
  let th = 0,
    tt = 0;
  const pushT = (idx: number) => {
    if (!T[idx] && d[idx * 4 + 3] < 40) {
      T[idx] = 1;
      tq[tt++] = idx;
    }
  };
  for (let x = 0; x < SIZE; x += 1) {
    pushT(x);
    pushT((SIZE - 1) * SIZE + x);
  }
  for (let y = 0; y < SIZE; y += 1) {
    pushT(y * SIZE);
    pushT(y * SIZE + SIZE - 1);
  }
  while (th < tt) {
    const c = tq[th++],
      cx = c % SIZE,
      cy = (c - cx) / SIZE;
    if (cx > 0) pushT(c - 1);
    if (cx < SIZE - 1) pushT(c + 1);
    if (cy > 0) pushT(c - SIZE);
    if (cy < SIZE - 1) pushT(c + SIZE);
  }
  if (tt === 0) return skipInner("no-external-transparent-air");

  const isWhiteColor = (i: number) => {
    const o = i * 4;
    const r = d[o],
      g = d[o + 1],
      b = d[o + 2];
    const mn = Math.min(r, g, b),
      mx = Math.max(r, g, b);
    return mn > 195 || (lum255(r, g, b) > 200 && mx - mn < 28);
  };
  // 扩散严格只吞 alpha>128 的近白像素；种子取紧贴 T 外沿的白砖边缘像素（canvas 2x 放大在 T 与 alpha>128 之间存在 1~2px alpha 40~120 白边过渡）
  const isWhiteOpaque = (i: number) => d[i * 4 + 3] > 128 && isWhiteColor(i);

  const visited = new Uint8Array(SIZE * SIZE);
  const queue = new Int32Array(SIZE * SIZE);
  let qh = 0,
    qt = 0;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const i = y * SIZE + x;
      if (T[i] || d[i * 4 + 3] <= 48 || !isWhiteColor(i)) continue;
      const adjT =
        (x > 0 && T[i - 1] === 1) ||
        (x < SIZE - 1 && T[i + 1] === 1) ||
        (y > 0 && T[i - SIZE] === 1) ||
        (y < SIZE - 1 && T[i + SIZE] === 1);
      if (adjT && !visited[i]) {
        visited[i] = 1;
        queue[qt++] = i;
      }
    }
  }
  const seedCount = qt;
  if (seedCount < 32) return skipInner("too-few-air-adjacent-white-seeds");

  const tryNeighbor = (cur: number, nb: number) => {
    if (visited[nb] || !isWhiteOpaque(nb)) return;
    const co = cur * 4,
      no = nb * 4;
    const diff = Math.max(
      Math.abs(d[no] - d[co]),
      Math.abs(d[no + 1] - d[co + 1]),
      Math.abs(d[no + 2] - d[co + 2]),
    );
    if (diff <= 18) {
      visited[nb] = 1;
      queue[qt++] = nb;
    }
  };
  while (qh < qt) {
    const cur = queue[qh++],
      cx = cur % SIZE,
      cy = (cur - cx) / SIZE;
    if (cx > 0) tryNeighbor(cur, cur - 1);
    if (cx < SIZE - 1) tryNeighbor(cur, cur + 1);
    if (cy > 0) tryNeighbor(cur, cur - SIZE);
    if (cy < SIZE - 1) tryNeighbor(cur, cur + SIZE);
  }
  const bfsRemoved = qt;
  if (bfsRemoved < opaqueN * 0.5) return skipInner("bfs-did-not-cover-solid-brick");

  let enclosedWhite = 0;
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    if (!visited[i] && isWhiteOpaque(i)) enclosedWhite += 1;
  }
  if (enclosedWhite > opaqueN * 0.12) return skipInner("too-much-enclosed-white-interior");

  // 回退护栏在「BFS 剥离白砖并清除封闭白心后的剥离结果」上判定：
  // keptValid 统计剩余有效像素(alpha>48)，darkAfter 与 darkBefore 同口径统计 alpha>128 且 lum<90 的深色像素
  let darkAfter = 0,
    keptValidPeel = 0;
  for (let o = 0; o < d.length; o += 4) {
    const a = d[o + 3];
    if (a > 48) keptValidPeel += 1;
    if (a > 128 && lum255(d[o], d[o + 1], d[o + 2]) < 90) darkAfter += 1;
  }
  if (keptValidPeel < opaqueN * 0.1) return skipInner("rollback-kept-valid-too-few");
  if (darkAfter < darkBefore * 0.85) return skipInner("rollback-dark-loss");

  // 护栏通过后提取干净深色内标笔画（lum<95 且 alpha>128）并反白为 (236,240,246)，其余白砖残灰/封闭白心全部置透明
  let keptValid = 0;
  for (let o = 0; o < d.length; o += 4) {
    const keep = d[o + 3] > 128 && lum255(d[o], d[o + 1], d[o + 2]) < 95;
    if (keep) {
      d[o] = 236;
      d[o + 1] = 240;
      d[o + 2] = 246;
      keptValid += 1;
    } else {
      d[o + 3] = 0;
    }
  }

  return {
    candidateLightBg: true,
    applied: true,
    reason: "inner-brick-peel",
    refColor: [236, 240, 246],
    origOpaque: origOpaque200,
    removedPixels: origOpaque200 - darkAfter,
    keptOpaque: keptValid,
    keptValid,
    keptLumStd: keptLumStdOf(d),
    innerApplied: true,
    innerReason: "applied",
    innerSeedCount: seedCount,
    innerBfsRemoved: bfsRemoved,
    invertedDarkCount: keptValid,
    ...innerBase,
  };
}

/**
 * 紧致包围盒 + 边缘连通浅色底剥离 + 分层均匀采样：
 * - 不套固定圆角裁切，避免切掉图标边角；
 * - 剥离后按 alpha>48 扫描紧致 bbox，外扩 8% 内边距；
 * - 按不透明像素密度自适应网格步长并做格内随机取样 + 亚像素抖动，返回真实格距 max(cellW,cellH)。
 */
export function sampleLogoImage(
  canvas: HTMLCanvasElement,
  tint: THREE.Color,
  iconKey: string,
): LogoSampleResult & { iconKey: string } {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const fallbackPeel: PeelDebug = {
    candidateLightBg: false,
    applied: false,
    reason: "fallback",
    refColor: null,
    origOpaque: 0,
    removedPixels: 0,
    keptOpaque: 0,
    keptValid: 0,
    keptLumStd: 0,
  };
  const fallback: LogoSampleResult & { iconKey: string } = {
    positions: new Float32Array(0),
    colors: new Float32Array(0),
    count: 0,
    spacingLocal: 0.004,
    meanLum: 1,
    darkRatio: 0,
    dominant: tint.clone(),
    aspect: 1,
    iconKey,
    peel: fallbackPeel,
  };
  if (!ctx) return fallback;
  const image = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = image.data;
  const peel = peelEdgeLightBackground(d);

  let minX = SIZE;
  let minY = SIZE;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (d[(y * SIZE + x) * 4 + 3] > 48) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return { ...fallback, peel };

  const bw0 = maxX - minX + 1;
  const bh0 = maxY - minY + 1;
  const pad = 0.08 * Math.max(bw0, bh0);
  minX = Math.max(0, Math.floor(minX - pad));
  minY = Math.max(0, Math.floor(minY - pad));
  maxX = Math.min(SIZE - 1, Math.ceil(maxX + pad));
  maxY = Math.min(SIZE - 1, Math.ceil(maxY + pad));
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;

  // 收集紧致框内有效像素（含覆盖率 alpha 权重）
  const pixels: number[] = [];
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const o = (y * SIZE + x) * 4;
      if (d[o + 3] > 96) pixels.push(y * SIZE + x);
    }
  }
  if (pixels.length === 0) return { ...fallback, peel };

  const M = pixels.length;
  const nTarget = Math.min(13000, Math.max(5600, M));
  const step = Math.max(0.8, Math.sqrt(M / nTarget));
  const cols = Math.max(1, Math.round(bw / step));
  const rows = Math.max(1, Math.round(bh / step));
  const cellW = bw / cols;
  const cellH = bh / rows;

  let seed = (hashKey(iconKey) ^ 0x9e3779b9) >>> 0;
  const rnd = () => {
    seed ^= seed << 13;
    seed >>>= 0;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    seed >>>= 0;
    return seed / 4294967296;
  };

  // 格网分层抽样：每格从格内有效像素随机取一个，无重叠聚集
  const cellBuckets = new Map<number, number[]>();
  for (let i = 0; i < M; i += 1) {
    const p = pixels[i];
    const px = p % SIZE;
    const py = (p - px) / SIZE;
    const cx = Math.min(cols - 1, Math.floor((px - minX) / cellW));
    const cy = Math.min(rows - 1, Math.floor((py - minY) / cellH));
    const key = cy * cols + cx;
    const arr = cellBuckets.get(key);
    if (arr) arr.push(p);
    else cellBuckets.set(key, [p]);
  }

  const maxDim = Math.max(bw, bh);
  const unitPerPx = 1 / maxDim;
  const cxBox = minX + bw / 2;
  const cyBox = minY + bh / 2;
  const zLocalRange = 1.0; // 局部 [-0.5,0.5]，由 LogoField uZScale 按 groupScale 精确缩放到世界 ±0.018

  const posArr: number[] = [];
  const colArr: number[] = [];
  let lumSum = 0;
  let darkSampleN = 0;
  let satR = 0;
  let satG = 0;
  let satB = 0;
  let satN = 0;

  const pushSample = (p: number, sx?: number, sy?: number) => {
    const o = p * 4;
    const px = sx !== undefined ? sx : (p % SIZE) + 0.5 + (rnd() - 0.5) * 0.3;
    const py = sy !== undefined ? sy : Math.floor(p / SIZE) + 0.5 + (rnd() - 0.5) * 0.3;
    posArr.push((px - cxBox) * unitPerPx, -(py - cyBox) * unitPerPx, (rnd() - 0.5) * zLocalRange);
    const r = d[o] / 255;
    const g = d[o + 1] / 255;
    const b = d[o + 2] / 255;
    const lumS = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    lumSum += lumS;
    if (lumS * 255 < 65) darkSampleN += 1;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    if (mx - mn > 0.12 && mx > 0.2) {
      satR += r;
      satG += g;
      satB += b;
      satN += 1;
    }
    colArr.push(Math.pow(r, 2.2), Math.pow(g, 2.2), Math.pow(b, 2.2));
  };

  for (const [key, bucket] of cellBuckets) {
    const p = bucket[Math.floor(rnd() * bucket.length)];
    const cx = key % cols;
    const cy = Math.floor(key / cols);
    // 格内分层抽样：位置在格中心 ±0.15 格距带内连续分布（消除相邻格像素中心+亚像素抖动外推产生的裂缝），
    // 颜色仍取该格随机有效像素原色；边界格仅 1 个有效像素时依然保持颗粒边缘。
    const sx = minX + (cx + 0.5 + (rnd() - 0.5) * 0.3) * cellW;
    const sy = minY + (cy + 0.5 + (rnd() - 0.5) * 0.3) * cellH;
    pushSample(p, sx, sy);
  }
  // 若分层格点数低于下限（如细线稿），在有效像素池内无偏补采至目标下限
  const minTarget = 5400;
  while (posArr.length / 3 < minTarget) {
    pushSample(pixels[Math.floor(rnd() * M)]);
  }

  const count = posArr.length / 3;
  const spacingPx = Math.max(cellW, cellH);
  const dominant = tint.clone();
  if (satN > 40) dominant.setRGB(satR / satN, satG / satN, satB / satN);

  return {
    positions: new Float32Array(posArr),
    colors: new Float32Array(colArr),
    count,
    spacingLocal: spacingPx * unitPerPx,
    meanLum: lumSum / count,
    darkRatio: darkSampleN / count,
    dominant,
    aspect: bh / bw,
    iconKey,
    peel,
  };
}

export function drawIconToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (ctx) {
    ctx.clearRect(0, 0, SIZE, SIZE);
    const iw = img.naturalWidth || SIZE;
    const ih = img.naturalHeight || SIZE;
    const scale = Math.min(SIZE / iw, SIZE / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, (SIZE - dw) / 2, (SIZE - dh) / 2, dw, dh);
  }
  return c;
}

export function drawInitialToCanvas(name: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#e8eef8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 290px 'Segoe UI', Arial, sans-serif";
    ctx.fillText((name.trim()[0] || "R").toUpperCase(), SIZE / 2, SIZE / 2 + 14);
  }
  return c;
}

function hashKey(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
