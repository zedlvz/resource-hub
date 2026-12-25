"use client";

import { useEffect, useState } from "react";

import Noise from "@/components/effects/Noise/Noise";

/** 首页与资源列表页共用的轻量颗粒叠层（不拦截点击，移动端降低刷新率与颗粒密度）。 */
export function PageNoise() {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <Noise
      fixed
      opacity={0.05}
      size={mobile ? 1.35 : 1}
      fps={mobile ? 6 : 12}
      blendMode="screen"
      colored={false}
      dust={0}
      scratches={0}
      scanlines={0}
      flicker={0}
      zIndex={15}
    />
  );
}
