import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarClock, Lock } from "lucide-react";
import { formularioPublico, carimboInicio } from "@/server/dados/formularios-publico";
import { fmt } from "@/lib/tempo";
import { tema } from "@/theme.config";
import { Marca, Faixa } from "@/components/marca";
import { FormInscricao } from "./form";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = await formularioPublico((await params).slug);
  return { title: f?.titulo ?? "Inscrição", description: "Inscrição para a Bandinha do EJC Marabá", robots: { index: false } };
}

export default async function PaginaInscricao({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = await formularioPublico(slug);
  if (!f) notFound();
  return (
    <main className="min-h-dvh bg-fundo pb-16">
      <div className="mx-auto max-w-xl">
        {f.temCapa ? (
          <img src={`/capa/${f.id}`} alt="" className="aspect-[16/7] w-full object-cover sm:mt-4 sm:rounded-3xl" />
        ) : (
          <div className="relative h-28 overflow-hidden bg-primaria sm:mt-4 sm:rounded-3xl">
            <Faixa className="absolute inset-x-0 bottom-0 h-2" />
          </div>
        )}
        <div className="relative -mt-10 px-4">
          <div className="rounded-3xl border border-borda bg-superficie p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <Marca className="h-7" />
              <span className="text-xs font-semibold text-suave">{tema.subtitulo}</span>
            </div>
            <h1 className="text-2xl font-extrabold leading-tight">{f.titulo}</h1>
            {f.descricao && <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-suave">{f.descricao}</p>}
          </div>
        </div>
        <div className="px-4 pt-4">
          {f.estado === "aberto" ? (
            <FormInscricao
              slug={f.slug}
              carimbo={carimboInicio(f.id)}
              perguntas={f.perguntas}
              textoConsentimento={f.textoConsentimento}
              mensagemConfirmacao={f.mensagemConfirmacao}
            />
          ) : (
            <div className="rounded-3xl border border-borda bg-superficie p-6 text-center">
              <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-primaria/10 text-primaria">
                {f.estado === "em_breve" ? <CalendarClock /> : <Lock />}
              </div>
              <p className="text-lg font-bold">
                {f.estado === "em_breve" ? "As inscrições ainda não abriram" : f.estado === "lotado" ? "As vagas de inscrição acabaram" : "As inscrições estão encerradas"}
              </p>
              <p className="mt-1 text-suave">
                {f.estado === "em_breve" && f.abreEm ? `Abrem em ${fmt(f.abreEm, "dd/MM 'às' HH:mm")}.` : "Fique de olho nas redes do EJC Marabá para as próximas oportunidades. 💛"}
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
