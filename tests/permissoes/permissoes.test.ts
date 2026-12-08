import { beforeEach, describe, expect, it, afterAll } from "vitest";
import fs from "node:fs";
import { eq } from "drizzle-orm";
import { limparBanco, criarUsuario, criarEdicao, contar, db, schema } from "../helpers";
import { pool } from "@/server/db";
import { listarInscricoes, obterInscricao, excluirInscricao } from "@/server/dados/inscricoes";
import { criarFormulario, definirAbertura, salvarPerguntas, obterFormulario } from "@/server/dados/formularios";
import { enviarInscricao, carimboInicio, formularioPublico } from "@/server/dados/formularios-publico";
import { iniciarUpload, receberParte, concluirUpload, arquivoParaLeitura } from "@/server/dados/uploads";
import {
  criarCoordenador, definirAtivo, definirPapel, autenticar, redefinirSenha, trocarPropriaSenha, criarPrimeiroEdg, existeEdg,
} from "@/server/dados/usuarios";
import { validarToken } from "@/server/auth/sessao";
import { criarEdicao as criarEdicaoDados, listarEdicoes } from "@/server/dados/edicoes";
import { salvarConfiguracoes } from "@/server/dados/configuracoes";
import { listarMembros } from "@/server/dados/membros";
import { GET as rotaArquivo } from "@/app/arquivos/[id]/route";

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2000, 1)]);
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypmp42"), Buffer.alloc(5000, 2)]);

async function subir(slug: string, tipo: "foto" | "video", dados: Buffer, ip = "10.0.0.1") {
  const { token } = await iniciarUpload(null, { contexto: "inscricao", slug }, tipo, dados.length, ip);
  await receberParte(token, 0, dados);
  return (await concluirUpload(token)).arquivoId;
}

async function formularioAbertoComArquivos() {
  const { ator: edg } = await criarUsuario("edg");
  const edicaoId = await criarEdicao();
  const { id, slug } = await criarFormulario(edg, edicaoId);
  const selfie = await subir(slug, "foto", JPEG);
  const video = await subir(slug, "video", MP4);
  return { edg, edicaoId, formId: id, slug, selfie, video };
}

function envio(selfie: string, video: string | null, formId: string, extra: Record<string, unknown> = {}) {
  return {
    nome: "Maria da Silva",
    nascimento: "2000-05-10",
    telefone: "(94) 99123-4567",
    sexo: "F" as const,
    jaTrabalhouEjc: false,
    cidade: "Marabá",
    selfieArquivoId: selfie,
    videoArquivoId: video,
    videoLink: null,
    respostas: {},
    consentimento: true as const,
    carimbo: carimboInicio(formId, Date.now() - 60000),
    ...extra,
  };
}
const meta = { ip: "10.0.0.9", agente: "vitest" };

beforeEach(async () => {
  await limparBanco();
  fs.rmSync("./uploads-test", { recursive: true, force: true });
});
afterAll(async () => {
  await pool().end();
});

