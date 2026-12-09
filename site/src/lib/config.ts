import marca from "@marca";

export type Modo = "demo" | "teste" | "producao";

type Preco = { centavos: number; titulo: string; resumo: string };

export const MARCA = marca as {
  nome: string;
  dominio: string;
  instagram: string;
  tiktok: string;
  youtube: string;
  emailContato: string;
  responsavel: string;
  documento: string;
  cidadeUf: string;
  slogan: string;
  precos: { download: Preco; passe30: Preco };
  diasPasse: number;
  diasRetencao: number;
};

/** Este processo roda na hospedagem de produção? Definido explicitamente pela variável APP_ENV. */
export function emProducao(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.APP_ENV === "production";
}

/**
 * Modo do pagamento:
 * - demo: sem chave do Mercado Pago. Pix simulado. Proibido em produção.
 * - teste: credenciais de teste do Mercado Pago (MP_AMBIENTE=teste).
 * - producao: credenciais reais (MP_AMBIENTE=producao).
 */
export function modoPagamento(env: NodeJS.ProcessEnv = process.env): Modo {
  if (!env.MP_ACCESS_TOKEN) return "demo";
  return env.MP_AMBIENTE === "producao" ? "producao" : "teste";
}

/** Sem provedor de e-mail, o código de login aparece na tela (só fora de produção). */
export function emailDemo(env: NodeJS.ProcessEnv = process.env) {
  return !env.EMAIL_PROVEDOR;
}

export class ConfigInvalida extends Error {}

/** Lista problemas de configuração. Em produção, qualquer item aqui impede o site de subir. */
export function problemasDeConfig(env: NodeJS.ProcessEnv = process.env): string[] {
  const p: string[] = [];
  const modo = modoPagamento(env);
  if (!env.DATABASE_URL) p.push("Falta DATABASE_URL.");
  if (emProducao(env)) {
    if (modo === "demo") p.push("Modo demo não pode rodar em produção: defina MP_ACCESS_TOKEN.");
    if (!env.MP_AMBIENTE) p.push("Defina MP_AMBIENTE (teste ou producao).");
    if (!env.MP_WEBHOOK_SECRET) p.push("Falta MP_WEBHOOK_SECRET.");
    if (emailDemo(env)) p.push("Falta configurar o envio de e-mail (EMAIL_PROVEDOR).");
    if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12) p.push("ADMIN_PASSWORD precisa de 12+ caracteres.");
    if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) p.push("SESSION_SECRET precisa de 32+ caracteres.");
    if (!env.CRON_SECRET || env.CRON_SECRET.length < 24) p.push("CRON_SECRET precisa de 24+ caracteres.");
    if (!env.SITE_URL?.startsWith("https://")) p.push("SITE_URL precisa ser https://...");
  }
  return p;
}

export function garantirConfig(env: NodeJS.ProcessEnv = process.env) {
  const p = problemasDeConfig(env);
  if (p.length && emProducao(env)) {
    throw new ConfigInvalida("Configuração inválida para produção:\n- " + p.join("\n- "));
  }
}

export function siteUrl(env: NodeJS.ProcessEnv = process.env) {
  return (env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function segredoSessao(env: NodeJS.ProcessEnv = process.env) {
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  if (emProducao(env)) throw new ConfigInvalida("Falta SESSION_SECRET.");
  return "segredo-local-de-desenvolvimento-nao-usar-em-producao";
}

export function senhaAdmin(env: NodeJS.ProcessEnv = process.env) {
  if (env.ADMIN_PASSWORD) return env.ADMIN_PASSWORD;
  if (emProducao(env)) throw new ConfigInvalida("Falta ADMIN_PASSWORD.");
  return "demo-local";
}

export function reais(centavos: number) {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Formato que a API do Mercado Pago espera: "9.90" */
export function valorApi(centavos: number) {
  return (centavos / 100).toFixed(2);
}

/** "9.90" -> 990, sem erro de ponto flutuante */
export function centavosDeTexto(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [int, dec = ""] = s.split(".");
  return Number(int) * 100 + Number(dec.padEnd(2, "0"));
}

export type TipoPedido = "download" | "passe30";
export function precoDe(tipo: TipoPedido) {
  return MARCA.precos[tipo];
}
