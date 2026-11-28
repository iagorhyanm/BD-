/**
 * Roda as migrations quando o servidor sobe (idempotente; nunca apaga dados).
 * Na Hostinger o app é iniciado direto pelo server.js, então isto garante o banco
 * atualizado mesmo se o build não alcançou o MySQL.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { migrarAoIniciar } = await import("./instrumentation-node");
    await migrarAoIniciar();
  }
}
