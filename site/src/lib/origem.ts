/**
 * Bloqueia chamadas de outros sites (CSRF) nas rotas que mudam dados.
 * O navegador sempre manda Origin em POST/PUT feitos por fetch; comparamos com o Host.
 */
export function mesmaOrigem(req: Request) {
  const origem = req.headers.get("origin");
  if (!origem) return false;
  try {
    return new URL(origem).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}