describe("público", () => {
  it("não lê inscrições", async () => {
    const { slug, selfie, video, formId, edicaoId } = await formularioAbertoComArquivos();
    const { id } = await enviarInscricao(slug, envio(selfie, video, formId), meta);
    await expect(listarInscricoes(null, edicaoId)).rejects.toThrow(/login/i);
    await expect(obterInscricao(null, id)).rejects.toThrow();
    // o que o público vê do formulário não tem nenhuma inscrição
    const pub = await formularioPublico(slug);
    expect(JSON.stringify(pub)).not.toContain("Maria");
  });

  it("não inscreve em formulário fechado", async () => {
    const { edg, slug, selfie, video, formId } = await formularioAbertoComArquivos();
    await definirAbertura(edg, formId, false);
    await expect(enviarInscricao(slug, envio(selfie, video, formId), meta)).rejects.toThrow(/não está aceitando/);
    await expect(iniciarUpload(null, { contexto: "inscricao", slug }, "foto", 100, "1.1.1.1")).rejects.toThrow(/não está aberto/);
    expect(await contar("inscricoes")).toBe(0);
  });

  it("bloqueia inscrição duplicada pelo telefone", async () => {
    const { slug, selfie, video, formId } = await formularioAbertoComArquivos();
    await enviarInscricao(slug, envio(selfie, video, formId), meta);
    const s2 = await subir(slug, "foto", JPEG, "10.0.0.2");
    await expect(enviarInscricao(slug, envio(s2, null, formId, { videoLink: "https://youtu.be/abc123xyz" }), { ...meta, ip: "10.0.0.3" })).rejects.toThrow(/Já existe/);
  });

  it("exige selfie e vídeo (ou link) e responsável para menor", async () => {
    const { slug, selfie, video, formId } = await formularioAbertoComArquivos();
    await expect(enviarInscricao(slug, envio(selfie, null, formId), meta)).rejects.toThrow(/vídeo/);
    await expect(enviarInscricao(slug, envio(selfie, null, formId, { videoLink: "https://example.com/x" }), meta)).rejects.toThrow(/YouTube/);
    await expect(enviarInscricao(slug, envio(selfie, video, formId, { nascimento: "2012-01-01" }), meta)).rejects.toThrow(/responsável/);
    const ok = await enviarInscricao(
      slug,
      envio(selfie, video, formId, { nascimento: "2011-01-01", responsavelNome: "Ana Souza", responsavelTelefone: "94991112222", responsavelConsentimento: true }),
      meta,
    );
    expect(ok.id).toHaveLength(36);
  });

  it("o banco recusa inscrição sem selfie/vídeo", async () => {
    const { edicaoId, formId } = await formularioAbertoComArquivos();
    await expect(
      pool().query(
        "INSERT INTO inscricoes (id, formulario_id, edicao_id, nome, nascimento, telefone, sexo, cidade, selfie_arquivo_id, respostas, consentimento) VALUES (UUID(), ?, ?, 'X', '2000-01-01', '94999999999', 'M', 'Marabá', ?, '{}', 1)",
        [formId, edicaoId, "x".repeat(36)],
      ),
    ).rejects.toThrow(/inscricoes_video_obrigatorio/);
  });

  it("token de upload é de uso único e não serve para outro formulário", async () => {
    const { edg, edicaoId, slug, formId } = await formularioAbertoComArquivos();
    const { token } = await iniciarUpload(null, { contexto: "inscricao", slug }, "foto", JPEG.length, "1.2.3.4");
    await receberParte(token, 0, JPEG);
    await concluirUpload(token);
    await expect(concluirUpload(token)).rejects.toThrow(/já foi usado/);
    const outro = await criarFormulario(edg, edicaoId);
    const { token: t2, arquivoId } = await iniciarUpload(null, { contexto: "inscricao", slug: outro.slug }, "foto", JPEG.length, "1.2.3.4");
    await receberParte(t2, 0, JPEG);
    await concluirUpload(t2);
    // arquivo do outro formulário não pode ser usado aqui
    const s = await subir(slug, "video", MP4);
    await expect(enviarInscricao(slug, envio(arquivoId, s, formId), meta)).rejects.toThrow(/selfie/);
  });

  it("recusa arquivo que não é foto de verdade", async () => {
    const { slug } = await formularioAbertoComArquivos();
    const falso = Buffer.from("<html>não sou imagem</html>".padEnd(100, " "));
    const { token } = await iniciarUpload(null, { contexto: "inscricao", slug }, "foto", falso.length, "1.2.3.4");
    await receberParte(token, 0, falso);
    await expect(concluirUpload(token)).rejects.toThrow(/não parece/);
  });

  it("recusa vídeo acima do limite", async () => {
    const { slug } = await formularioAbertoComArquivos();
    await expect(iniciarUpload(null, { contexto: "inscricao", slug }, "video", 51 * 1024 * 1024, "1.2.3.4")).rejects.toThrow(/limite é 50 MB/);
  });
});

