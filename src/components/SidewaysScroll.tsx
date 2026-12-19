import { useEffect, useRef, useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Holds what may be wider than the screen. Only when it really is, the keyboard can reach it to scroll. */
export function SidewaysScroll({ className, children, ...props }: ComponentProps<"div">) {
  const box = useRef<HTMLDivElement>(null);
  const [wider, setWider] = useState(false);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => setWider(node.scrollWidth > node.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={box}
      tabIndex={wider ? 0 : undefined}
      className={cn(
        "scroll-hint focus-visible:ring-ring relative w-full overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-inset",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
