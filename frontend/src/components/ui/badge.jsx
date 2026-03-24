import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border",
  {
    variants: {
      variant: {
        default: "bg-slate-900 text-white border-transparent",
        secondary: "bg-slate-100 text-slate-700 border-slate-200",
        active: "bg-green-100 text-green-800 border-green-200",
        damaged: "bg-red-100 text-red-800 border-red-200",
        lost: "bg-rose-100 text-rose-900 border-rose-200",
        maintenance: "bg-blue-100 text-blue-800 border-blue-200",
        idle: "bg-amber-100 text-amber-800 border-amber-200",
        paused: "bg-yellow-100 text-yellow-800 border-yellow-200",
        completed: "bg-slate-100 text-slate-600 border-slate-200",
        morning: "bg-orange-100 text-orange-800 border-orange-200",
        night: "bg-indigo-100 text-indigo-800 border-indigo-200",
        outline: "border border-slate-200 text-slate-700 bg-transparent",
        destructive: "bg-red-100 text-red-700 border-red-200",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

const Badge = React.forwardRef(({ className, variant, ...props }, ref) => (
  <div ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />
));
Badge.displayName = "Badge";

export { Badge, badgeVariants };
