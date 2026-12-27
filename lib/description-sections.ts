export type DescPart = { heading: string | null; text: string };

export type DescriptionGroups = {
  what: DescPart[];
  how: DescPart[];
  maintenance: DescPart[];
};

const CHAPTER_TITLES = new Set(["它是什么", "怎么用起来", "维护状态", "维护信息"]);

function classifyHeading(heading: string | null, body: string): keyof DescriptionGroups {
  if (!heading) {
    return /^(GitHub|Gitee)\s*精选编号/.test(body) || /编号[：:]/.test(body)
      ? "maintenance"
      : "what";
  }
  if (/^(它是什么|简介|概述|项目简介|工具简介)$/.test(heading)) return "what";
  if (/^(怎么用起来|使用步骤|快速上手)$/.test(heading)) return "how";
  if (
    heading.includes("维护") ||
    /^(官方与源码入口|教程与官方入口|更新日志|版权与授权)$/.test(heading)
  ) {
    return "maintenance";
  }
  if (/环境|安装|接入|上手|配置|使用|怎么|准备|注意|卸载/.test(heading)) return "how";
  return "what";
}

/**
 * 将详情描述拆为「它是什么 / 怎么用起来 / 维护信息」三组结构化段落。
 * 兼容种子数据的纯文本、L1 的 [L1 ...] 前缀与 【适用环境与准备】【安装 / 接入步骤】等真实小标题；
 * 只剥离章节眉标文字；正文中的可点直达链接由 ResourceDetailSections / RichLines 渲染。
 */
export function splitDescription(description: string): DescriptionGroups {
  const groups: DescriptionGroups = { what: [], how: [], maintenance: [] };

  for (const rawBlock of description.split(/\n{2,}/)) {
    const block = rawBlock.trim();
    if (!block) continue;

    let heading: string | null = null;
    let text = block;
    const bracketMatch = block.match(/^【([^】]+)】\s*([\s\S]*)$/);
    if (bracketMatch) {
      heading = bracketMatch[1].trim();
      text = bracketMatch[2].trim();
    }

    text = text.replace(/^\[L1[^\]]*\]\s*/, "").trim();
    if (!text) continue;

    const key = classifyHeading(heading, text);
    const subheading = heading && CHAPTER_TITLES.has(heading) ? null : heading;
    groups[key].push({ heading: subheading, text });
  }

  return groups;
}
