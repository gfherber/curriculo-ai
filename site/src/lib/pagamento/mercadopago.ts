import { MercadoPagoConfig, Order, WebhookSignatureValidator } from "mercadopago";
import { valorApi } from "../config";

/**
 * Integração com a Orders API do Mercado Pago (Checkout Transparente, Pix).
 * Documentação conferida em dez/2026:
 * - criar: POST /v1/orders com payment_method { id: "pix", type: "bank_transfer" }
 * - pago: status "processed" + status_detail "accredited"
 * - webhook: header x-signature (ts, v1) = HMAC-SHA256 de "id:{data.id};request-id:{x-request-id};ts:{ts};"
 * - teste: payer.first_name = "APRO" faz a order de teste ser aprovada sozinha
 */

function cliente(env = process.env) {
  const accessToken = env.MP_ACCESS_TOKEN;
  if (!accessToken) throw new Error("Sem MP_ACCESS_TOKEN");
  return new Order(new MercadoPagoConfig({ accessToken, options: { timeout: 10_000 } }));
}

export type CobrancaPix = {
  mpOrderId: string;
  copiaCola: string;
  qrBase64: string | null;
  ticketUrl: string | null;
};

export async function criarPix(
  p: { id: string; valorCentavos: number; email: string; nome: string; descricao: string },
  env = process.env,
): Promise<CobrancaPix> {
  const aprovarTeste = env.MP_AMBIENTE !== "producao" && env.MP_TESTE_APROVAR === "true";
  const valor = valorApi(p.valorCentavos);
  const o = await cliente(env).create({
    body: {
      type: "online",
      external_reference: p.id,
      total_amount: valor,
      processing_mode: "automatic",
      description: p.descricao,
      transactions: {
        payments: [
          {
            amount: valor,
            payment_method: { id: "pix", type: "bank_transfer" },
            expiration_time: "PT1H",
          },
        ],
      },
      payer: { email: p.email, first_name: aprovarTeste ? "APRO" : p.nome.slice(0, 60) },
    },
    requestOptions: { idempotencyKey: `pedido-${p.id}` },
  });
  const pm = o.transactions?.payments?.[0]?.payment_method;
  if (!o.id || !pm?.qr_code) throw new Error("Mercado Pago não devolveu o Pix");
  return {
    mpOrderId: o.id,
    copiaCola: pm.qr_code,
    qrBase64: pm.qr_code_base64 || null,
    ticketUrl: pm.ticket_url || null,
  };
}

export type SituacaoMP = {
  mpOrderId: string;
  externalReference: string | null;
  status: string;
  statusDetail: string;
  total: string | null;
  pago: string | null;
};

export async function consultarPix(mpOrderId: string, env = process.env): Promise<SituacaoMP> {
  const o = await cliente(env).get({ id: mpOrderId });
  const pagamento = o.transactions?.payments?.[0];
  return {
    mpOrderId: o.id ?? mpOrderId,
    externalReference: o.external_reference ?? null,
    status: o.status ?? "",
    statusDetail: o.status_detail ?? "",
    total: o.total_amount ?? null,
    pago: o.total_paid_amount ?? pagamento?.paid_amount ?? null,
  };
}

export function assinaturaValida(
  a: { xSignature: string | null; xRequestId: string | null; dataId: string | null },
  secret: string,
): boolean {
  try {
    WebhookSignatureValidator.validate({
      xSignature: a.xSignature ?? undefined,
      xRequestId: a.xRequestId ?? undefined,
      // A documentação do Mercado Pago manda usar o data.id em minúsculas no manifesto
      // (ex.: ORD01... vira ord01...). O SDK não faz essa conversão.
      dataId: a.dataId?.toLowerCase() ?? undefined,
      secret,
    });
    return true;
  } catch (err) {
    // Motivo sem dados sensíveis (ex.: signature_mismatch = segredo errado; missing_signature_header = sem assinatura)
    console.warn("[webhook] assinatura recusada:", (err as { reason?: string }).reason ?? "desconhecido");
    return false;
  }
}
