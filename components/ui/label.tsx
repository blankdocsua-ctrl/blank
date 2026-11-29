import * as React from "react";
import { cn } from "@/lib/utils";

const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn("text-[13.5px] font-bold leading-5 tracking-[-0.01em] text-ink", className)}
      {...props}
    />
  ),
);
Label.displayName = "Label";

export { Label };
