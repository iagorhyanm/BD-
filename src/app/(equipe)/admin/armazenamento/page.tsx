import { HardDrive } from "lucide-react";
import { contextoEdg } from "@/server/pagina";
import { resumoArmazenamento } from "@/server/dados/uploads";
import { Card } from "@/components/ui/basicos";
import { formatarBytes } from "@/lib/utils";
import { BotaoLimpar } from "./limpar";

export const metadata = { title: "Armazenamento" };

export default async function PaginaArmazenamento() {
  const { ator } = await contextoEdg();
  const r = await resumoArmazenamento(ator);
  const selfies = r.porTipo.filter((p) => p.tipo === "foto" && p.dono === "inscricao");
  const videos = r.porTipo.filter((p) => p.tipo === "video" && p.dono === "inscricao");
  const soma = (l: typeof r.porTipo) => ({ n: l.reduce((s, x) => s + x.n, 0), bytes: l.reduce((s, x) => s + x.bytes, 0) });
  const linhas = [
    { rotulo: "Selfies e fotos das inscrições", ...soma(selfies) },
    { rotulo: "Vídeos das inscrições", ...soma(videos) },
    { rotulo: "Fotos de equipamentos", n: r.pastas.equipamentos.arquivos, bytes: r.pastas.equipamentos.bytes },
    { rotulo: "Capas de formulários", n: r.pastas.formularios.arquivos, bytes: r.pastas.formularios.bytes },
    { rotulo: "Envios incompletos (temporários)", n: r.pastas.tmp.arquivos, bytes: r.pastas.tmp.bytes },
  ];
  const total = r.pastas.inscricoes.bytes + r.pastas.equipamentos.bytes + r.pastas.formularios.bytes + r.pastas.tmp.bytes;
  return (
    <div className="space-y-4">
      <Card className="flex items-center gap-4">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primaria/10 text-primaria">
          <HardDrive />
        </div>
        <div>
          <p className="text-sm text-suave">Total na pasta de uploads</p>
          <p className="text-2xl font-bold">{formatarBytes(total)}</p>
        </div>
      </Card>
      <div className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-superficie">
        {linhas.map((l) => (
          <div key={l.rotulo} className="flex min-h-14 items-center justify-between gap-3 px-4">
            <span>{l.rotulo}</span>
            <span className="text-right text-sm">
              <b>{formatarBytes(l.bytes)}</b> <span className="text-suave">· {l.n} arquivo(s)</span>
            </span>
          </div>
        ))}
      </div>
      <Card>
        <p className="font-semibold">Arquivos órfãos</p>
        <p className="mb-3 text-sm text-suave">
          Selfies e vídeos de quem começou a inscrição e não terminou há mais de 1 dia: <b>{r.orfaos.quantidade}</b> arquivo(s), {formatarBytes(r.orfaos.bytes)}.
        </p>
        <BotaoLimpar desabilitado={r.orfaos.quantidade === 0} />
      </Card>
    </div>
  );
}
