"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

import type { ToolId } from "@/lib/tools-registry";

const Loading = () => <div className="py-16 text-center text-13 text-ink-muted">工具加载中…</div>;

export const TOOL_COMPONENTS: Record<ToolId, ComponentType> = {
  json: dynamic(() => import("./JsonFormatterTool").then((m) => m.JsonFormatterTool), {
    loading: Loading,
  }),
  "json-csv": dynamic(() => import("./JsonCsvTool").then((m) => m.JsonCsvTool), {
    loading: Loading,
  }),
  diff: dynamic(() => import("./DiffTool").then((m) => m.DiffTool), { loading: Loading }),
  "yaml-json": dynamic(() => import("./YamlJsonTool").then((m) => m.YamlJsonTool), {
    loading: Loading,
  }),
  xml: dynamic(() => import("./XmlFormatTool").then((m) => m.XmlFormatTool), { loading: Loading }),
  codec: dynamic(() => import("./CodecTool").then((m) => m.CodecTool), { loading: Loading }),
  jwt: dynamic(() => import("./JwtTool").then((m) => m.JwtTool), { loading: Loading }),
  hash: dynamic(() => import("./HashTool").then((m) => m.HashTool), { loading: Loading }),
  radix: dynamic(() => import("./RadixTool").then((m) => m.RadixTool), { loading: Loading }),
  "password-gen": dynamic(() => import("./PasswordGenTool").then((m) => m.PasswordGenTool), {
    loading: Loading,
  }),
  uuid: dynamic(() => import("./UuidTool").then((m) => m.UuidTool), { loading: Loading }),

  regex: dynamic(() => import("./RegexTesterTool").then((m) => m.RegexTesterTool), {
    loading: Loading,
  }),
  url: dynamic(() => import("./UrlParserTool").then((m) => m.UrlParserTool), { loading: Loading }),
  "html-entity": dynamic(() => import("./HtmlEntityTool").then((m) => m.HtmlEntityTool), {
    loading: Loading,
  }),
  cron: dynamic(() => import("./CronTool").then((m) => m.CronTool), { loading: Loading }),
  "http-status": dynamic(() => import("./HttpStatusTool").then((m) => m.HttpStatusTool), {
    loading: Loading,
  }),
  cidr: dynamic(() => import("./CidrTool").then((m) => m.CidrTool), { loading: Loading }),
  naming: dynamic(() => import("./NamingTool").then((m) => m.NamingTool), { loading: Loading }),
  lorem: dynamic(() => import("./LoremTool").then((m) => m.LoremTool), { loading: Loading }),

  "char-count": dynamic(() => import("./CharCountTool").then((m) => m.CharCountTool), {
    loading: Loading,
  }),
  "text-lines": dynamic(() => import("./TextLinesTool").then((m) => m.TextLinesTool), {
    loading: Loading,
  }),
  "width-punct": dynamic(() => import("./WidthPunctTool").then((m) => m.WidthPunctTool), {
    loading: Loading,
  }),
  s2t: dynamic(() => import("./S2tTool").then((m) => m.S2tTool), { loading: Loading }),
  case: dynamic(() => import("./CaseConvertTool").then((m) => m.CaseConvertTool), {
    loading: Loading,
  }),
  draw: dynamic(() => import("./RandomDrawTool").then((m) => m.RandomDrawTool), {
    loading: Loading,
  }),
  unit: dynamic(() => import("./UnitConvertTool").then((m) => m.UnitConvertTool), {
    loading: Loading,
  }),
  "date-diff": dynamic(() => import("./DateDiffTool").then((m) => m.DateDiffTool), {
    loading: Loading,
  }),

  contrast: dynamic(() => import("./ContrastTool").then((m) => m.ContrastTool), {
    loading: Loading,
  }),
  color: dynamic(() => import("./ColorConvertTool").then((m) => m.ColorConvertTool), {
    loading: Loading,
  }),
  qrcode: dynamic(() => import("./QrCodeTool").then((m) => m.QrCodeTool), { loading: Loading }),
  "img-base64": dynamic(() => import("./ImgToBase64Tool").then((m) => m.ImgToBase64Tool), {
    loading: Loading,
  }),
  "base64-img": dynamic(() => import("./Base64ToImgTool").then((m) => m.Base64ToImgTool), {
    loading: Loading,
  }),
  "img-compress": dynamic(() => import("./ImageCompressTool").then((m) => m.ImageCompressTool), {
    loading: Loading,
  }),
  "img-format": dynamic(() => import("./ImageFormatTool").then((m) => m.ImageFormatTool), {
    loading: Loading,
  }),
  "color-picker": dynamic(() => import("./ColorPickerTool").then((m) => m.ColorPickerTool), {
    loading: Loading,
  }),

  timestamp: dynamic(() => import("./TimestampTool").then((m) => m.TimestampTool), {
    loading: Loading,
  }),
  timezone: dynamic(() => import("./TimezoneTool").then((m) => m.TimezoneTool), {
    loading: Loading,
  }),
  markdown: dynamic(() => import("./MarkdownPreviewTool").then((m) => m.MarkdownPreviewTool), {
    loading: Loading,
  }),
  "password-strength": dynamic(
    () => import("./PasswordStrengthTool").then((m) => m.PasswordStrengthTool),
    { loading: Loading },
  ),
  chmod: dynamic(() => import("./ChmodTool").then((m) => m.ChmodTool), { loading: Loading }),
};
