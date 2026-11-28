import * as React from "react";
import { cn } from "@/lib/utils";

const base =
  "w-full rounded-xl border border-borda bg-superficie px-3.5 text-texto placeholder:text-suave/70 focus:border-primaria focus:outline-none focus:ring-3 focus:ring-primaria/20 disabled:opacity-60";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(base, "h-12", className)} {...p} />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(base, "min-h-24 py-3", className)} {...p} />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...p }, ref) => (
  <select ref={ref} className={cn(base, "h-12 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 20 20%22 fill=%22%235E5873%22><path d=%22M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z%22/></svg>')] bg-[length:20px] bg-[right_12px_center] bg-no-repeat pr-10", className)} {...p} />
));
Select.displayName = "Select";

export function Campo({
  rotulo,
  ajuda,
  erro,
  obrigatorio,
  children,
  className,
  htmlFor,
}: {
  rotulo: React.ReactNode;
  ajuda?: React.ReactNode;
  erro?: string | null;
  obrigatorio?: boolean;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-[15px] font-semibold text-texto">
        {rotulo}
        {obrigatorio && <span className="text-perigo"> *</span>}
      </label>
      {ajuda && <p className="text-sm text-suave">{ajuda}</p>}
      {children}
      {erro && (
        <p className="text-sm font-medium text-perigo" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}

export function Caixa({
  rotulo,
  className,
  ...p
}: React.InputHTMLAttributes<HTMLInputElement> & { rotulo: React.ReactNode }) {
  return (
    <label className={cn("flex min-h-11 cursor-pointer items-start gap-3 rounded-xl py-2", className)}>
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--primaria)]" {...p} />
      <span className="text-[15px] leading-snug">{rotulo}</span>
    </label>
  );
}
