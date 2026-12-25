export interface UnitDef {
  id: string;
  label: string;
  factor: number; // 相对基准单位的乘数
  offset?: number; // 仅温度使用：value * factor + offset = 基准值
}

export interface UnitCategory {
  id: string;
  label: string;
  units: UnitDef[];
}

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: "length",
    label: "长度",
    units: [
      { id: "mm", label: "毫米 (mm)", factor: 0.001 },
      { id: "cm", label: "厘米 (cm)", factor: 0.01 },
      { id: "m", label: "米 (m)", factor: 1 },
      { id: "km", label: "千米 (km)", factor: 1000 },
      { id: "in", label: "英寸 (in)", factor: 0.0254 },
      { id: "ft", label: "英尺 (ft)", factor: 0.3048 },
      { id: "mi", label: "英里 (mi)", factor: 1609.344 },
    ],
  },
  {
    id: "weight",
    label: "重量",
    units: [
      { id: "mg", label: "毫克 (mg)", factor: 1e-6 },
      { id: "g", label: "克 (g)", factor: 0.001 },
      { id: "kg", label: "千克 (kg)", factor: 1 },
      { id: "t", label: "吨 (t)", factor: 1000 },
      { id: "lb", label: "磅 (lb)", factor: 0.45359237 },
      { id: "oz", label: "盎司 (oz)", factor: 0.028349523125 },
    ],
  },
  {
    id: "temp",
    label: "温度",
    units: [
      { id: "c", label: "摄氏度 (°C)", factor: 1, offset: 0 },
      { id: "f", label: "华氏度 (°F)", factor: 5 / 9, offset: -32 * (5 / 9) },
      { id: "k", label: "开尔文 (K)", factor: 1, offset: -273.15 },
    ],
  },
  {
    id: "data",
    label: "数据容量",
    units: [
      { id: "bit", label: "比特 (bit)", factor: 0.125 },
      { id: "b", label: "字节 (B)", factor: 1 },
      { id: "kb", label: "千字节 (KB, 10³)", factor: 1000 },
      { id: "kib", label: "KiB (2¹⁰)", factor: 1024 },
      { id: "mb", label: "MB (10⁶)", factor: 1000 ** 2 },
      { id: "mib", label: "MiB (2²⁰)", factor: 1024 ** 2 },
      { id: "gb", label: "GB (10⁹)", factor: 1000 ** 3 },
      { id: "gib", label: "GiB (2³⁰)", factor: 1024 ** 3 },
      { id: "tb", label: "TB (10¹²)", factor: 1000 ** 4 },
    ],
  },
  {
    id: "speed",
    label: "速度",
    units: [
      { id: "ms", label: "米/秒 (m/s)", factor: 1 },
      { id: "kmh", label: "千米/时 (km/h)", factor: 1 / 3.6 },
      { id: "mph", label: "英里/时 (mph)", factor: 0.44704 },
      { id: "kn", label: "节 (kn)", factor: 0.514444 },
    ],
  },
];

export function convertUnit(
  categoryId: string,
  fromId: string,
  toId: string,
  value: number,
): number {
  const cat = UNIT_CATEGORIES.find((c) => c.id === categoryId) ?? UNIT_CATEGORIES[0];
  const from = cat.units.find((u) => u.id === fromId) ?? cat.units[0];
  const to = cat.units.find((u) => u.id === toId) ?? cat.units[1] ?? cat.units[0];
  const base = value * from.factor + (from.offset ?? 0);
  return (base - (to.offset ?? 0)) / to.factor;
}
