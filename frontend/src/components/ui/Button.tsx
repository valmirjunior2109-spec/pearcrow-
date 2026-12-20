import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "md" | "lg";

/* Botões com 44 px de altura (alvo de toque confortável), texto de alto contraste
   e o anel de foco global (globals.css). O estado de carregamento não depende só da cor. */
const base =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full border font-semibold no-underline transition-[color,background-color,border-color,box-shadow,transform] duration-150 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

/* 2026-12-20: botões em pílula; o principal é verde-pera claro com texto tinta (9.6:1), igual nos dois temas */
const variants: Record<ButtonVariant, string> = {
  primary:
    "border-transparent bg-pear text-on-pear shadow-card hover:bg-pear-hover hover:text-on-pear hover:shadow-raised active:scale-[0.98] motion-reduce:transform-none",
  // o secundário: contorno fino (3:1), fundo do cartão e texto do tema
  secondary: "border-line-strong bg-card text-ink shadow-card hover:bg-surface hover:text-ink active:scale-[0.98] motion-reduce:transform-none",
  ghost: "border-transparent bg-transparent text-accent hover:bg-accent-soft hover:text-accent-hover",
};

const sizes: Record<ButtonSize, string> = {
  md: "min-h-11 px-6 text-[15px]",
  lg: "min-h-14 px-8 text-base",
};

/** Para <a> e <Link> com cara de botão. */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string {
  return cn(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}
