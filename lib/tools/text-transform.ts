import { S2T_SIMP, S2T_TRAD, T2S_SIMP, T2S_TRAD } from "@/lib/tools/s2t-map";

let s2tMap: Map<string, string> | null = null;
let t2sMap: Map<string, string> | null = null;

function getMap(direction: "s2t" | "t2s"): Map<string, string> {
  if (direction === "s2t") {
    if (!s2tMap) {
      const src = Array.from(S2T_SIMP);
      const dst = Array.from(S2T_TRAD);
      s2tMap = new Map();
      src.forEach((ch, i) => {
        if (dst[i]) s2tMap!.set(ch, dst[i]);
      });
    }
    return s2tMap;
  }
  if (!t2sMap) {
    const src = Array.from(T2S_TRAD);
    const dst = Array.from(T2S_SIMP);
    t2sMap = new Map();
    src.forEach((ch, i) => {
      if (dst[i]) t2sMap!.set(ch, dst[i]);
    });
  }
  return t2sMap;
}

export function convertS2T(text: string, direction: "s2t" | "t2s"): string {
  const map = getMap(direction);
  let out = "";
  for (const ch of text) out += map.get(ch) ?? ch;
  return out;
}

export function splitWords(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([a-zA-Z])(\d)/g, "$1 $2")
    .replace(/(\d)([a-zA-Z])/g, "$1 $2")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

export function convertNaming(text: string, style: string): string {
  const words = splitWords(text);
  const cap = (w: string) => (w ? w[0].toUpperCase() + w.slice(1) : w);
  switch (style) {
    case "camel":
      return words.map((w, i) => (i === 0 ? w : cap(w))).join("");
    case "pascal":
      return words.map(cap).join("");
    case "snake":
      return words.join("_");
    case "kebab":
      return words.join("-");
    case "upper-snake":
      return words.join("_").toUpperCase();
    default:
      return words.join(" ");
  }
}

const LOREM_EN = [
  "Lorem ipsum dolor sit amet consectetur adipiscing elit",
  "sed do eiusmod tempor incididunt ut labore et dolore magna aliqua",
  "ut enim ad minim veniam quis nostrud exercitation ullamco laboris",
  "nisi ut aliquip ex ea commodo consequat duis aute irure dolor",
  "in reprehenderit in voluptate velit esse cillum dolore eu fugiat",
  "nulla pariatur excepteur sint occaecat cupidatat non proident sunt",
];
const LOREM_ZH = [
  "在这个信息迅速流动的时代，简洁清晰的界面设计能够帮助使用者更快找到真正需要的内容。",
  "好的工具应当安静可靠，把复杂的细节藏在背后，把直观的结果呈现在眼前。",
  "无论是整理资料、编写代码还是记录灵感，顺畅的交互体验都离不开对细节的认真打磨。",
  "我们始终相信，开放与分享能够让知识产生更大的价值，也让创作变得更加自由。",
  "每一次点击与输入都值得被尊重，因此加载速度、响应反馈与可读性同样重要。",
];

export function generateLorem(
  paragraphs: number,
  lang: "zh" | "en",
  sentencesPerPara = 4,
  offset = 0,
): string {
  const pool = lang === "zh" ? LOREM_ZH : LOREM_EN;
  const blocks: string[] = [];
  const count = Math.min(20, Math.max(1, paragraphs));
  for (let p = 0; p < count; p++) {
    const sentences: string[] = [];
    for (let s = 0; s < sentencesPerPara; s++) {
      const base = pool[(p * sentencesPerPara + s + offset * 3) % pool.length];
      sentences.push(lang === "zh" ? base : base + (s === sentencesPerPara - 1 ? "." : ", "));
    }
    blocks.push(sentences.join(lang === "zh" ? "" : " ").replace(/\s+,/g, ","));
  }
  return blocks.join("\n\n");
}

