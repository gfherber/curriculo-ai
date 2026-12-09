import { apagarUsuarios } from "./conta";
import { MARCA } from "./config";
import { db } from "./db";
import { Prisma } from "@/generated/prisma/client";

/**
 * LGPD: guarda o mínimo pelo menor tempo.
 * - Conta sem acesso há 90 dias: apagada com currículos e downloads.
 * - Rascunho sem conta, sem edição há 90 dias: apagado.
 * - Pix nunca pago com mais de 90 dias: apagado.
 * - Pix pago com mais de 90 dias: fica só o registro financeiro (valor, data, id do Mercado Pago).
 * - Códigos, sessões vencidas e registros técnicos: apagados em poucos dias.
 */
export async function limpar(agora = new Date()) {
  const corte = new Date(agora.getTime() - MARCA.diasRetencao * 86_400_000);
  const inativos = await db.usuario.findMany({ where: { ultimoAcesso: { lt: corte } }, select: { id: true }, take: 500 });
  const contas = await apagarUsuarios(inativos.map((u) => u.id));
  const rascunhos = await db.curriculo.deleteMany({ where: { usuarioId: null, atualizadoEm: { lt: corte } } });
  const pixNaoPagos = await db.pedido.deleteMany({ where: { status: { not: "PAGO" }, criadoEm: { lt: corte } } });
  await db.pedido.updateMany({
    where: { status: "PAGO", criadoEm: { lt: corte } },
    data: { foto: Prisma.DbNull, ip: null, visitante: null, pixCopiaCola: null, pixQrBase64: null },
  });
  await db.codigoLogin.deleteMany({ where: { criadoEm: { lt: new Date(agora.getTime() - 86_400_000) } } });
  await db.sessao.deleteMany({ where: { expiraEm: { lt: agora } } });
  await db.tentativaLogin.deleteMany({ where: { criadoEm: { lt: new Date(agora.getTime() - 30 * 86_400_000) } } });
  await db.webhookRecebido.deleteMany({ where: { recebidoEm: { lt: corte } } });
  await db.evento.updateMany({ where: { criadoEm: { lt: corte }, visitante: { not: null } }, data: { visitante: null } });
  return { contas, rascunhos: rascunhos.count, pixNaoPagos: pixNaoPagos.count };
}
