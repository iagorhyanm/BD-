"use client";
import { Tabs } from "radix-ui";
import { cn } from "@/lib/utils";

export const Abas = Tabs.Root;
export const AbaConteudo = Tabs.Content;
export function ListaAbas({ itens, className }: { itens: { valor: string; rotulo: React.ReactNode }[]; className?: string }) {
  return (
    <Tabs.List className={cn("mb-4 flex gap-1 rounded-2xl bg-borda/50 p-1", className)}>
      {itens.map((i) => (
        <Tabs.Trigger
          key={i.valor}
          value={i.valor}
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-suave data-[state=active]:bg-superficie data-[state=active]:text-texto data-[state=active]:shadow-sm"
        >
          {i.rotulo}
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
}
