import type { Metadata } from "next";

import { LegalArticle, LegalSection } from "@/components/legal/LegalArticle";

export const metadata: Metadata = {
  title: "版权与侵权投诉指引 · 资源收录站",
};

export default function CopyrightPage() {
  return (
    <LegalArticle
      title="版权与侵权投诉指引（DMCA 风格）"
      summary="本站为个人非商业性质的第三方资源索引站点，仅展示外链与简介，不托管安装包。本指引为通用模板，正式上线前请结合实际情况核对；本文不构成法律意见。"
      meta={[
        { label: "站名", value: "资源收录站" },
        { label: "联系邮箱", value: "2151053518@qq.com" },
        { label: "生效日期", value: "____ 年 ____ 月 ____ 日" },
      ]}
    >
      <LegalSection title="1. 受理范围">
        <p>
          如果你认为本站收录的某条资源信息（名称、简介、外链或标识）侵犯了你的版权、商标或其他合法权益，可按本指引提交投诉。本站核实后将及时采取下架、更正或断开链接等处理。
        </p>
      </LegalSection>

      <LegalSection title="2. 有效投诉需包含的信息">
        <p>请向投诉邮箱发送书面通知，并尽量提供以下内容：</p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong>权利人身份</strong>：姓名 /
            主体名称、联系方式（邮箱、电话）；如由代理人代办，需提供授权证明。
          </li>
          <li>
            <strong>权属证明</strong>
            ：能证明你对被侵权内容享有权利的材料，如版权登记证书、商标注册证、原创发布链接或授权文件。
          </li>
          <li>
            <strong>被投诉内容定位</strong>：
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              <li>站内被投诉资源的标题与详情页链接；</li>
              <li>对应外部官网链接；</li>
              <li>指出具体侵权部分（名称、简介、图标、外链等）。</li>
            </ul>
          </li>
          <li>
            <strong>侵权说明</strong>：说明侵权理由，以及你主张的权利类型。
          </li>
          <li>
            <strong>真实性声明</strong>：
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              <li>你善意相信被投诉内容的使用未经权利人、代理人或法律许可；</li>
              <li>通知信息真实、准确，你有权代表权利人提出投诉；</li>
              <li>如提供虚假陈述，愿承担相应责任。</li>
            </ul>
          </li>
          <li>
            <strong>签名</strong>：权利人或授权代理人的电子签名 / 手写签名扫描件。
          </li>
        </ol>
      </LegalSection>

      <LegalSection title="3. 处理流程">
        <p>3.1 收到完整投诉后，本站将在合理期限内核实；必要时先行下架争议内容，再完成核查。</p>
        <p>3.2 核实成立的，将移除或更正相关收录，并回复投诉人处理结果。</p>
        <p>3.3 若投诉材料不完整，本站会联系补充信息；未补齐前可能暂不处理。</p>
      </LegalSection>

      <LegalSection title="4. 反通知（被投诉方）">
        <p>
          如被下架内容的提交者或权利人认为移除属于误判，可提交反通知，包括：内容定位、恢复理由、联系方式、不侵权声明及签名。本站收到有效反通知后，可在核实后恢复内容，并将反通知转达原投诉方。
        </p>
      </LegalSection>

      <LegalSection title="5. 重复侵权">
        <p>对多次提交侵权内容或反复投诉不成立的账号，本站可采取限制提交、封禁等措施。</p>
      </LegalSection>

      <LegalSection title="6. 注意事项">
        <p>6.1 本站不替代司法或行政裁决；投诉人应确保主张合法有据，恶意投诉需承担相应责任。</p>
        <p>6.2 涉及商标、肖像、隐私等非版权权益的，可参照本指引提供相应证明材料。</p>
        <p>6.3 投诉邮箱：2151053518@qq.com</p>
      </LegalSection>
    </LegalArticle>
  );
}