export function textStats(text: string) {
  const chars = Array.from(text).length;
  const noSpace = Array.from(text.replace(/\s/g, "")).length;
  const cjk = (text.match(/[㐀-鿿]/g) || []).length;
  const enWords = (text.match(/[a-zA-Z]+(?:['-][a-zA-Z]+)*/g) || []).length;
  const lines = text === "" ? 0 : text.split(/\r?\n/).length;
  const nonEmptyLines = text.split(/\r?\n/).filter((l) => l.trim() !== "").length;
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean).length;
  return { chars, noSpace, cjk, enWords, lines, nonEmptyLines, paragraphs };
}

export function processLines(
  text: string,
  options: {
    dedupe: boolean;
    removeEmpty: boolean;
    trim: boolean;
    sort: "none" | "asc" | "desc" | "len";
    numberLines: boolean;
  },
): string {
  let lines = text.split(/\r?\n/);
  if (options.trim) lines = lines.map((l) => l.trim());
  if (options.removeEmpty) lines = lines.filter((l) => l !== "");
  if (options.dedupe) lines = Array.from(new Set(lines));
  if (options.sort === "asc") lines.sort((a, b) => a.localeCompare(b, "zh-CN"));
  else if (options.sort === "desc") lines.sort((a, b) => b.localeCompare(a, "zh-CN"));
  else if (options.sort === "len") lines.sort((a, b) => a.length - b.length);
  if (options.numberLines) lines = lines.map((l, i) => `${i + 1}. ${l}`);
  return lines.join("\n");
}

const PUNCT_PAIRS: [string, string][] = [
  [",", "，"],
  [".", "。"],
  [";", "；"],
  [":", "："],
  ["?", "？"],
  ["!", "！"],
  ["(", "（"],
  [")", "）"],
  ["[", "【"],
  ["]", "】"],
  ["<", "《"],
  [">", "》"],
];

export function convertWidth(text: string, toFull: boolean, includePunct: boolean): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (toFull) {
      if (code === 32) out += "　";
      else if (code >= 33 && code <= 126) out += String.fromCharCode(code + 0xfee0);
      else out += ch;
    } else {
      if (code === 0x3000) out += " ";
      else if (code >= 0xff01 && code <= 0xff5e) out += String.fromCharCode(code - 0xfee0);
      else out += ch;
    }
  }
  if (includePunct) {
    if (toFull) {
      out = out.replace(/\./g, (m, offset, str) => {
        // 英文小数点与版本号保留半角点
        const prev = str[offset - 1] ?? "";
        const next = str[offset + 1] ?? "";
        return /\d/.test(prev) && /\d/.test(next) ? m : "。";
      });
      for (const [half, full] of PUNCT_PAIRS) {
        if (half === ".") continue;
        out = out.split(half).join(full);
      }
      out = out.replace(/"/g, "”").replace(/'/g, "’");
    } else {
      for (const [half, full] of PUNCT_PAIRS) {
        out = out.split(full).join(half);
      }
      out = out.replace(/“|”/g, '"').replace(/‘|’/g, "'");
    }
  }
  return out;
}

export function convertCase(text: string, mode: string): string {
  switch (mode) {
    case "upper":
      return text.toUpperCase();
    case "lower":
      return text.toLowerCase();
    case "title":
      return text.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
    case "sentence":
      return text.toLowerCase().replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (m) => m.toUpperCase());
    case "toggle":
      return text.replace(/[a-zA-Z]/g, (c) =>
        c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase(),
      );
    case "reverse":
      return Array.from(text).reverse().join("");
    default:
      return text;
  }
}

export interface PasswordStrengthResult {
  score: number; // 0-4
  label: string;
  entropy: number;
  poolSize: number;
  warnings: string[];
  suggestions: string[];
}

const COMMON_PASSWORDS = new Set([
  "123456",
  "password",
  "12345678",
  "qwerty",
  "123456789",
  "12345",
  "1234",
  "111111",
  "1234567",
  "dragon",
  "123123",
  "baseball",
  "abc123",
  "football",
  "monkey",
  "letmein",
  "696969",
  "shadow",
  "master",
  "666666",
  "qwertyuiop",
  "123321",
  "mustang",
  "1234567890",
  "michael",
  "654321",
  "superman",
  "1qaz2wsx",
  "7777777",
  "fuckyou",
  "121212",
  "000000",
  "qazwsx",
  "123qwe",
  "killer",
  "trustno1",
  "jordan",
  "jennifer",
  "zxcvbnm",
  "asdfgh",
  "hunter",
  "buster",
  "soccer",
  "harley",
  "batman",
  "andrew",
  "tigger",
  "sunshine",
  "iloveyou",
  "charlie",
  "robert",
  "thomas",
  "hockey",
  "ranger",
  "daniel",
  "starwars",
  "klaster",
  "112233",
  "admin",
  "admin123",
  "root",
  "passw0rd",
  "p@ssw0rd",
]);

export function analyzePasswordStrength(password: string): PasswordStrengthResult {
  if (!password) {
    return {
      score: 0,
      label: "未输入",
      entropy: 0,
      poolSize: 0,
      warnings: [],
      suggestions: ["输入至少 12 位的密码进行本地离线评估。"],
    };
  }
  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/\d/.test(password)) poolSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;

  let entropy = password.length * Math.log2(Math.max(2, poolSize));
  // 重复与连续序列惩罚
  const repeatRatio = new Set(password).size / password.length;
  if (repeatRatio < 0.5) entropy *= 0.65;
  if (/(.)\1{2,}/.test(password)) entropy -= 8;
  if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwer|asdf|zxcv)/i.test(password))
    entropy -= 12;
  if (COMMON_PASSWORDS.has(password.toLowerCase())) entropy = Math.min(entropy, 8);

  const score = entropy >= 90 ? 4 : entropy >= 65 ? 3 : entropy >= 40 ? 2 : entropy >= 24 ? 1 : 0;
  const labels = ["极弱", "弱", "一般", "较强", "很强"];
  const warnings: string[] = [];
  const suggestions: string[] = [];
  if (COMMON_PASSWORDS.has(password.toLowerCase()))
    warnings.push("命中常见弱口令字典，极易被字典攻击破解。");
  if (/(.)\1{2,}/.test(password)) warnings.push("包含连续重复字符，会显著降低实际安全性。");
  if (password.length < 12)
    suggestions.push("建议长度不少于 12 位（更高安全场景推荐 16 位以上）。");
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password))
    suggestions.push("混合大小写字母可扩大字符组合空间。");
  if (!/\d/.test(password)) suggestions.push("适当加入数字或位置不规律的符号。");
  if (!/[^a-zA-Z0-9]/.test(password)) suggestions.push("加入非字母数字符号可进一步提升熵值。");
  if (suggestions.length === 0)
    suggestions.push("当前密码强度良好，建议配合密码管理器为每个站点使用独立密码。");
  return {
    score,
    label: labels[score],
    entropy: Math.round(entropy * 10) / 10,
    poolSize,
    warnings,
    suggestions,
  };
}

