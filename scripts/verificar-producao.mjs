// Verifica as permissões do site publicado SEM criar nenhum dado.
// Uso: node scripts/verificar-producao.mjs https://bandinha.bylab21.com
const base = (process.argv[2] ?? process.env.APP_URL ?? "").replace(/\/$/, "");
if (!base) throw new Error("Informe a URL: node scripts/verificar-producao.mjs https://seu-site");
const casos = [
  ["página de login abre", "/login", (r) => r.status === 200],
  ["arquivo de inscrição não abre sem login", "/arquivos/00000000-0000-0000-0000-000000000000", (r) => r.status === 401],
  ["seleção exige login", "/selecao", (r) => r.status === 307 || r.status === 302],
  ["administração exige login", "/admin", (r) => r.status === 307 || r.status === 302],
  ["exportar inscrições exige login", "/exportar/inscricoes", (r) => r.status === 401],
  ["público não inicia upload em formulário inexistente", "/api/upload/iniciar", (r) => r.status === 403, { method: "POST", headers: { "content-type": "application/json", origin: base }, body: JSON.stringify({ contexto: "inscricao", slug: "nao-existe", tipo: "foto", tamanho: 100 }) }],
  ["upload de outra origem é bloqueado (CSRF)", "/api/upload/iniciar", (r) => r.status === 403, { method: "POST", headers: { "content-type": "application/json", origin: "https://exemplo-malicioso.com" }, body: "{}" }],
  ["equipe não envia foto sem login", "/api/upload/iniciar", (r) => r.status === 403, { method: "POST", headers: { "content-type": "application/json", origin: base }, body: JSON.stringify({ contexto: "equipamento", tipo: "foto", tamanho: 100 }) }],
  ["app instalável (manifest)", "/manifest.webmanifest", (r) => r.status === 200],
];
let falhas = 0;
for (const [nome, caminho, ok, init] of casos) {
  const r = await fetch(base + caminho, { redirect: "manual", ...init });
  const passou = ok(r);
  if (!passou) falhas++;
  console.log(`${passou ? "✓" : "✗"} ${nome} (${r.status})`);
}
const setup = await fetch(base + "/configuracao-inicial", { redirect: "manual" });
console.log(`• /configuracao-inicial: ${setup.status === 404 ? "já usada (404)" : "ainda disponível — crie o primeiro EDG"}`);
process.exit(falhas ? 1 : 0);
