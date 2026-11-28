"use client";
import * as React from "react";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialogo = D.Root;
export const DialogoGatilho = D.Trigger;
export const DialogoFechar = D.Close;

export function DialogoConteudo({
  titulo,
  descricao,
  children,
  className,
}: {
  titulo: string;
  descricao?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] data-[state=open]:animate-in" />
      <D.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-superficie p-5 pb-8 shadow-xl sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:pb-5",
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <D.Title className="text-lg font-bold">{titulo}</D.Title>
            {descricao ? <D.Description className="mt-1 text-sm text-suave">{descricao}</D.Description> : <D.Description className="sr-only">{titulo}</D.Description>}
          </div>
          <D.Close className="-m-2 flex size-11 items-center justify-center rounded-full text-suave hover:bg-fundo" aria-label="Fechar">
            <X className="size-5" />
          </D.Close>
        </div>
        {children}
      </D.Content>
    </D.Portal>
  );
}