export interface ChmodState {
  owner: { r: boolean; w: boolean; x: boolean };
  group: { r: boolean; w: boolean; x: boolean };
  others: { r: boolean; w: boolean; x: boolean };
}

export function octalToChmod(octal: string): ChmodState | null {
  const digits = octal.trim().replace(/^[0-7]?([0-7]{3})$/, "$1");
  if (!/^[0-7]{3}$/.test(digits)) return null;
  const parseTriad = (n: number) => ({ r: (n & 4) !== 0, w: (n & 2) !== 0, x: (n & 1) !== 0 });
  return {
    owner: parseTriad(Number(digits[0])),
    group: parseTriad(Number(digits[1])),
    others: parseTriad(Number(digits[2])),
  };
}

export function chmodToOctal(state: ChmodState): string {
  const val = (t: { r: boolean; w: boolean; x: boolean }) =>
    (t.r ? 4 : 0) + (t.w ? 2 : 0) + (t.x ? 1 : 0);
  return `${val(state.owner)}${val(state.group)}${val(state.others)}`;
}

export function chmodToSymbolic(state: ChmodState): string {
  const s = (t: { r: boolean; w: boolean; x: boolean }) =>
    `${t.r ? "r" : "-"}${t.w ? "w" : "-"}${t.x ? "x" : "-"}`;
  return `-${s(state.owner)}${s(state.group)}${s(state.others)}`;
}
