"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/tools/ToolPrimitives";
import { calculateCidr } from "@/lib/tools/cidr";

export function CidrTool() {
  const [input, setInput] = useState("192.168.1.45/24");
  const { info, error } = useMemo(() => calculateCidr(input), [input]);

  const summaryText = info
    ? `网络地址: ${info.network}/${info.prefix}\n子网掩码: ${info.netmask}\n广播地址: ${info.broadcast}\n可用范围: ${info.firstHost} - ${info.lastHost}\n可用主机数: ${info.usableHosts}`
    : "";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="max-w-xs font-mono"
          placeholder="192.168.1.10/24"
          aria-label="IP/CIDR 输入"
        />
        {["10.0.0.0/8", "172.16.5.20/20", "192.168.1.1/30"].map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => setInput(sample)}
            className="rounded-sm border border-line bg-surface px-2 py-1 font-mono text-12 text-ink-secondary hover:text-ink"
          >
            {sample}
          </button>
        ))}
        <CopyButton text={summaryText} label="复制结果" className="ml-auto" />
      </div>
      {error ? (
        <p role="alert" className="text-13 text-danger">
          {error}
        </p>
      ) : null}
      {info ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["网络地址（CIDR）", `${info.network}/${info.prefix}`],
              ["子网掩码 Netmask", info.netmask],
              ["反掩码 Wildcard", info.wildcard],
              ["广播地址 Broadcast", info.broadcast],
              ["首个可用主机", info.firstHost],
              ["末个可用主机", info.lastHost],
              ["地址总数", info.totalAddresses.toLocaleString()],
              [
                "可用主机数",
                `${info.usableHosts.toLocaleString()}${info.prefix === 32 ? "（/32 单机路由）" : info.prefix === 31 ? "（/31 点对点链路）" : ""}`,
              ],
              ["地址类型", info.isPrivate ? "私有 / 本地网段" : "公网或其他网段"],
            ] as const
          ).map(([label, val]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-13"
            >
              <span className="text-ink-secondary">{label}</span>
              <code className="font-mono text-ink">{val}</code>
            </div>
          ))}
          <div className="rounded-md border border-line bg-surface p-3 font-mono text-12 sm:col-span-2">
            <p className="text-ink-secondary">IP 二进制：{info.ipBinary}</p>
            <p className="mt-1 text-ink-secondary">掩码二进制：{info.netmaskBinary}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
