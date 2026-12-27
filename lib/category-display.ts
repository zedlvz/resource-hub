/** 纯前端分类显示名映射（不修改数据库 name） */
export const CATEGORY_DISPLAY_NAMES: Record<string, string> = {
  "doubao-plugins": "插件",
  "doubao-skills": "Skill",
};

export function displayCategoryName(slug: string | undefined | null, fallback: string): string {
  if (!slug) return fallback;
  return CATEGORY_DISPLAY_NAMES[slug] ?? fallback;
}
