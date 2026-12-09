import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { limparBanco } from "./ajuda";
import { db } from "@/lib/db";

vi.mock("@/lib/pagamento/mercadopago", async (orig) => {
  const real = await orig<typeof import("@/lib/pagamento/mercadopago")>();
  return { ...real, consultarPix: vi.fn(), criarPix: vi.fn() };
});

import { consultarPix } from "@/lib/pagamento/mercadopago";
import { aplicarSituacao, consultarEAtualizar, marcarPago } from "@/lib/pagamento/processar";
import { criarPedido, destinoDoPedido } from "@/lib/pedidos";
import { baixarComPasse } from "@/lib/documentos";
import { passeAtivo } from "@/lib/conta";
import { novoToken } from "@/lib/token";
import { POST as webhook } from "@/app/api/webhooks/mercadopago/route";
import { EXEMPLO } from "../fixtures/exemplo";

const ctx = { ip: "2.2.2.2", visitante: "v", utm: { source: "instagram" } };

async function cenario() {
  const u = await db.usuario.create({ data: { email: "cliente@exemplo.com" } });
  const cv = await db.curriculo.create({ data: { token: novoToken(), usuarioId: u.id, area: "administrativo", modelo: "classico", dados: EXEMPLO } });
  return { u, cv };
}

async function pedidoTeste(tipo: "download" | "passe30" = "download", valor = tipo === "download" ? 990 : 1990) {
  const { u, cv } = await cenario();
  const p = await db.pedido.create({
    data: {
      token: novoToken(),
      tipo,
      valorCentavos: valor,
      usuarioId: u.id,
      curriculoId: cv.id,
      foto: tipo === "download" ? { area: cv.area, modelo: cv.modelo, dados: EXEMPLO } : undefined,
      modo: "teste",
      mpOrderId: `ORD${Math.random().toString(36).slice(2).toUpperCase()}`,
    },
  });
  return { u, cv, p };
}

const pago = (mpOrderId: string, ref: string, total = "9.90", pagoV: string | null = "9.90") => ({
  mpOrderId,
  externalReference: ref,
  status: "processed",
  statusDetail: "accredited",
  total,
  pago: pagoV,
});

beforeEach(async () => {
  await limparBanco();
  vi.mocked(consultarPix).mockReset();
  delete process.env.MP_WEBHOOK_SECRET;
});

describe("Pix: liberar uma vez só", () => {
  it("10 avisos ao mesmo tempo: 1 pagamento e 1 download liberado", async () => {
    const { p, u } = await pedidoTeste();
    const r = await Promise.all(Array.from({ length: 10 }, () => aplicarSituacao(p.id, pago(p.mpOrderId!, p.id))));
    expect(r.filter((x) => x === "pago")).toHaveLength(1);
    expect(r.filter((x) => x === "ja_pago")).toHaveLength(9);
    expect(await db.documento.count({ where: { usuarioId: u.id } })).toBe(1);
    expect(await db.evento.count({ where: { tipo: "pix_pago", utmSource: null } })).toBe(1);
    const d = await db.documento.findFirstOrThrow();
    expect(d.origem).toBe("compra");
    expect(await destinoDoPedido(p)).toBe(`/documento/${d.id}`);
  });

  it("o download libera a versão de quando pagou, não a editada depois", async () => {
    const { p, cv } = await pedidoTeste();
    await db.curriculo.update({ where: { id: cv.id }, data: { dados: { ...EXEMPLO, nome: "Nome Editado Depois" } } });
    await marcarPago(p.id, 990);
    const d = await db.documento.findFirstOrThrow();
    expect((d.dados as { nome: string }).nome).toBe(EXEMPLO.nome);
  });

  it("plano de 30 dias: libera, soma se comprar de novo e permite baixar", async () => {
    const { p, u, cv } = await pedidoTeste("passe30");
    expect(await aplicarSituacao(p.id, pago(p.mpOrderId!, p.id, "19.90", "19.90"))).toBe("pago");
    let usuario = await db.usuario.findUniqueOrThrow({ where: { id: u.id } });
    expect(passeAtivo(usuario)).toBe(true);
    const dias = (usuario.passeAte!.getTime() - Date.now()) / 86_400_000;
    expect(dias).toBeGreaterThan(29.9);
    expect(dias).toBeLessThan(30.1);
    // comprou de novo: soma mais 30 dias
    const p2 = await db.pedido.create({ data: { token: novoToken(), tipo: "passe30", valorCentavos: 1990, usuarioId: u.id, modo: "teste", mpOrderId: "ORD2" } });
    await marcarPago(p2.id, 1990);
    usuario = await db.usuario.findUniqueOrThrow({ where: { id: u.id } });
    expect((usuario.passeAte!.getTime() - Date.now()) / 86_400_000).toBeGreaterThan(59.9);
    expect(await baixarComPasse(usuario, cv)).not.toBeNull();
    expect(await destinoDoPedido(p)).toBe(`/baixar/${cv.token}`);
  });

  it("sem plano não baixa", async () => {
    const { u, cv } = await cenario();
    expect(await baixarComPasse(u, cv)).toBeNull();
    expect(await baixarComPasse({ ...u, passeAte: new Date(Date.now() - 1000) }, cv)).toBeNull();
  });

  it("recusa valor diferente do preço", async () => {
    const { p } = await pedidoTeste();
    expect(await aplicarSituacao(p.id, pago(p.mpOrderId!, p.id, "0.01", "0.01"))).toBe("recusado");
    expect(await aplicarSituacao(p.id, pago(p.mpOrderId!, p.id, "9.90", "0.01"))).toBe("recusado");
    expect(await aplicarSituacao(p.id, pago(p.mpOrderId!, p.id, "9.90", "19.90"))).toBe("recusado");
    expect((await db.pedido.findUniqueOrThrow({ where: { id: p.id } })).status).toBe("AGUARDANDO");
    expect(await db.documento.count()).toBe(0);
  });

  it("recusa order de outro pedido", async () => {
    const { p } = await pedidoTeste();
    expect(await aplicarSituacao(p.id, pago("ORD-DE-OUTRO", p.id))).toBe("recusado");
    expect(await aplicarSituacao(p.id, pago(p.mpOrderId!, "outro-pedido"))).toBe("recusado");
  });

  it("order cancelada ou vencida expira o pedido; pendente continua aguardando", async () => {
    const { p } = await pedidoTeste();
    expect(await aplicarSituacao(p.id, { ...pago(p.mpOrderId!, p.id), status: "action_required", statusDetail: "waiting_transfer" })).toBe("aguardando");
    expect(await aplicarSituacao(p.id, { ...pago(p.mpOrderId!, p.id), status: "expired", statusDetail: "expired" })).toBe("expirado");
  });

  it("conciliação: consulta a API quando o webhook não chega", async () => {
    const { p } = await pedidoTeste();
    vi.mocked(consultarPix).mockResolvedValue(pago(p.mpOrderId!, p.id));
    expect(await consultarEAtualizar(p.id)).toBe("pago");
    expect(consultarPix).toHaveBeenCalledWith(p.mpOrderId);
    expect(await consultarEAtualizar(p.id)).toBe("ja_pago");
    expect(consultarPix).toHaveBeenCalledTimes(1);
  });
});

