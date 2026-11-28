import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NaoEncontrado() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl">🎵</p>
      <h1 className="text-xl font-bold">Página não encontrada</h1>
      <p className="text-suave">Esse endereço não existe ou não está mais disponível.</p>
      <Button asChild><Link href="/">Ir para o início</Link></Button>
    </main>
  );
}
