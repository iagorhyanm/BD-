import { Faixa, Marca } from "@/components/marca";

export default function LayoutPublico({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center bg-fundo px-4 py-10">
      <Faixa className="absolute inset-x-0 top-0" />
      <div className="mb-8 w-full max-w-sm">
        <Marca className="mx-auto h-12" />
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
