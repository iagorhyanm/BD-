/**
 * Gera inscrições DE TESTE a partir de uma planilha (.xlsx) e de selfies num .zip,
 * usando um link do YouTube como vídeo. Serve para testar o fluxo de aprovação.
 *
 *   npm run seed:inscricoes -- --planilha pessoas.xlsx --zip selfies.zip --formulario <slug> [--youtube URL]
 *
 * Colunas reconhecidas na 1ª linha (sem diferenciar maiúsculas/acentos):
 *   nome | nascimento (dd/mm/aaaa ou data) | telefone | sexo (M/F) | cidade | ja_trabalhou (sim/não) | equipe | ano | foto
 * "foto" é o nome do arquivo dentro do zip. Sem essa coluna, as fotos do zip são usadas na ordem.
 *
 * Em produção só roda com --producao (e só se você pediu).
 */
import "./carregar-env";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { eq } from "drizzle-orm";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { db, pool, schema } from "../src/server/db";
import { novoId } from "../src/lib/ids";
import { normalizarTelefone } from "../src/lib/telefone";
import { validarLinkVideo } from "../src/lib/video-link";
import { detectarTipo, garantirPasta, nomeAleatorio, absoluto } from "../src/server/arquivos/armazenamento";

const { values } = parseArgs({
  options: {
    planilha: { type: "string" },
    zip: { type: "string" },
    formulario: { type: "string" },
    youtube: { type: "string", default: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
    producao: { type: "boolean", default: false },
  },
});

const ehProducao = process.env.NODE_ENV === "production" || (process.env.APP_URL ?? "").startsWith("https://");
if (ehProducao && !values.producao) {
  console.error("Isto parece ser PRODUÇÃO. Só rode aqui se foi pedido, usando --producao.");
  process.exit(1);
}
if (!values.planilha || !values.zip || !values.formulario) {
  console.error("Uso: npm run seed:inscricoes -- --planilha pessoas.xlsx --zip selfies.zip --formulario <slug>");
  process.exit(1);
}
const video = validarLinkVideo(values.youtube!);
if (!video) throw new Error("Link do YouTube inválido.");

const [form] = await db().select().from(schema.formularios).where(eq(schema.formularios.slug, values.formulario));
if (!form) throw new Error(`Formulário "${values.formulario}" não encontrado.`);

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(values.planilha);
const ws = wb.worksheets[0];
const cab: Record<string, number> = {};
ws.getRow(1).eachCell((c, i) => (cab[norm(String(c.value ?? ""))] = i));
const col = (...nomes: string[]) => nomes.map(norm).map((n) => cab[n]).find(Boolean);
const C = {
  nome: col("nome", "nomecompleto"),
  nasc: col("nascimento", "datadenascimento", "datanascimento"),
  tel: col("telefone", "whatsapp", "celular"),
  sexo: col("sexo"),
  cidade: col("cidade"),
  ejc: col("jatrabalhou", "jatrabalhounoejc", "ejc"),
  equipe: col("equipe"),
  ano: col("ano"),
  foto: col("foto", "selfie", "arquivo"),
};
if (!C.nome) throw new Error("A planilha precisa de uma coluna 'nome'.");

const zip = await JSZip.loadAsync(fs.readFileSync(values.zip));
const fotos = Object.values(zip.files).filter((f) => !f.dir && /\.(jpe?g|png|webp|heic)$/i.test(f.name) && !f.name.startsWith("__MACOSX"));
fotos.sort((a, b) => a.name.localeCompare(b.name));

function texto(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object" && "text" in v) return String(v.text);
  return String(v).trim();
}
function data(v: ExcelJS.CellValue): string | null {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = texto(v);
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

await garantirPasta("inscricoes");
let criadas = 0, puladas = 0, i = 0;
for (let r = 2; r <= ws.rowCount; r++) {
  const row = ws.getRow(r);
  const nome = texto(row.getCell(C.nome).value);
  if (!nome) continue;
  const tel = normalizarTelefone(C.tel ? texto(row.getCell(C.tel).value) : "") ?? `9499${String(1000000 + r).slice(-7)}`;
  const nasc = (C.nasc && data(row.getCell(C.nasc).value)) || "2002-01-01";
  const sexoBruto = C.sexo ? texto(row.getCell(C.sexo).value).toUpperCase() : "";
  const sexo: "M" | "F" = sexoBruto.startsWith("F") ? "F" : "M";
  const nomeFoto = C.foto ? texto(row.getCell(C.foto).value) : "";
  const arqZip = nomeFoto ? fotos.find((f) => path.basename(f.name) === nomeFoto) : fotos[i % Math.max(1, fotos.length)];
  i++;
  if (!arqZip) {
    console.warn(`Linha ${r}: foto não encontrada no zip (${nomeFoto || "sem foto"}). Pulando.`);
    puladas++;
    continue;
  }
  const buf = await arqZip.async("nodebuffer");
  const tipo = detectarTipo(buf);
  if (!tipo || tipo.tipo !== "foto") {
    console.warn(`Linha ${r}: ${arqZip.name} não é uma imagem válida. Pulando.`);
    puladas++;
    continue;
  }
  const rel = `inscricoes/${nomeAleatorio(tipo.ext)}`;
  const inscricaoId = novoId();
  const arquivoId = novoId();
  try {
    fs.writeFileSync(absoluto(rel), buf);
    await db().transaction(async (tx) => {
      await tx.insert(schema.arquivos).values({ id: arquivoId, caminho: rel, tipo: "foto", mime: tipo.mime, tamanho: buf.length, concluido: true, donoTipo: "inscricao", donoId: inscricaoId, formularioId: form.id });
      const ejc = C.ejc ? /^s/i.test(texto(row.getCell(C.ejc).value)) : false;
      await tx.insert(schema.inscricoes).values({
        id: inscricaoId,
        formularioId: form.id,
        edicaoId: form.edicaoId,
        nome,
        nascimento: nasc,
        telefone: tel,
        sexo,
        jaTrabalhouEjc: ejc,
        ejcEquipe: ejc && C.equipe ? texto(row.getCell(C.equipe).value) || null : null,
        ejcAno: ejc && C.ano ? texto(row.getCell(C.ano).value) || null : null,
        cidade: (C.cidade && texto(row.getCell(C.cidade).value)) || "Marabá",
        selfieArquivoId: arquivoId,
        videoLink: video,
        respostas: {},
        consentimento: true,
        ip: "seed",
        agente: "seed-inscricoes",
      });
    });
    criadas++;
  } catch (e) {
    fs.rmSync(absoluto(rel), { force: true });
    console.warn(`Linha ${r} (${nome}): ${(e as { code?: string }).code === "ER_DUP_ENTRY" ? "telefone repetido" : (e as Error).message}. Pulando.`);
    puladas++;
  }
}
console.log(`Pronto: ${criadas} inscrição(ões) de teste criada(s), ${puladas} pulada(s).`);
await pool().end();
