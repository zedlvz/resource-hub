"use client";

import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";

import TearTicket from "@/components/effects/TearTicket/TearTicket";
import { StatusMark, type StatusMarkStatus } from "@/components/ui/status-mark";
import { RESOURCE_STATUS_LABELS } from "@/lib/labels";

const DESKTOP_QUERY = "(min-width: 720px)";

const STATUS_MAP: Record<string, StatusMarkStatus> = {
  pending: "pending",
  approved: "done",
  rejected: "failed",
};

/** 受理编号的装饰性条码，由资源 ID 的字符编码生成。 */
function Barcode({ value }: { value: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i) + i * 7;
    const width = 1 + (code % 3);
    bars.push({ x, w: width });
    x += width + 1 + ((code >> 2) % 2);
  }
  return (
    <svg
      className="h-8 w-full"
      viewBox={`0 0 ${x} 24`}
      preserveAspectRatio="none"
      aria-hidden="true"
      fill="currentColor"
    >
      {bars.map((bar, index) => (
        <rect key={index} x={bar.x} y="0" width={bar.w} height="24" />
      ))}
    </svg>
  );
}

/** 提交成功回执：可撕票券（主券 = 标题 + 状态 + 资源 ID，副券 = 条码与撕开提示）。 */
export function SubmitReceipt({ id, status }: { id: string; status: string }) {
  const [desktop, setDesktop] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia(DESKTOP_QUERY).matches,
  );

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const sync = () => setDesktop(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const statusMark = STATUS_MAP[status] ?? "cancelled";

  return (
    <TearTicket
      orientation={desktop ? "horizontal" : "vertical"}
      width={desktop ? 600 : 320}
      height={desktop ? 220 : 300}
      stubSize={desktop ? 140 : 104}
      radius={8}
      imageRadius={8}
      background="var(--surface)"
      color="var(--ink)"
      stubBackground="var(--subtle)"
      borderColor="var(--line)"
      rotate={0}
      tilt={false}
      scrim={false}
      recenter
      ariaLabel="撕开副券"
      stub={
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-3 text-ink-secondary">
          <Barcode value={id} />
          <span className="text-center text-12 leading-tight">撕开副券</span>
          <span className="text-center text-12 leading-tight text-ink-muted">查看受理编号</span>
        </div>
      }
    >
      <div className="flex h-full flex-col justify-center gap-3 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-success-tint text-success">
            <CheckCircle2 aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0 space-y-1">
            <h2 className="text-base font-semibold leading-tight text-ink">
              提交成功，已进入待审核队列
            </h2>
            <p className="text-13 text-ink-secondary">资源经管理员审核通过后将公开展示。</p>
          </div>
        </div>
        <p className="meta flex flex-col gap-1.5 border-t border-line pt-3 text-13 text-ink-secondary sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2 sm:gap-y-1">
          <span className="min-w-0 break-all text-12 sm:text-13">资源 ID：{id}</span>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5">
            状态：
            <StatusMark status={statusMark} label={RESOURCE_STATUS_LABELS[status] ?? status} />
          </span>
        </p>
      </div>
    </TearTicket>
  );
}
