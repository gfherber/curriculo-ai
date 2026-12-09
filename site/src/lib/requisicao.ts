import { cookies, headers } from "next/headers";
import { lerUtmCookie } from "./analytics";
import { emProducao } from "./config";

export const COOKIE_VISITANTE = "cv_vid";
export const COOKIE_UTM = "cv_utm";

/**
 * IP de quem fez a requisição.
 * Na Netlify, só o x-nf-client-connection-ip é confiável: ele é definido pela própria borda da Netlify.
 * O x-forwarded-for pode ser escrito por quem faz a requisição, então em produção ele é ignorado
 * (um robô burlava o limite de pedidos trocando esse cabeçalho a cada envio).
 */
export function ipDosCabecalhos(h: Headers, env: NodeJS.ProcessEnv = process.env) {
  const netlify = h.get("x-nf-client-connection-ip")?.trim();
  if (netlify) return netlify.slice(0, 64);
  if (emProducao(env)) return "sem-ip";
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (fwd || h.get("x-real-ip") || "local").slice(0, 64);
}

export async function ipDaRequisicao() {
  return ipDosCabecalhos(await headers());
}

export async function contexto() {
  const c = await cookies();
  return {
    ip: await ipDaRequisicao(),
    visitante: c.get(COOKIE_VISITANTE)?.value ?? null,
    utm: lerUtmCookie(c.get(COOKIE_UTM)?.value),
  };
}
