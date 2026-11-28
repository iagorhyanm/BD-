import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const botaoVariantes = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variante: {
        primario: "bg-primaria text-primaria-texto hover:brightness-110 active:brightness-95 shadow-sm",
        secundario: "bg-superficie text-texto border border-borda hover:bg-fundo",
        suave: "bg-primaria/10 text-primaria hover:bg-primaria/15",
        fantasma: "text-texto hover:bg-primaria/8",
        perigo: "bg-perigo text-white hover:brightness-110",
        destaque: "bg-destaque text-destaque-texto hover:brightness-105",
        whatsapp: "bg-[#1f8f4e] text-white hover:brightness-110",
      },
      tamanho: {
        md: "h-11 px-4 text-[15px]",
        sm: "h-11 sm:h-9 px-3 text-sm",
        lg: "h-12 px-6 text-base",
        icone: "h-11 w-11",
      },
    },
    defaultVariants: { variante: "primario", tamanho: "md" },
  },
);

export interface BotaoProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof botaoVariantes> {
  asChild?: boolean;
  carregando?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, BotaoProps>(
  ({ className, variante, tamanho, asChild, carregando, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot.Root : "button";
    return (
      <Comp ref={ref} className={cn(botaoVariantes({ variante, tamanho }), className)} disabled={disabled || carregando} {...props}>
        {asChild ? (
          children
        ) : (
          <>
            {carregando && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
            {children}
          </>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";
