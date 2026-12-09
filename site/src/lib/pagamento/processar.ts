import { db } from "../db";
import { registrarEvento } from "../analytics";
import { centavosDeTexto, MARCA } from "../config";
import { consultarPix, type SituacaoMP } from "./mercadopago";

export type Resultado = "pago" | "ja_pago" | "aguardando" | "expirado" | "recusado" | "ignorado";

/**
 * Aplica a situação de uma order do Mercado Pago a um pedido.
 * Só marca como PAGO se: a order pertence ao pedido, está processed/accredited
 * e o valor total e o valor pago são exatamente o preço do pedido.
 */
export async function aplicarSituacao(pedidoId: string, s: SituacaoMP): Promise<Resultado> {
  const pedido = await db.pedido.findUnique({ where: { id: pedidoId } });
  if (!pedido) return "ignorado";
  if (pedido.mpOrderId !== s.mpOrderId) return "recusado";
  if (s.externalReference !== null && s.externalReference !== pedido.id) return "recusado";
  if (pedido.status === "PAGO") return "ja_pago";

  if (s.status === "processed" && s.statusDetail === "accredited") {
    const total = centavosDeTexto(s.total);
    const pago = centavosDeTexto(s.pago ?? s.total);
    if (pago === null || total !== pedido.valorCentavos || pago !== pedido.valorCentavos) {
      console.error(`[pix] valor divergente no pedido ${pedido.id}: total=${s.total} pago=${s.pago}`);
      return "recusado";
    }
    return marcarPago(pedido.id, pago);
  }

  if (["canceled", "failed", "expired", "refunded"].includes(s.status)) {
    await db.pedido.updateMany({ where: { id: pedido.id, status: "AGUARDANDO" }, data: { status: "EXPIRADO" } });
    return "expirado";
  }
  return "aguardando";
}

/**
 * Marca como pago e libera o que foi comprado, numa transação só.
 * A troca de status é condicional (só sai de AGUARDANDO/EXPIRADO): se dois avisos chegarem juntos,
 * só um consegue e o outro recebe "ja_pago". Assim nada é liberado duas vezes.
 */
export async function marcarPago(pedidoId: string, valorPago: number): Promise<Resultado> {
  const r = await db.$transaction(async (tx) => {
    const troca = await tx.pedido.updateMany({
      where: { id: pedidoId, status: { in: ["AGUARDANDO", "EXPIRADO"] } },
      data: { status: "PAGO", pagoEm: new Date(), valorPagoCentavos: valorPago },
    });
    if (troca.count === 0) return null;
    const p = await tx.pedido.findUniqueOrThrow({ where: { id: pedidoId } });
    if (!p.usuarioId) {
      console.error(`[pix] pedido ${p.id} pago sem conta vinculada (conta apagada?)`);
      return p;
    }
    if (p.tipo === "passe30") {
      const u = await tx.usuario.findUniqueOrThrow({ where: { id: p.usuarioId } });
      const base = u.passeAte && u.passeAte > new Date() ? u.passeAte : new Date();
      await tx.usuario.update({ where: { id: u.id }, data: { passeAte: new Date(base.getTime() + MARCA.diasPasse * 86_400_000) } });
    } else {
      const foto = p.foto as { area: string; modelo: string; dados: object } | null;
      if (foto) {
        await tx.documento.create({
          data: { usuarioId: p.usuarioId, curriculoId: p.curriculoId, origem: "compra", pedidoId: p.id, area: foto.area, modelo: foto.modelo, dados: foto.dados },
        });
      }
    }
    return p;
  });
  if (!r) return "ja_pago";
  await registrarEvento({
    tipo: "pix_pago",
    referencia: r.tipo,
    visitante: r.visitante,
    utm: { source: r.utmSource, medium: r.utmMedium, campaign: r.utmCampaign, content: r.utmContent },
  });
  return "pago";
}

/** Consulta a order na API e atualiza o pedido. Usado pelo webhook, pela página de espera e pela conciliação. */
export async function consultarEAtualizar(pedidoId: string): Promise<Resultado> {
  const pedido = await db.pedido.findUnique({ where: { id: pedidoId } });
  if (!pedido?.mpOrderId || pedido.modo === "demo") return "ignorado";
  if (pedido.status === "PAGO") return "ja_pago";
  await db.pedido.update({ where: { id: pedidoId }, data: { ultimaConsulta: new Date() } });
  const s = await consultarPix(pedido.mpOrderId);
  return aplicarSituacao(pedidoId, s);
}
