/** 16 套人工精调色板（WorldMixer 的配色池，禁止随机生成 RGB） */
export type Palette = {
  name: string;
  bg: string;
  keyLight: string;
  fillLight: string;
  accent: string;
  absorption: string;
  particleA: string;
  particleB: string;
};

type Raw = [string, string, string, string, string, string];

const RAW: Raw[] = [
  ["墨绿冷雾金", "#040a09", "#9ff5dc", "#e6c875", "#d4f7e8", "#123f36"],
  ["紫粉星云虹", "#0b0616", "#c26bff", "#ff5aa5", "#59e3ff", "#3a1b6e"],
  ["冰川蓝白银", "#050b14", "#7fd8ff", "#ffffff", "#2f7bff", "#123d6b"],
  ["熔金黑曜", "#0a0806", "#ffb347", "#fff0c2", "#d97a1f", "#4a2608"],
  ["极光青紫", "#040c12", "#3dffd8", "#7a5cff", "#ff6ec7", "#104c4a"],
  ["玫瑰香槟", "#10080c", "#ff8fb8", "#f6d8ae", "#d94f7a", "#4d1f30"],
  ["深海钴蓝金", "#030916", "#2d6bff", "#f2c14e", "#3de0ff", "#0e2866"],
  ["熔岩暗红银", "#0c0405", "#ff4d38", "#e8ecf2", "#ff9f43", "#521014"],
  ["赛博青柠紫", "#070914", "#b6ff3b", "#8a4fff", "#38f8ff", "#263b12"],
  ["雾紫月光银", "#0a0914", "#b8a8ff", "#f0eeff", "#6ea8ff", "#2f2759"],
  ["落日珊瑚青", "#0d070b", "#ff7a59", "#5ff2e0", "#ff4f9a", "#4e1f2e"],
  ["翡翠孔雀蓝", "#030d0e", "#1fe0b5", "#38a8ff", "#f0d27a", "#0d4442"],
  ["青铜古金墨", "#090807", "#d4a259", "#79d2c6", "#9e6231", "#3d2a14"],
  ["电光洋红蓝", "#070512", "#ff2ea6", "#2e8bff", "#9d4edd", "#40125e"],
  ["月白极简冰", "#0a0d10", "#e6f4ff", "#a8d8ff", "#c8d0d8", "#233647"],
  ["琥珀烟茶晶", "#0c0905", "#e0a458", "#ffe2a8", "#6eb5a8", "#4a2d12"],
];

export const PALETTES: Palette[] = RAW.map(
  ([name, bg, keyLight, fillLight, accent, absorption]) => ({
    name,
    bg,
    keyLight,
    fillLight,
    accent,
    absorption,
    particleA: keyLight,
    particleB: fillLight,
  }),
);

/** 浅色系判断：用于 K5 黑金曜石规则（浅色板不启用深黑吸收） */
export function isLightPalette(p: Palette): boolean {
  return p.name === "月白极简冰" || p.name === "冰川蓝白银" || p.name === "玫瑰香槟";
}
