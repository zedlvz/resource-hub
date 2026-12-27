import type { ReactNode } from "react";

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** 底部辅助链接区：与表单同宽对齐，统一放在面板底部分隔线下方 */
  footer?: ReactNode;
};

/**
 * 认证页统一外壳：桌面左右双栏面板（左侧品牌说明、右侧表单），小屏单栏居中。
 * 遵循「视觉对齐、不留大片空白」：辅助链接与表单共享同一宽度基线，不做脱离卡片的游离排版。
 */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="w-full max-w-[460px] lg:max-w-[900px]">
      <div className="grid w-full overflow-hidden rounded-lg border border-white/10 bg-surface shadow-[0_24px_80px_rgba(0,0,0,0.55)] lg:grid-cols-[0.92fr_1.08fr]">
        {/* 左侧品牌信息面板（纯展示，不放任何重复功能入口） */}
        <div className="lab-cross-grid relative hidden flex-col justify-between border-r border-white/10 bg-[#0b0e13] p-8 lg:flex">
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 32 30" className="h-5 w-6 text-white" aria-hidden="true">
              <path
                d="M16 2 L30 28 H2 Z M16 11 L22.5 24 H9.5 Z"
                fill="currentColor"
                fillRule="evenodd"
              />
            </svg>
            <span className="text-sm font-extrabold tracking-tight text-white">RESOURCE</span>
            <span className="ml-auto rounded-full border border-white/10 px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-white/50">
              ACCOUNT
            </span>
          </div>

          <div className="my-10 space-y-4">
            <p className="font-mono text-[11px] tracking-[0.2em] text-white/70">
              CURATED TOOLS ARCHIVE
            </p>
            <p className="text-2xl font-semibold leading-snug tracking-tight text-white">
              发现、收藏与管理
              <br />
              真正好用的工具。
            </p>
            <p className="text-13 leading-relaxed text-white/55">
              收录真实界面与官方来源的软件、开源项目与在线工具，登录后可解锁个性化清单与高速下载线路。
            </p>
          </div>

          <ul className="space-y-3 border-t border-white/10 pt-6 text-xs text-white/65">
            <li className="flex items-center justify-between">
              <span>真实产品界面封面</span>
              <span className="font-mono text-white/35">01</span>
            </li>
            <li className="flex items-center justify-between">
              <span>收藏、评分与提交记录同步</span>
              <span className="font-mono text-white/35">02</span>
            </li>
            <li className="flex items-center justify-between">
              <span>ODE 高速下载线路与本地小助手</span>
              <span className="font-mono text-white/35">03</span>
            </li>
          </ul>
        </div>

        {/* 右侧表单面板：标题、表单、提示与底部链接全部对齐同一内边距网格 */}
        <div className="p-6 sm:p-8">
          <h1 className="display text-2xl text-ink">{title}</h1>
          <p className="mt-1.5 text-13 text-ink-secondary">{subtitle}</p>

          <div className="mt-6 space-y-4">{children}</div>

          {footer ? (
            <div className="mt-6 border-t border-white/10 pt-4 text-13">{footer}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export const authLinkCls =
  "rounded-sm font-medium text-white/80 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70";
