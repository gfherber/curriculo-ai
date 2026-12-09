import { registrarEvento, type Utm } from "./analytics";
import { emProducao, modoPagamento, precoDe, MARCA, type TipoPedido } from "./config";
import { db } from "./db";
import { criarPix } from "./pagamento/mercadopago";
import { novoToken, tokenValido } from "./token";

export type ResultadoCriacao = { ok: true; token: string } | { ok: false; erro: string };

const LIMITE_POR_USUARIO = 6; // Pix em 30 minutos, por conta
const LIMITE_POR_IP = 10; // Pix em 30 minutos, por IP
const LIMITE_GERAL = 60; // Pix em 10 minutos, somando todo mundo

/**
 * Cria o Pix. O preço vem do arquivo de configuração no servidor; o navegador nunca manda valor.
 * Para "download", guarda a foto do currículo do jeito que está agora: é isso que será liberado.
 */
export async function criarPedido(
  tipo: TipoPedido,
  usuario: { id: string; email: string },
  curriculo: { id: string; area: string; modelo: string; dados: unknown } | null,
  ctx: { ip: string | null; visitante: string | null; utm: Utm | null },
): Promise<ResultadoCriacao> {
  if (tipo === "download" && !curriculo) return { ok: false, erro: "Escolha o currículo." };
  const meiaHora = new Date(Date.now() - 30 * 60_000);
  const [porUsuario, porIp, geral] = await Promise.all([
    db.pedido.count({ where: { usuarioId: usuario.id, criadoEm: { gt: meiaHora } } }),
    ctx.ip ? db.pedido.count({ where: { ip: ctx.ip, criadoEm: { gt: meiaHora } } }) : 0,
    db.pedido.count({ where: { criadoEm: { gt: new Date(Date.now() - 10 * 60_000) } } }),
  ]);
  if (porUsuario >= LIMITE_POR_USUARIO || porIp >= LIMITE_POR_IP) return { ok: false, erro: "Muitas tentativas. Espere alguns minutos." };
  if (geral >= LIMITE_GERAL) return { ok: false, erro: "Muitos pedidos agora. Tente de novo em alguns minutos." };

  const modo = modoPagamento();
  if (modo === "demo" && emProducao()) return { ok: false, erro: "Pagamento indisponível." };

  // Reaproveita um Pix igual ainda válido (pessoa voltou e clicou de novo): evita cobrança duplicada.
  const aberto = await db.pedido.findFirst({
    where: {
      usuarioId: usuario.id,
      tipo,
      curriculoId: curriculo?.id ?? null,
      status: "AGUARDANDO",
      pixExpiraEm: { gt: new Date(Date.now() + 10 * 60_000) },
    },
    orderBy: { criadoEm: "desc" },
  });
  if (aberto && tipo === "passe30") return { ok: true, token: aberto.token };

  const preco = precoDe(tipo);
  const pedido = await db.pedido.create({
    data: {
      token: novoToken(),
      tipo,
      valorCentavos: preco.centavos,
      usuarioId: usuario.id,
      curriculoId: curriculo?.id ?? null,
      foto: curriculo ? { area: curriculo.area, modelo: curriculo.modelo, dados: curriculo.dados as object } : undefined,
      modo,
      ip: ctx.ip,
      visitante: ctx.visitante,
      utmSource: ctx.utm?.source ?? null,
      utmMedium: ctx.utm?.medium ?? null,
      utmCampaign: ctx.utm?.campaign ?? null,
      utmContent: ctx.utm?.content ?? null,
    },
  });

  try {
    const expira = new Date(Date.now() + 60 * 60_000);
    if (modo === "demo") {
      await db.pedido.update({
        where: { id: pedido.id },
        data: {
          mpOrderId: `DEMO-${pedido.id}`,
          pixCopiaCola: "00020126DEMO-PIX-SIMULADO-NAO-PAGUE5204000053039865802BR6304DEMO",
          pixExpiraEm: expira,
        },
      });
    } else {
      const pix = await criarPix({
        id: pedido.id,
        valorCentavos: preco.centavos,
        email: usuario.email,
        nome: "Cliente",
        descricao: `${MARCA.nome}: ${preco.titulo}`,
      });
      await db.pedido.update({
        where: { id: pedido.id },
        data: { mpOrderId: pix.mpOrderId, pixCopiaCola: pix.copiaCola, pixQrBase64: pix.qrBase64, pixTicketUrl: pix.ticketUrl, pixExpiraEm: expira },
      });
    }
  } catch (err) {
    console.error("[pedido] falha ao gerar Pix", err);
    await db.pedido.update({ where: { id: pedido.id }, data: { status: "EXPIRADO" } });
    return { ok: false, erro: "Não consegui gerar o Pix agora. Tente de novo em instantes." };
  }

  await registrarEvento({ tipo: "pix_gerado", referencia: tipo, visitante: ctx.visitante, utm: ctx.utm });
  return { ok: true, token: pedido.token };
}

export async function pedidoPorToken(token: string) {
  if (!tokenValido(token)) return null;
  return db.pedido.findUnique({ where: { token } });
}

/** Para onde mandar a pessoa depois que o Pix foi pago */
export async function destinoDoPedido(p: { id: string; tipo: string; curriculoId: string | null }) {
  if (p.tipo === "download") {
    const d = await db.documento.findUnique({ where: { pedidoId: p.id }, select: { id: true } });
    return d ? `/documento/${d.id}` : "/conta";
  }
  if (p.curriculoId) {
    const cv = await db.curriculo.findUnique({ where: { id: p.curriculoId }, select: { token: true } });
    if (cv) return `/baixar/${cv.token}`;
  }
  return "/conta";
}
