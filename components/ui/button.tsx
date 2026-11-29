import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/*
  Кнопки. Правило просте: колір і тінь міняються, геометрія — ні.
  Жодних transform/scale на hover: текст мусить лишатися різким.
*/
const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-bold",
    "transition-[background-color,border-color,color,box-shadow] duration-150 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(10,26,48,0.22)] hover:bg-accent hover:shadow-[0_2px_10px_-4px_rgba(26,73,201,0.55)]",
        secondary: "bg-secondary text-secondary-foreground hover:bg-muted",
        outline:
          "border border-[color:var(--input)] bg-card text-ink hover:border-primary hover:bg-paper",
        ghost: "text-ink-soft hover:bg-secondary/70 hover:text-ink",
        destructive: "bg-destructive text-destructive-foreground hover:bg-danger",
        link: "h-auto p-0 text-primary underline-offset-4 hover:underline",
        paper:
          "border border-border bg-card text-ink shadow-soft hover:border-[color:var(--input)] hover:shadow-lift",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 rounded-md px-3 text-xs",
        lg: "h-12 rounded-lg px-6 text-[15px]",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
