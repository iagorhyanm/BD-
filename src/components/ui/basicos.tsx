import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border border-borda bg-superficie p-4 shadow-[0_1px_2px_rgba(30,20,80,0.04)]", className)} {...p} />;
}

const cores = {
  neutro: "bg-fundo text-suave border-borda",
  primario: "bg-primaria/10 text-primaria border-primaria/20",
  sucesso: "bg-sucesso/10 text-sucesso border-sucesso/20",
  perigo: "bg-perigo/10 text-perigo border-perigo/20",
  aviso: "bg-destaque/15 text-aviso border-destaque/30",
};
export function Badge({ cor = "neutro", className, ...p }: React.HTMLAttributes<HTMLSpanElement> & { cor?: keyof typeof cores }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold", cores[cor], className)} {...p} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-borda/60", className)} />;
}

export function Vazio({ icone, titulo, texto, acao }: { icone?: React.ReactNode; titulo: string; texto?: string; acao?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-borda bg-superficie/60 px-6 py-10 text-center">
      {icone && <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-primaria/10 text-primaria [&_svg]:size-7">{icone}</div>}
      <p className="text-base font-semibold">{titulo}</p>
      {texto && <p className="mt-1 max-w-sm text-sm text-suave">{texto}</p>}
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  );
}

export function Titulo({ titulo, subtitulo, acoes }: { titulo: string; subtitulo?: React.ReactNode; acoes?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{titulo}</h1>
        {subtitulo && <p className="mt-0.5 text-sm text-suave">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  );
}

export function Avatar({ src, nome, className }: { src?: string | null; nome: string; className?: string }) {
  const iniciais = nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return src ? (
    <img src={src} alt={`Foto de ${nome}`} loading="lazy" className={cn("size-12 shrink-0 rounded-full bg-borda object-cover", className)} />
  ) : (
    <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-full bg-primaria/10 font-bold text-primaria", className)}>{iniciais}</div>
  );
}
