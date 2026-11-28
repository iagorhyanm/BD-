import { tema } from "@/theme.config";

export default function LayoutPublico({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--primaria)_14%,transparent),transparent_60%)] px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <img src={tema.logo} alt="" width={48} height={48} className="size-12 rounded-2xl" />
        <div>
          <p className="text-xl font-extrabold leading-tight">{tema.nome}</p>
          <p className="text-sm text-suave">{tema.subtitulo}</p>
        </div>
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
