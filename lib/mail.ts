import { createTransport } from "nodemailer";

const SITE_NAME = "资源收录站";
const DEFAULT_SMTP_PORT = 465;

export type MailSendResult = { sent: boolean };

type MailKind = "verify" | "reset";

interface MailConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
  siteUrl: string;
}

interface MailContent {
  subject: string;
  text: string;
  html: string;
}

/**
 * 邮件发送失败时抛出的通用错误。
 * message 不含 SMTP 主机、账号、授权码或底层错误细节，可直接返回给前端接口层。
 */
export class MailDeliveryError extends Error {
  constructor() {
    super("邮件发送失败");
    this.name = "MailDeliveryError";
  }
}

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

function readEnv(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

/** 站点公开地址，回退顺序：SITE_URL → AUTH_URL → NEXTAUTH_URL。 */
export function resolveSiteUrl(): string | null {
  return readEnv("SITE_URL") ?? readEnv("AUTH_URL") ?? readEnv("NEXTAUTH_URL");
}

function readMailConfig(): MailConfig | null {
  const host = readEnv("SMTP_HOST");
  const portRaw = readEnv("SMTP_PORT");
  const user = readEnv("SMTP_USER");
  const password = readEnv("SMTP_PASSWORD");
  const from = readEnv("MAIL_FROM");
  const siteUrl = resolveSiteUrl();
  if (!host || !user || !password || !from || !siteUrl) return null;

  const port = portRaw ? Number(portRaw) : DEFAULT_SMTP_PORT;
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return null;

  return { host, port, user, password, from, siteUrl };
}

/** 是否具备完整的发信配置（SMTP 关键项 + 站点地址）。 */
export function isMailConfigured(): boolean {
  return readMailConfig() !== null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildContent(kind: MailKind, link: string): MailContent {
  const isVerify = kind === "verify";
  const subject = isVerify ? `【${SITE_NAME}】请验证你的邮箱` : `【${SITE_NAME}】重置密码`;
  const heading = isVerify ? "请验证你的邮箱" : "重置你的密码";
  const lead = isVerify
    ? `感谢注册${SITE_NAME}。请在 24 小时内打开以下链接完成邮箱验证：`
    : `我们收到了重置${SITE_NAME}账号密码的请求。请在 24 小时内打开以下链接设置新密码：`;
  const hint = isVerify
    ? "如果这不是你本人的操作，请忽略本邮件。"
    : "如果这不是你本人的操作，请忽略本邮件，你的密码不会被修改。";

  const text = [heading, "", lead, link, "", hint, "", SITE_NAME].join("\n");
  const safeLink = escapeHtml(link);
  const html = [
    `<div style="font-family:Arial,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;line-height:1.7;color:#1f2328;">`,
    `<h2 style="margin:0 0 12px;font-size:16px;">${heading}</h2>`,
    `<p style="margin:0 0 12px;">${lead}</p>`,
    `<p style="margin:0 0 12px;"><a href="${safeLink}" style="color:#2563eb;word-break:break-all;">${safeLink}</a></p>`,
    `<p style="margin:0 0 12px;color:#59636e;">${hint}</p>`,
    `<p style="margin:16px 0 0;color:#59636e;">${SITE_NAME}</p>`,
    `</div>`,
  ].join("");

  return { subject, text, html };
}

function describeError(error: unknown): string {
  if (error && typeof error === "object") {
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string" && /^[A-Z0-9_]+$/.test(code)) return code;
  }
  return "UNKNOWN";
}

async function send(kind: MailKind, to: string, token: string): Promise<MailSendResult> {
  const action = kind === "verify" ? "verification" : "password reset";
  const config = readMailConfig();

  if (!config) {
    if (isProduction()) {
      console.error(`[mail] ${action} mail not sent: SMTP or site URL is not configured`);
      throw new MailDeliveryError();
    }
    // 开发环境未配置 SMTP：不实际发送，由认证路由继续回传令牌供本地联调。
    return { sent: false };
  }

  const path = kind === "verify" ? "/verify-email" : "/reset-password";
  const link = `${config.siteUrl.replace(/\/+$/, "")}${path}?token=${encodeURIComponent(token)}`;
  const content = buildContent(kind, link);

  try {
    const transporter = createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: { user: config.user, pass: config.password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transporter.sendMail({
      from: config.from,
      to,
      subject: content.subject,
      text: content.text,
      html: content.html,
    });
    return { sent: true };
  } catch (error) {
    // 仅记录动作与错误码，不记录 SMTP 主机、账号、授权码或底层错误消息。
    console.error(`[mail] ${action} mail delivery failed (code=${describeError(error)})`);
    throw new MailDeliveryError();
  }
}

/** 发送邮箱验证邮件，链接指向 `${SITE_URL}/verify-email?token=<token>`。 */
export function sendVerifyEmail(email: string, token: string): Promise<MailSendResult> {
  return send("verify", email, token);
}

/** 发送重置密码邮件，链接指向 `${SITE_URL}/reset-password?token=<token>`。 */
export function sendResetEmail(email: string, token: string): Promise<MailSendResult> {
  return send("reset", email, token);
}