describe("coordenador", () => {
  it("não cria usuário nem vira EDG", async () => {
    const { ator: coord } = await criarUsuario("coordenador");
    await expect(criarCoordenador(coord, { nome: "Novo", login: "novo" })).rejects.toThrow(/EDG/);
    await expect(definirPapel(coord, coord.id, "edg")).rejects.toThrow();
    const { ator: outro } = await criarUsuario("coordenador");
    await expect(definirPapel(coord, outro.id, "edg")).rejects.toThrow(/EDG/);
    await expect(criarEdicaoDados(coord, { nome: "X" })).rejects.toThrow(/EDG/);
    await expect(salvarConfiguracoes(coord, { textoConsentimento: "x".repeat(30), limiteFaltas: 2 })).rejects.toThrow(/EDG/);
    // mas lê dados operacionais
    const edicaoId = await criarEdicao();
    expect(await listarMembros(coord, edicaoId)).toEqual([]);
    expect((await listarEdicoes(coord)).length).toBe(1);
  });

  it("EDG não muda o próprio papel nem se desativa", async () => {
    const { ator: edg } = await criarUsuario("edg");
    await expect(definirPapel(edg, edg.id, "coordenador")).rejects.toThrow(/próprio/);
    await expect(definirAtivo(edg, edg.id, false)).rejects.toThrow(/próprio/);
  });
});

describe("membro", () => {
  it("não entra", async () => {
    await criarUsuario("membro", { login: "membro1", senha: "Senha1234" });
    const r = await autenticar("membro1", "Senha1234", "9.9.9.9");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toMatch(/Sem acesso/);
    const { token } = await criarUsuario("membro");
    expect(await validarToken(token)).toBeNull();
  });
});

describe("foto/vídeo", () => {
  it("não podem ser opcionais (servidor e banco)", async () => {
    const { ator: edg } = await criarUsuario("edg");
    const edicaoId = await criarEdicao();
    const { id } = await criarFormulario(edg, edicaoId);
    await expect(salvarPerguntas(edg, id, [{ tipo: "video", titulo: "Vídeo tocando", obrigatoria: false }])).rejects.toThrow(/sempre obrigatórias/);
    await expect(
      pool().query("INSERT INTO perguntas (id, formulario_id, tipo, titulo, obrigatoria, ordem) VALUES (UUID(), ?, 'foto', 'Foto', 0, 0)", [id]),
    ).rejects.toThrow(/perguntas_midia_obrigatoria/);
    await salvarPerguntas(edg, id, [{ tipo: "foto", titulo: "Foto com o instrumento", obrigatoria: true }]);
    const f = await obterFormulario(edg, id);
    expect(f!.perguntas[0].obrigatoria).toBe(true);
  });
});

describe("EDGs", () => {
  it("sempre sobra um EDG ativo", async () => {
    const { ator: edg1 } = await criarUsuario("edg");
    const { ator: edg2 } = await criarUsuario("edg");
    await definirAtivo(edg1, edg2.id, false);
    // edg2 não pode mais agir; edg1 é o último e não pode ser rebaixado/desativado por ninguém
    const { ator: edg3 } = await criarUsuario("edg");
    await definirAtivo(edg3, edg1.id, false); // ainda sobra edg3
    await definirAtivo(edg3, edg2.id, true);
    await definirPapel(edg3, edg2.id, "coordenador");
    // agora edg3 é o único EDG ativo: nenhum outro pode rebaixá-lo
    const [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.id, edg1.id));
    expect(u.ativo).toBe(false);
    await expect(definirAtivo(edg3, edg3.id, false)).rejects.toThrow();
  });

  it("não deixa desativar o último EDG ativo", async () => {
    const { ator: edg1 } = await criarUsuario("edg");
    const { ator: edg2 } = await criarUsuario("edg");
    await definirPapel(edg1, edg2.id, "coordenador");
    const coordComoEdg = { ...edg2, papel: "edg" as const }; // mesmo forjando o papel
    await expect(definirAtivo(coordComoEdg, edg1.id, false)).rejects.toThrow(/pelo menos um EDG/);
    await expect(definirPapel(coordComoEdg, edg1.id, "coordenador")).rejects.toThrow(/pelo menos um EDG/);
  });

  it("configuração inicial só funciona sem EDG e com o token", async () => {
    await expect(criarPrimeiroEdg({ nome: "Iago", login: "iago", senha: "Senha1234", token: "errado" }, "1.1.1.1")).rejects.toThrow(/Token/);
    await criarPrimeiroEdg({ nome: "Iago", login: "iago", senha: "Senha1234", token: "token-de-setup-teste-123" }, "1.1.1.1");
    expect(await existeEdg()).toBe(true);
    await expect(criarPrimeiroEdg({ nome: "Outro", login: "outro", senha: "Senha1234", token: "token-de-setup-teste-123" }, "1.1.1.1")).rejects.toThrow(/já foi feita/);
  });
});

