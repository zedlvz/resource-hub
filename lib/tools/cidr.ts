export interface CidrInfo {
  inputIp: string;
  prefix: number;
  ipDecimal: number;
  maskDecimal: number;
  wildcardDecimal: number;
  networkDecimal: number;
  broadcastDecimal: number;
  ip: string;
  netmask: string;
  wildcard: string;
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  totalAddresses: number;
  usableHosts: number;
  ipBinary: string;
  netmaskBinary: string;
  isPrivate: boolean;
  error?: string;
}

function parseIpv4ToInt(ip: string): number | null {
  const parts = ip.trim().split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    value = value * 256 + n;
  }
  return value >>> 0;
}

function intToIpv4(value: number): string {
  const v = value >>> 0;
  return [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join(".");
}

function toBinary32(value: number): string {
  return (value >>> 0)
    .toString(2)
    .padStart(32, "0")
    .replace(/(.{8})(?=.)/g, "$1.");
}

export function calculateCidr(raw: string): { info: CidrInfo | null; error: string } {
  const trimmed = raw.trim();
  const [ipPart, prefixPart] = trimmed.includes("/") ? trimmed.split("/") : [trimmed, "24"];
  const ipDecimal = parseIpv4ToInt(ipPart);
  const prefix = Number(prefixPart);
  if (ipDecimal === null)
    return { info: null, error: "IPv4 地址格式不正确（应为 a.b.c.d，每段 0–255）。" };
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    return { info: null, error: "CIDR 前缀必须在 0–32 之间。" };
  }
  const maskDecimal = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcardDecimal = ~maskDecimal >>> 0;
  const networkDecimal = (ipDecimal & maskDecimal) >>> 0;
  const broadcastDecimal = (networkDecimal | wildcardDecimal) >>> 0;
  const total = 2 ** (32 - prefix);
  const isPointToPoint = prefix === 31;
  const isHostRoute = prefix === 32;
  const usable = isHostRoute ? 1 : isPointToPoint ? 2 : Math.max(0, total - 2);
  const firstHostDecimal = isPointToPoint || isHostRoute ? networkDecimal : networkDecimal + 1;
  const lastHostDecimal = isPointToPoint || isHostRoute ? broadcastDecimal : broadcastDecimal - 1;
  const octets = intToIpv4(ipDecimal).split(".").map(Number);
  const isPrivate =
    octets[0] === 10 ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168) ||
    octets[0] === 127;

  return {
    info: {
      inputIp: ipPart,
      prefix,
      ipDecimal,
      maskDecimal,
      wildcardDecimal,
      networkDecimal,
      broadcastDecimal,
      ip: intToIpv4(ipDecimal),
      netmask: intToIpv4(maskDecimal),
      wildcard: intToIpv4(wildcardDecimal),
      network: intToIpv4(networkDecimal),
      broadcast: intToIpv4(broadcastDecimal),
      firstHost: intToIpv4(firstHostDecimal),
      lastHost: intToIpv4(lastHostDecimal),
      totalAddresses: total,
      usableHosts: usable,
      ipBinary: toBinary32(ipDecimal),
      netmaskBinary: toBinary32(maskDecimal),
      isPrivate,
    },
    error: "",
  };
}
