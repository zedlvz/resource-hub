import { ToolsShell } from "@/components/tools/ToolsShell";
import { isToolId } from "@/lib/tools-registry";

export const metadata = {
  title: "在线工具 - 资源收录站",
  description:
    "40 个纯前端本地在线工具，涵盖 JSON/YAML/CSV 数据转换、编解码与 Hash、正则与网络计算、文本效率、图像处理、时间与 Markdown 预览等。",
};

type Props = { searchParams: Promise<{ tool?: string | string[] }> };

export default async function ToolsPage({ searchParams }: Props) {
  const params = await searchParams;
  const raw = Array.isArray(params.tool) ? params.tool[0] : params.tool;
  const initialTool = isToolId(raw) ? raw : "json";

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5">
      <header className="space-y-1">
        <p className="eyebrow text-dusk-accent-ink">LOCAL TOOLKIT · 40 TOOLS</p>
        <h1 className="display text-ink">在线工具</h1>
        <p className="text-13 text-ink-muted">
          40 个工具全部在浏览器本地计算，不向服务器发送你的输入内容；支持过滤、收藏与快捷键切换。
        </p>
      </header>
      <ToolsShell initialTool={initialTool} />
    </div>
  );
}
