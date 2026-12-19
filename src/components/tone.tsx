import type { LucideIcon } from "lucide-react";

import type { Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";

const TILE: Record<Tone, string> = {
  navy: "bg-navy-soft text-navy-ink",
  green: "bg-green-soft text-green-ink",
  gold: "bg-gold-soft text-gold-ink",
  red: "bg-red-soft text-red-ink",
};

export function ToneIcon({ icon: Icon, tone = "navy", className }: { icon: LucideIcon; tone?: Tone; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-[1.125rem]",
        TILE[tone],
        className,
      )}
    >
      <Icon />
    </span>
  );
}
