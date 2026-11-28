export class ErroPermissao extends Error {
  constructor(msg = "Você não tem permissão para fazer isso.") {
    super(msg);
    this.name = "ErroPermissao";
  }
}
export class ErroRegra extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = "ErroRegra";
  }
}
export function mensagemDeErro(e: unknown): string {
  if (e instanceof ErroPermissao || e instanceof ErroRegra) return e.message;
  if (e && typeof e === "object" && "issues" in e) {
    const issues = (e as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? "Dados inválidos.";
  }
  console.error(e);
  return "Algo deu errado. Tente de novo.";
}
