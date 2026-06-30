import { type HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

const variants = {
  default: "bg-slate-100 text-slate-700",
  normal: "bg-emerald-50 text-emerald-700",
  low: "bg-amber-50 text-amber-700",
  critical: "bg-rose-50 text-rose-700",
  purple: "bg-aashray-50 text-aashray",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof variants }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", variants[variant], className)}
      {...props}
    />
  );
}
