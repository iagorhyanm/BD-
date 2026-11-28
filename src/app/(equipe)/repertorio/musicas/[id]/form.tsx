"use client";
import { useRouter } from "next/navigation";
import { Archive, ExternalLink } from "lucide-react";
import { Formulario, BotaoEnviar, BotaoConfirmar } from "@/components/acao";
import { Campo, Input, Select, Textarea } from "@/components/ui/campos";
import { Card } from "@/components/ui/basicos";
import { Button } from "@/components/ui/button";
import { MOMENTO_ROTULO } from "@/lib/rotulos";
import { acaoArquivarMusica, acaoSalvarMusica } from "../../acoes";

type M = { id: string; titulo: string; artista: string | null; tom: string | null; bpm: number | null; momento: keyof typeof MOMENTO_ROTULO | null; linkCifra: string | null; linkAudio: string | null; observacoes: string | null; quem: string | null };

export function FormMusica({ m }: { m: M | null }) {
  const router = useRouter();
  return (
    <div className="space-y-4">
      {m && (m.linkCifra || m.linkAudio) && (
        <div className="flex flex-wrap gap-2">
          {m.linkCifra && <Button asChild variante="secundario"><a href={m.linkCifra} target="_blank" rel="noopener"><ExternalLink /> Abrir cifra</a></Button>}
          {m.linkAudio && <Button asChild variante="secundario"><a href={m.linkAudio} target="_blank" rel="noopener"><ExternalLink /> Ouvir</a></Button>}
        </div>
      )}
      <Card>
        <Formulario acao={(fd) => acaoSalvarMusica(m?.id ?? null, fd)} sucesso="Música salva." depois={() => { router.push("/repertorio"); router.refresh(); }} className="space-y-4">
          {({ pendente }) => (
            <>
              <Campo rotulo="Título" obrigatorio htmlFor="mu-titulo">
                <Input id="mu-titulo" name="titulo" defaultValue={m?.titulo} required />
              </Campo>
              <Campo rotulo="Artista" htmlFor="mu-artista">
                <Input id="mu-artista" name="artista" defaultValue={m?.artista ?? ""} />
              </Campo>
              <div className="grid grid-cols-3 gap-3">
                <Campo rotulo="Tom" htmlFor="mu-tom">
                  <Input id="mu-tom" name="tom" defaultValue={m?.tom ?? ""} placeholder="G" maxLength={8} />
                </Campo>
                <Campo rotulo="BPM" htmlFor="mu-bpm">
                  <Input id="mu-bpm" name="bpm" type="number" inputMode="numeric" defaultValue={m?.bpm ?? ""} />
                </Campo>
                <Campo rotulo="Momento" htmlFor="mu-mom">
                  <Select id="mu-mom" name="momento" defaultValue={m?.momento ?? ""}>
                    <option value="">—</option>
                    {Object.entries(MOMENTO_ROTULO).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                  </Select>
                </Campo>
              </div>
              <Campo rotulo="Link da cifra" htmlFor="mu-cifra">
                <Input id="mu-cifra" name="linkCifra" type="url" defaultValue={m?.linkCifra ?? ""} placeholder="https://www.cifraclub.com.br/…" />
              </Campo>
              <Campo rotulo="Link do YouTube ou Spotify" htmlFor="mu-audio">
                <Input id="mu-audio" name="linkAudio" type="url" defaultValue={m?.linkAudio ?? ""} />
              </Campo>
              <Campo rotulo="Quem canta / toca" htmlFor="mu-quem">
                <Input id="mu-quem" name="quem" defaultValue={m?.quem ?? ""} placeholder="Ex.: Maria (voz), João (violão)" />
              </Campo>
              <Campo rotulo="Observações" htmlFor="mu-obs">
                <Textarea id="mu-obs" name="observacoes" defaultValue={m?.observacoes ?? ""} rows={3} />
              </Campo>
              <BotaoEnviar pendente={pendente}>Salvar</BotaoEnviar>
            </>
          )}
        </Formulario>
      </Card>
      {m && (
        <BotaoConfirmar variante="fantasma" className="text-perigo" titulo="Arquivar esta música?" descricao="Ela sai da biblioteca, mas continua nos setlists antigos." confirmar="Arquivar" acao={() => acaoArquivarMusica(m.id)} sucesso="Música arquivada." depois={() => router.push("/repertorio")}>
          <Archive /> Arquivar música
        </BotaoConfirmar>
      )}
    </div>
  );
}