describe("webhook", () => {
  const SEGREDO = "segredo-teste";
  function req(dataId: string, segredo = SEGREDO, requestId = "req-1") {
    const ts = "1742505638683";
    const v1 = createHmac("sha256", segredo).update(`id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`).digest("hex");
    return new Request(`http://localhost/api/webhooks/mercadopago?data.id=${dataId}&type=order`, {
      method: "POST",
      headers: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": requestId, "content-type": "application/json" },
      body: JSON.stringify({ action: "order.processed", data: { id: dataId } }),
    });
  }

  it("sem segredo configurado não processa nada", async () => {
    expect((await webhook(req("ORD1"))).status).toBe(503);
  });

  it("assinatura errada é recusada e não consulta a API", async () => {
    process.env.MP_WEBHOOK_SECRET = SEGREDO;
    const { p } = await pedidoTeste();
    expect((await webhook(req(p.mpOrderId!, "segredo-falso"))).status).toBe(401);
    expect(consultarPix).not.toHaveBeenCalled();
  });

  it("assinatura certa: consulta a API (não confia no corpo) e libera; repetido não duplica", async () => {
    process.env.MP_WEBHOOK_SECRET = SEGREDO;
    const { p } = await pedidoTeste();
    vi.mocked(consultarPix).mockResolvedValue(pago(p.mpOrderId!, p.id));
    expect((await webhook(req(p.mpOrderId!))).status).toBe(200);
    expect((await webhook(req(p.mpOrderId!, SEGREDO, "req-2"))).status).toBe(200);
    expect((await db.pedido.findUniqueOrThrow({ where: { id: p.id } })).status).toBe("PAGO");
    expect(await db.documento.count()).toBe(1);
    expect(await db.webhookRecebido.count()).toBe(2);
  });

  it("se a API falhar, responde 500 para o Mercado Pago reenviar", async () => {
    process.env.MP_WEBHOOK_SECRET = SEGREDO;
    const { p } = await pedidoTeste();
    vi.mocked(consultarPix).mockRejectedValue(new Error("fora do ar"));
    expect((await webhook(req(p.mpOrderId!))).status).toBe(500);
  });
});

describe("criar Pix (modo demo)", () => {
  it("preço vem do servidor e registra o evento com a origem", async () => {
    const { u, cv } = await cenario();
    const r = await criarPedido("download", u, { ...cv, dados: EXEMPLO }, ctx);
    expect(r.ok).toBe(true);
    const p = await db.pedido.findFirstOrThrow();
    expect(p.valorCentavos).toBe(990);
    expect(p.modo).toBe("demo");
    expect(p.utmSource).toBe("instagram");
    expect(await db.evento.count({ where: { tipo: "pix_gerado", utmSource: "instagram" } })).toBe(1);
    const r2 = await criarPedido("passe30", u, { ...cv, dados: EXEMPLO }, ctx);
    expect(r2.ok).toBe(true);
    expect((await db.pedido.findFirstOrThrow({ where: { tipo: "passe30" } })).valorCentavos).toBe(1990);
  });

  it("clicar de novo no plano reaproveita o Pix aberto", async () => {
    const { u, cv } = await cenario();
    const a = await criarPedido("passe30", u, { ...cv, dados: EXEMPLO }, ctx);
    const b = await criarPedido("passe30", u, { ...cv, dados: EXEMPLO }, ctx);
    expect(a).toEqual(b);
    expect(await db.pedido.count()).toBe(1);
  });

  it("limita Pix por conta", async () => {
    const { u, cv } = await cenario();
    const rs = [];
    for (let i = 0; i < 8; i++) rs.push(await criarPedido("download", u, { ...cv, dados: EXEMPLO }, { ...ctx, ip: `3.3.3.${i}` }));
    expect(rs.filter((r) => r.ok)).toHaveLength(6);
  });
});
