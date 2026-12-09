import { beforeEach, describe, expect, it } from "vitest";
import { limparBanco } from "./ajuda";
import { db } from "@/lib/db";
import { apagarUsuarios } from "@/lib/conta";
import { limpar } from "@/lib/limpeza";
import { novoToken } from "@/lib/token";
import { EXEMPLO } from "../fixtures/exemplo";

const dias = (n: number) => new Date(Date.now() - n * 86_400_000);

async function usuarioCompleto(email: string, ultimoAcesso: Date) {
  const u = await db.usuario.create({ data: { email, ultimoAcesso } });
  const cv = await db.curriculo.create({ data: { token: novoToken(), usuarioId: u.id, area: "ti", modelo: "classico", dados: EXEMPLO } });
  const p = await db.pedido.create({
    data: {
      token: novoToken(), tipo: "download", valorCentavos: 990, usuarioId: u.id, curriculoId: cv.id, foto: { dados: EXEMPLO },
      status: "PAGO", modo: "teste", mpOrderId: `ORD-${email}`, ip: "9.9.9.9", pagoEm: new Date(), valorPagoCentavos: 990,
    },
  });
  await db.documento.create({ data: { usuarioId: u.id, curriculoId: cv.id, origem: "compra", pedidoId: p.id, area: "ti", modelo: "classico", dados: EXEMPLO } });
  return { u, cv, p };
}

beforeEach(limparBanco);

describe("LGPD: apagar depois de 90 dias", () => {
  it("apaga conta inativa com currículos e downloads; mantém só o registro financeiro sem dados pessoais", async () => {
    const velho = await usuarioCompleto("velho@exemplo.com", dias(91));
    const ativo = await usuarioCompleto("ativo@exemplo.com", dias(10));
    const r = await limpar();
    expect(r.contas).toBe(1);
    expect(await db.usuario.findUnique({ where: { id: velho.u.id } })).toBeNull();
    expect(await db.curriculo.findUnique({ where: { id: velho.cv.id } })).toBeNull();
    expect(await db.documento.count({ where: { usuarioId: velho.u.id } })).toBe(0);
    const pedido = await db.pedido.findUniqueOrThrow({ where: { id: velho.p.id } });
    expect(pedido).toMatchObject({ usuarioId: null, curriculoId: null, foto: null, ip: null, status: "PAGO", valorPagoCentavos: 990 });
    // a conta ativa continua intacta
    expect(await db.usuario.findUnique({ where: { id: ativo.u.id } })).not.toBeNull();
    expect(await db.documento.count({ where: { usuarioId: ativo.u.id } })).toBe(1);
  });

  it("apaga rascunho sem conta parado há 90 dias e Pix nunca pago antigo", async () => {
    const velho = await db.curriculo.create({ data: { token: novoToken(), area: "ti", modelo: "classico", dados: {} } });
    await db.$executeRaw`UPDATE "Curriculo" SET "atualizadoEm" = ${dias(91)} WHERE id = ${velho.id}`;
    const novo = await db.curriculo.create({ data: { token: novoToken(), area: "ti", modelo: "classico", dados: {} } });
    await db.pedido.create({ data: { token: novoToken(), tipo: "download", valorCentavos: 990, modo: "teste", criadoEm: dias(91) } });
    const r = await limpar();
    expect(r.rascunhos).toBe(1);
    expect(r.pixNaoPagos).toBe(1);
    expect(await db.curriculo.findUnique({ where: { id: novo.id } })).not.toBeNull();
  });

  it("botão apagar minha conta some com tudo na hora", async () => {
    const { u, p } = await usuarioCompleto("sair@exemplo.com", new Date());
    await apagarUsuarios([u.id]);
    expect(await db.usuario.count()).toBe(0);
    expect(await db.curriculo.count()).toBe(0);
    expect(await db.documento.count()).toBe(0);
    expect((await db.pedido.findUniqueOrThrow({ where: { id: p.id } })).foto).toBeNull();
  });
});
