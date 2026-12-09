import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assinaturaValida } from "@/lib/pagamento/mercadopago";
import { consultarEAtualizar } from "@/lib/pagamento/processar";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * Webhook do Mercado Pago (tópico Order).
 * 1. Valida a assinatura x-signature (HMAC com o segredo do painel).
 * 2. Não confia no corpo: consulta status e valor direto na API.
 * 3. A troca para PAGO é atômica, então notificações repetidas não processam duas vezes.
 */
export async function POST(req: Request) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return new NextResponse("webhook não configurado", { status: 503 });

  const url = new URL(req.url);
  const dataId = url.searchParams.get("data.id");
  const xSignature = req.headers.get("x-signature");
  const xRequestId = req.headers.get("x-request-id");

  if (!assinaturaValida({ xSignature, xRequestId, dataId }, secret)) {
    return new NextResponse("assinatura inválida", { status: 401 });
  }
  if (!dataId) return NextResponse.json({ ok: true, ignorado: "sem data.id" });

  let acao: string | null = null;
  try {
    acao = ((await req.json()) as { action?: string }).action ?? null;
  } catch {}

  const pedido = await db.pedido.findUnique({ where: { mpOrderId: dataId } });
  let resultado = "pedido desconhecido";
  if (pedido) {
    try {
      resultado = await consultarEAtualizar(pedido.id);
    } catch (err) {
      console.error("[webhook] falha ao consultar a order", err);
      return new NextResponse("tente de novo", { status: 500 }); // o Mercado Pago reenvia
    }
  }
  if (xRequestId) {
    await db.webhookRecebido
      .create({ data: { requestId: xRequestId.slice(0, 120), mpOrderId: dataId, acao, resultado } })
      .catch(() => {}); // repetido: já registrado
  }
  return NextResponse.json({ ok: true });
}
