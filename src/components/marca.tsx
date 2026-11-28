import { tema } from "@/theme.config";
import { cn } from "@/lib/utils";

/** Faixa de quatro cores da identidade da Bandinha. */
export function Faixa({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-1.5 w-full overflow-hidden", className)} aria-hidden>
      {tema.faixa.map((c) => (
        <span key={c} className="flex-1" style={{ background: c }} />
      ))}
    </div>
  );
}

/** Logo completa (violão + BANDINHA). */
export function Marca({ className }: { className?: string }) {
  return <img src={tema.logoCompleto} alt={`${tema.nome} · ${tema.subtitulo}`} className={cn("h-8 w-auto", className)} />;
}
