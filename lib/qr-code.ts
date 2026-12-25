/**
 * 零依赖 QR Code 生成器（Byte 模式 / UTF-8，EC Level L，Version 1–10）。
 * 输出布尔方阵（true 为深色模块），不包含静区；最大容量 271 个 UTF-8 字节。
 */

const MAX_VERSION = 10;
const EC_LEVEL_L_BITS = 1; // 格式信息中 L 对应二进制 01

// version -> [totalCodewords, ecCodewordsPerBlock, numBlocks]（EC Level L）
const VERSION_TABLE: [number, number, number][] = [
  [0, 0, 0],
  [26, 7, 1],
  [44, 10, 1],
  [70, 15, 1],
  [100, 20, 1],
  [134, 26, 1],
  [172, 18, 2],
  [196, 20, 2],
  [242, 24, 2],
  [292, 30, 2],
  [346, 18, 4],
];

function getAlignmentPositions(version: number): number[] {
  if (version === 1) return [];
  const size = 17 + version * 4;
  const numAlign = Math.floor(version / 7) + 2;
  const step = Math.ceil((version * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos);
  }
  return result;
}

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: number[], degree: number): number[] {
  const gen = rsGeneratorPoly(degree);
  const rem = new Array<number>(data.length + degree).fill(0);
  for (let i = 0; i < data.length; i++) rem[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const coef = rem[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) rem[i + j] ^= gfMul(gen[j], coef);
    }
  }
  return rem.slice(data.length);
}

function getBit(value: number, index: number): number {
  return (value >>> index) & 1;
}

