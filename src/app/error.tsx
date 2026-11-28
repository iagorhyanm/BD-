"use client";
import { Button } from "@/components/ui/button";

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-bold">Algo deu errado</h1>
      <p className="text-suave">Confira sua internet e tente de novo.</p>
      <Button onClick={reset}>Tentar de novo</Button>
    </main>
  );
}