describe("sessões", () => {
  it("usuário desativado perde a sessão na hora", async () => {
    const { ator: edg } = await criarUsuario("edg");
    const { ator: coord, token } = await criarUsuario("coordenador");
    expect((await validarToken(token))?.id).toBe(coord.id);
    await definirAtivo(edg, coord.id, false);
    expect(await validarToken(token)).toBeNull();
    expect(await contar("sessoes")).toBe(1); // só a do EDG
  });

  it("redefinir senha derruba as sessões; troca de senha derruba as outras", async () => {
    const { ator: edg } = await criarUsuario("edg");
    const { ator: coord, token } = await criarUsuario("coordenador", { login: "coord" });
    const { senha } = await redefinirSenha(edg, coord.id);
    expect(await validarToken(token)).toBeNull();
    const l1 = await autenticar("coord", senha, "2.2.2.2");
    const l2 = await autenticar("COORD ", senha, "2.2.2.3");
    expect(l1.ok && l2.ok).toBe(true);
    const a1 = (await validarToken(l1.ok ? l1.token : ""))!;
    expect(a1.precisaTrocarSenha).toBe(true);
    await trocarPropriaSenha(a1, senha, "NovaSenha99");
    expect(await validarToken(l1.ok ? l1.token : "")).not.toBeNull();
    expect(await validarToken(l2.ok ? l2.token : "")).toBeNull();
  });

  it("bloqueia após várias senhas erradas", async () => {
    await criarUsuario("coordenador", { login: "alvo", senha: "Senha1234" });
    for (let i = 0; i < 5; i++) await autenticar("alvo", "errada", `3.3.3.${i}`);
    const r = await autenticar("alvo", "Senha1234", "3.3.3.99");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toMatch(/bloqueada/);
  });
});

