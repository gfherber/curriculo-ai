import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { criarSessao, sessaoValida } from "@/lib/admin";
import { garantirConfig, modoPagamento, problemasDeConfig } from "@/lib/config";
import { assinaturaValida } from "@/lib/pagamento/mercadopago";
import { novoToken, tokenValido } from "@/lib/token";
import { ipDosCabecalhos } from "@/lib/requisicao";

const SEGREDO = "segredo-do-webhook-de-teste";

/** Monta o x-signature como o Mercado Pago: o data.id entra em minúsculas no manifesto. */
function assinar(dataId: string, requestId: string, ts: string, segredo = SEGREDO) {
  const v1 = createHmac("sha256", segredo).update(`id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`).digest("hex");
  return `ts=${ts},v1=${v1}`;
}

describe("assinatura do webhook", () => {
  const dataId = "ORD01JP84C939T20S0P1DN382FQ6K";
  const req = "2066ca19-c6f1-498a-be75-1923005edd06";
  it("aceita assinatura correta", () => {
    expect(assinaturaValida({ xSignature: assinar(dataId, req, "1742505638683"), xRequestId: req, dataId }, SEGREDO)).toBe(true);
  });
  it("aceita o id da URL em maiúsculas (como chega do Mercado Pago)", () => {
    const xs = assinar("ordtst01m9dc65yzcegc5vcy2sjcsrxv", req, "1742505638683");
    expect(assinaturaValida({ xSignature: xs, xRequestId: req, dataId: "ORDTST01M9DC65YZCEGC5VCY2SJCSRXV" }, SEGREDO)).toBe(true);
  });
  it("recusa segredo errado, id trocado, header ausente ou malformado", () => {
    const xs = assinar(dataId, req, "1742505638683");
    expect(assinaturaValida({ xSignature: xs, xRequestId: req, dataId }, "outro")).toBe(false);
    expect(assinaturaValida({ xSignature: xs, xRequestId: req, dataId: "ORD-OUTRO" }, SEGREDO)).toBe(false);
    expect(assinaturaValida({ xSignature: xs, xRequestId: "outro-id", dataId }, SEGREDO)).toBe(false);
    expect(assinaturaValida({ xSignature: null, xRequestId: req, dataId }, SEGREDO)).toBe(false);
    expect(assinaturaValida({ xSignature: "lixo", xRequestId: req, dataId }, SEGREDO)).toBe(false);
  });
});

describe("modo demo nunca em produção", () => {
  it("sem chave é demo", () => {
    expect(modoPagamento({} as unknown as NodeJS.ProcessEnv)).toBe("demo");
    expect(modoPagamento({ MP_ACCESS_TOKEN: "x", MP_AMBIENTE: "teste" } as unknown as NodeJS.ProcessEnv)).toBe("teste");
    expect(modoPagamento({ MP_ACCESS_TOKEN: "x", MP_AMBIENTE: "producao" } as unknown as NodeJS.ProcessEnv)).toBe("producao");
  });
  it("produção em modo demo impede o servidor de subir", () => {
    const env = { APP_ENV: "production", DATABASE_URL: "postgres://x" } as unknown as NodeJS.ProcessEnv;
    expect(() => garantirConfig(env)).toThrow(/demo/);
  });
  it("produção sem envio de e-mail não sobe (o código de login apareceria na tela)", () => {
    const env = { APP_ENV: "production", DATABASE_URL: "postgres://x", MP_ACCESS_TOKEN: "x", MP_AMBIENTE: "producao" } as unknown as NodeJS.ProcessEnv;
    expect(problemasDeConfig(env).join(" ")).toMatch(/e-mail/);
  });
  it("produção completa passa", () => {
    const env = {
      APP_ENV: "production",
      DATABASE_URL: "postgres://x",
      MP_ACCESS_TOKEN: "APP_USR-x",
      MP_AMBIENTE: "producao",
      MP_WEBHOOK_SECRET: "s",
      ADMIN_PASSWORD: "uma-senha-bem-longa",
      SESSION_SECRET: "a".repeat(40),
      CRON_SECRET: "b".repeat(30),
      SITE_URL: "https://exemplo.com.br",
      EMAIL_PROVEDOR: "algum",
    } as unknown as NodeJS.ProcessEnv;
    expect(problemasDeConfig(env)).toEqual([]);
    expect(() => garantirConfig(env)).not.toThrow();
  });
});

describe("sessão do painel e links", () => {
  const env = { SESSION_SECRET: "x".repeat(40) } as unknown as NodeJS.ProcessEnv;
  it("sessão assinada vale e expira", () => {
    const agora = Date.now();
    const s = criarSessao(agora, env);
    expect(sessaoValida(s, agora + 1000, env)).toBe(true);
    expect(sessaoValida(s, agora + 13 * 3600_000, env)).toBe(false);
    expect(sessaoValida(s.replace(/.$/, (c) => (c === "A" ? "B" : "A")), agora, env)).toBe(false);
    expect(sessaoValida(`${agora + 99999999}.falsa`, agora, env)).toBe(false);
    expect(sessaoValida(undefined, agora, env)).toBe(false);
  });
  it("token do link tem 256 bits e não se repete", () => {
    const t = new Set(Array.from({ length: 1000 }, novoToken));
    expect(t.size).toBe(1000);
    for (const x of t) expect(tokenValido(x)).toBe(true);
    expect(tokenValido("../../etc")).toBe(false);
  });
});

describe("IP de quem acessa", () => {
  const prod = { APP_ENV: "production" } as unknown as NodeJS.ProcessEnv;
  const local = {} as unknown as NodeJS.ProcessEnv;
  it("na Netlify usa o cabeçalho da própria Netlify e ignora o x-forwarded-for inventado", () => {
    const h = new Headers({ "x-nf-client-connection-ip": "200.1.2.3", "x-forwarded-for": "203.0.113.9" });
    expect(ipDosCabecalhos(h, prod)).toBe("200.1.2.3");
  });
  it("em produção nunca confia no x-forwarded-for", () => {
    expect(ipDosCabecalhos(new Headers({ "x-forwarded-for": "203.0.113.9" }), prod)).toBe("sem-ip");
  });
  it("no computador local aceita o x-forwarded-for", () => {
    expect(ipDosCabecalhos(new Headers({ "x-forwarded-for": "127.0.0.9, 10.0.0.1" }), local)).toBe("127.0.0.9");
  });
});
