"use client";

import { useBackgroundEnabled } from "@/components/effects/background-support";
import { Switch } from "@/components/ui/switch";

/** 首页不抢眼的背景动效开关入口。 */
export function BackgroundToggle() {
  const { enabled, setEnabled } = useBackgroundEnabled();
  return (
    <Switch
      checked={enabled}
      onChange={setEnabled}
      label="背景动效"
      ariaLabel="背景动效开关"
      className="shrink-0 [&>button]:focus-visible:ring-offset-dusk-bg [&>label]:text-dusk-muted"
    />
  );
}
