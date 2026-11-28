export type Resultado<T = unknown> = { ok: true; dados: T } | { ok: false; erro: string };
