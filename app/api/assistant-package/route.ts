import { createReadStream } from "fs";
import { stat } from "fs/promises";
import { Readable } from "stream";
import { NextResponse } from "next/server";

import {
  ASSISTANT_PACKAGE_SHA256,
  ASSISTANT_PACKAGE_SIZE_BYTES,
} from "@/lib/downloads/assistant-release";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_PACKAGE_PATH =
  "C:\\Users\\LVZ\\WorkBuddy\\yunx-6d-work\\dist\\SiteLinkAssistant-v1.3.4-bridge-win-x64.zip";

// 与 assistant-release.ts 同源。实测 Next 15 对 Web ReadableStream 响应会去掉手工 Content-Length 并改发 chunked，
// 307 跳转响应本身也不携带安装包 Content-Length；若经反代直出/内部跳转或跟随 307 到外链，最终 Content-Length 由出流层决定，
// 且 307 上的自定义 X 头不保证出现在最终响应中，因此调用方应优先以 X-Package-* 元数据与实际下载字节 SHA-256 校验。
const PACKAGE_INTEGRITY_HEADERS = {
  "X-Package-Size-Bytes": String(ASSISTANT_PACKAGE_SIZE_BYTES),
  "X-Package-Sha256": ASSISTANT_PACKAGE_SHA256,
};

export async function GET() {
  const externalUrl = process.env.ASSISTANT_DOWNLOAD_URL?.trim();
  if (externalUrl) {
    return NextResponse.redirect(externalUrl, {
      status: 307,
      headers: PACKAGE_INTEGRITY_HEADERS,
    });
  }

  // 只读服务端环境变量或固定默认路径，绝不接受 URL query 传入路径，防任意文件读取。
  const packagePath = process.env.ASSISTANT_PACKAGE_PATH?.trim() || DEFAULT_PACKAGE_PATH;

  let size: number;
  try {
    const info = await stat(packagePath);
    if (!info.isFile()) throw new Error("not a file");
    size = info.size;
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "PACKAGE_NOT_READY",
          message: "小助手安装包尚未就绪，请稍后再试",
        },
      },
      { status: 503 },
    );
  }

  const stream = createReadStream(packagePath);
  const body = Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="SiteLinkAssistant-win-x64.zip"',
      "Content-Length": String(size),
      ...PACKAGE_INTEGRITY_HEADERS,
      "Cache-Control": "no-store",
    },
  });
}
