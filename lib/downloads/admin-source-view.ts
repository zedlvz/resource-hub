/** 管理端下载源视图：去掉 extractPassword 密文本身，仅返回 hasExtractPassword 布尔值。 */
export function toAdminSourceView(
  source: { extractPassword: string | null; fileSizeBytes: bigint | null } & Record<
    string,
    unknown
  >,
) {
  const { extractPassword, fileSizeBytes, ...rest } = source;
  return {
    ...rest,
    fileSizeBytes: fileSizeBytes === null ? null : Number(fileSizeBytes),
    hasExtractPassword: Boolean(extractPassword),
  };
}
