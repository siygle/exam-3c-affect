import type { ButtonHTMLAttributes } from "react";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400";
const variants = {
  default: "bg-slate-900 text-white shadow hover:bg-slate-800",
  outline: "border border-slate-200 bg-white shadow-sm hover:bg-slate-50 text-slate-900",
} as const;

type Variant = keyof typeof variants;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

// 當呼叫端在 className 自行指定了背景／文字色時，移除 variant 內衝突的預設值，
// 否則 Tailwind 會依 CSS 產生順序（非 class 字串順序）決定勝負，可能變成白底白字。
// 與 Card 的處理方式一致。
function resolveVariant(variant: Variant, className: string): string {
  const hasBg = /(^|\s)bg-/.test(className);
  const hasText = /(^|\s)text-/.test(className);
  if (!hasBg && !hasText) return variants[variant];
  return (variants[variant] || variants.default)
    .split(" ")
    .filter((c) => {
      if (hasBg && (c.startsWith("bg-") || c.startsWith("hover:bg-"))) return false;
      if (hasText && c.startsWith("text-")) return false;
      return true;
    })
    .join(" ");
}

export function Button({
  className = "",
  variant = "default",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${base} ${resolveVariant(variant, className)} h-10 px-4 py-2 ${className}`}
      {...props}
    />
  );
}