describe("arquivos", () => {
  it("arquivo de inscrição não abre sem login", async () => {
    const { slug, selfie, video, formId } = await formularioAbertoComArquivos();
    await enviarInscricao(slug, envio(selfie, video, formId), meta);
    await expect(arquivoParaLeitura(null, selfie)).rejects.toThrow();
    const semLogin = await rotaArquivo(new Request(`http://localhost/arquivos/${selfie}`) as never, { params: Promise.resolve({ id: selfie }) });
    expect(semLogin.status).toBe(401);
    const { token } = await criarUsuario("coordenador");
    const comLogin = await rotaArquivo(
      new Request(`http://localhost/arquivos/${video}`, { headers: { cookie: `bandinha_sessao=${token}`, range: "bytes=0-99" } }) as never,
      { params: Promise.resolve({ id: video }) },
    );
    expect(comLogin.status).toBe(206);
    expect(comLogin.headers.get("content-range")).toBe(`bytes 0-99/${MP4.length}`);
    const { token: tMembro } = await criarUsuario("membro");
    const membro = await rotaArquivo(
      new Request(`http://localhost/arquivos/${video}`, { headers: { cookie: `bandinha_sessao=${tMembro}` } }) as never,
      { params: Promise.resolve({ id: video }) },
    );
    expect(membro.status).toBe(401);
  });

  it("excluir a inscrição apaga a selfie e o vídeo", async () => {
    const { edg, slug, selfie, video, formId } = await formularioAbertoComArquivos();
    const { id } = await enviarInscricao(slug, envio(selfie, video, formId), meta);
    const [a] = await db().select().from(schema.arquivos).where(eq(schema.arquivos.id, selfie));
    expect(fs.existsSync(`./uploads-test/${a.caminho}`)).toBe(true);
    await excluirInscricao(edg, id);
    expect(fs.existsSync(`./uploads-test/${a.caminho}`)).toBe(false);
    expect(await contar("arquivos")).toBe(0);
  });

  it("retoma envio em partes depois de cair", async () => {
    const { slug } = await formularioAbertoComArquivos();
    const grande = Buffer.concat([MP4, Buffer.alloc(12 * 1024 * 1024, 7)]);
    const { token, tamanhoParte } = await iniciarUpload(null, { contexto: "inscricao", slug }, "video", grande.length, "5.5.5.5");
    await receberParte(token, 0, grande.subarray(0, tamanhoParte));
    // "caiu a internet": reenvia a 2ª parte duas vezes e pula para o offset certo
    const { statusUpload } = await import("@/server/dados/uploads");
    let st = await statusUpload(token);
    expect(st.recebido).toBe(tamanhoParte);
    const r = await receberParte(token, tamanhoParte * 2, grande.subarray(tamanhoParte * 2));
    expect(r.conflito).toBe(true);
    for (let off = st.recebido; off < grande.length; off += tamanhoParte) await receberParte(token, off, grande.subarray(off, off + tamanhoParte));
    await receberParte(token, tamanhoParte, grande.subarray(tamanhoParte, tamanhoParte * 2)); // reenvio duplicado trunca
    st = await statusUpload(token);
    for (let off = st.recebido; off < grande.length; off += tamanhoParte) await receberParte(token, off, grande.subarray(off, off + tamanhoParte));
    const { arquivoId } = await concluirUpload(token);
    const [a] = await db().select().from(schema.arquivos).where(eq(schema.arquivos.id, arquivoId));
    expect(a.tamanho).toBe(grande.length);
    expect(Buffer.compare(fs.readFileSync(`./uploads-test/${a.caminho}`), grande)).toBe(0);
  });
});

describe("simulação", () => {
  it("só EDG importa e apaga; apagar não toca inscrições reais", async () => {
    const { edg, slug, selfie, video, formId } = await formularioAbertoComArquivos();
    const { importarSimulacao, apagarSimulacao } = await import("@/server/dados/simulacao");
    await enviarInscricao(slug, envio(selfie, video, formId), meta); // inscrição real
    const { ator: coord } = await criarUsuario("coordenador");
    const pessoa = { nome: "Teste Simulado", nascimento: "2001-02-03", telefone: "(94) 90000-0001", sexo: "M" as const, cidade: "Marabá", jaTrabalhouEjc: false, ejcEquipe: null, ejcAno: null, respostas: {}, fotoBase64: null };
    await expect(importarSimulacao(coord, formId, [pessoa], "https://youtu.be/abc")).rejects.toThrow(/EDG/);
    await expect(importarSimulacao(null, formId, [pessoa], "https://youtu.be/abc")).rejects.toThrow();
    const r = await importarSimulacao(edg, formId, [pessoa, { ...pessoa, nome: "Outra", sexo: "F" as const, telefone: "(94) 90000-0002" }], "https://youtu.be/abc");
    expect(r.criadas).toBe(2);
    expect(await contar("inscricoes")).toBe(3);
    await expect(apagarSimulacao(coord, formId)).rejects.toThrow(/EDG/);
    expect((await apagarSimulacao(edg, formId)).apagadas).toBe(2);
    expect(await contar("inscricoes")).toBe(1);
  });
});