function maskBit(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0:
      return (x + y) % 2 === 0;
    case 1:
      return y % 2 === 0;
    case 2:
      return x % 3 === 0;
    case 3:
      return (x + y) % 3 === 0;
    case 4:
      return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5:
      return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6:
      return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

function penaltyScore(grid: boolean[][]): number {
  const size = grid.length;
  let score = 0;
  const patternA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const patternB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];

  for (let axis = 0; axis < 2; axis++) {
    for (let i = 0; i < size; i++) {
      const line = axis === 0 ? grid[i] : grid.map((row) => row[i]);
      let runLen = 1;
      for (let j = 1; j < size; j++) {
        if (line[j] === line[j - 1]) {
          runLen++;
          if (runLen === 5) score += 3;
          else if (runLen > 5) score++;
        } else {
          runLen = 1;
        }
      }
      for (let j = 0; j + 11 <= size; j++) {
        let matchA = true;
        let matchB = true;
        for (let k = 0; k < 11; k++) {
          const val = line[j + k] ? 1 : 0;
          if (val !== patternA[k]) matchA = false;
          if (val !== patternB[k]) matchB = false;
        }
        if (matchA || matchB) score += 40;
      }
    }
  }

  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = grid[y][x];
      if (c === grid[y][x + 1] && c === grid[y + 1][x] && c === grid[y + 1][x + 1]) score += 3;
    }
  }

  let dark = 0;
  for (const row of grid) for (const cell of row) if (cell) dark++;
  const total = size * size;
  const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
  return score + Math.max(0, k) * 10;
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(text));
  if (bytes.length > 271) {
    throw new Error("二维码内容过长：最多支持 271 个 UTF-8 字节（约 90 个汉字）。");
  }

  let version = 1;
  for (; version <= MAX_VERSION; version++) {
    const [total, ecPerBlock, numBlocks] = VERSION_TABLE[version];
    const dataCapacity = total - ecPerBlock * numBlocks;
    const countBits = version <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + bytes.length * 8;
    if (neededBits <= dataCapacity * 8) break;
  }
  if (version > MAX_VERSION) throw new Error("二维码内容超出支持容量。");

  const [totalCodewords, ecPerBlock, numBlocks] = VERSION_TABLE[version];
  const alignPos = getAlignmentPositions(version);
  const shortBlockTotal = Math.floor(totalCodewords / numBlocks);
  const numShortBlocks = numBlocks - (totalCodewords % numBlocks);
  const shortDataLen = shortBlockTotal - ecPerBlock;
  const dataCapacity =
    shortDataLen * numShortBlocks + (shortDataLen + 1) * (numBlocks - numShortBlocks);

  // 位流拼装
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push(getBit(val, i));
  };
  pushBits(4, 4); // Byte mode = 0100
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);
  const capacityBits = dataCapacity * 8;
  pushBits(0, Math.min(4, capacityBits - bits.length));
  if (bits.length % 8 !== 0) pushBits(0, 8 - (bits.length % 8));
  for (let pad = 0xec; bits.length < capacityBits; pad ^= 0xec ^ 0x11) pushBits(pad, 8);

  const dataBytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataBytes.push(b);
  }

  // 分块 RS 纠错与交织（短块在前）
  const blocks: { data: number[]; ec: number[] }[] = [];
  let offset = 0;
  for (let i = 0; i < numBlocks; i++) {
    const len = i < numShortBlocks ? shortDataLen : shortDataLen + 1;
    const chunk = dataBytes.slice(offset, offset + len);
    offset += len;
    blocks.push({ data: chunk, ec: rsRemainder(chunk, ecPerBlock) });
  }
  const interleaved: number[] = [];
  for (let i = 0; i <= shortDataLen; i++) {
    for (const b of blocks) if (i < b.data.length) interleaved.push(b.data[i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const b of blocks) interleaved.push(b.ec[i]);
  }
  const dataBits: number[] = [];
  for (const byte of interleaved) for (let i = 7; i >= 0; i--) dataBits.push(getBit(byte, i));

  const size = 17 + version * 4;
  const grid: (boolean | null)[][] = Array.from({ length: size }, () => Array(size).fill(null));
  const isFunction: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const setFunction = (x: number, y: number, dark: boolean) => {
    grid[y][x] = dark;
    isFunction[y][x] = true;
  };

  // 定位图形与分隔区
  const drawFinder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFunction(x, y, dist !== 2 && dist !== 4);
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(size - 4, 3);
  drawFinder(3, size - 4);

  // 校正图形
  for (let i = 0; i < alignPos.length; i++) {
    for (let j = 0; j < alignPos.length; j++) {
      const cx = alignPos[i];
      const cy = alignPos[j];
      if (isFunction[cy][cx]) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFunction(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }

  // 时序线
  for (let i = 0; i < size; i++) {
    if (!isFunction[6][i]) setFunction(i, 6, i % 2 === 0);
    if (!isFunction[i][6]) setFunction(6, i, i % 2 === 0);
  }

  const formatValue = (mask: number): number => {
    const data = (EC_LEVEL_L_BITS << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  };
  const writeFormat = (target: (boolean | null)[][], mask: number) => {
    const bitsVal = formatValue(mask);
    for (let i = 0; i <= 5; i++) target[i][8] = getBit(bitsVal, i) === 1;
    target[7][8] = getBit(bitsVal, 6) === 1;
    target[8][8] = getBit(bitsVal, 7) === 1;
    target[8][7] = getBit(bitsVal, 8) === 1;
    for (let i = 9; i < 15; i++) target[8][14 - i] = getBit(bitsVal, i) === 1;
    for (let i = 0; i < 8; i++) target[8][size - 1 - i] = getBit(bitsVal, i) === 1;
    for (let i = 8; i < 15; i++) target[size - 15 + i][8] = getBit(bitsVal, i) === 1;
    target[size - 8][8] = true;
  };

  writeFormat(grid, 0);
  const reserveFormat = (x: number, y: number) => {
    isFunction[y][x] = true;
  };
  for (let i = 0; i <= 5; i++) reserveFormat(8, i);
  reserveFormat(8, 7);
  reserveFormat(8, 8);
  reserveFormat(7, 8);
  for (let i = 9; i < 15; i++) reserveFormat(14 - i, 8);
  for (let i = 0; i < 8; i++) reserveFormat(size - 1 - i, 8);
  for (let i = 8; i < 15; i++) reserveFormat(8, size - 15 + i);
  reserveFormat(8, size - 8); // 固定暗模块格必须预留，不能被数据位占用

  // Version >= 7 的版本信息块
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bitsVal = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = getBit(bitsVal, i) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunction(a, b, bit);
      setFunction(b, a, bit);
    }
  }

  // 之字形填充数据位
  let bitIdx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const upward = ((right + 1) & 2) === 0;
      const y = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        if (!isFunction[y][x] && bitIdx < dataBits.length) {
          grid[y][x] = dataBits[bitIdx] === 1;
          bitIdx++;
        }
      }
    }
  }

  const baseGrid = grid.map((row) => row.map((cell) => Boolean(cell)));
  let bestGrid: boolean[][] = baseGrid;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = baseGrid.map((row, y) =>
      row.map((cell, x) => (isFunction[y][x] ? cell : maskBit(mask, x, y) ? !cell : cell)),
    );
    writeFormat(candidate, mask);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }
  return bestGrid;
}
