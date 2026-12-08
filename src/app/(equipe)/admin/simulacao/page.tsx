import { contextoEdg } from "@/server/pagina";
import { edicaoAtual } from "@/server/edicao-atual";
import { listarFormularios, perguntasDosFormularios } from "@/server/dados/formularios";
import { contarSimulacao } from "@/server/dados/simulacao";
import { Vazio } from "@/components/ui/basicos";
import { Importador } from "./importador";

export const metadata = { title: "Simulação" };

export default async function PaginaSimulacao() {
  const { ator } = await contextoEdg();
  const edicao = await edicaoAtual();
  if (!edicao) return <Vazio titulo="Crie uma edição primeiro" />;
  const forms = await listarFormularios(ator, edicao.id);
  if (!forms.length) return <Vazio titulo="Nenhum formulário nesta edição" texto="Crie um formulário em Inscrições para poder simular." />;
  const perguntas = await perguntasDosFormularios(ator, forms.map((f) => f.id));
  const simuladas = Object.fromEntries(await Promise.all(forms.map(async (f) => [f.id, await contarSimulacao(ator, f.id)] as const)));
  return (
    <Importador
      formularios={forms.map((f) => ({
        id: f.id,
        titulo: f.titulo,
        total: Number(f.total),
        simuladas: simuladas[f.id] ?? 0,
        perguntas: perguntas.filter((p) => p.formularioId === f.id).map((p) => ({ id: p.id, tipo: p.tipo, titulo: p.titulo })),
      }))}
    />
  );
}
