import { db } from "./db";

export type TipoEvento = "visita" | "cv_iniciado" | "conta_criada" | "pix_gerado" | "pix_pago" | "download";

export type Utm = {
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  content?: string | null;
};

const corta = (v?: string | null) => (v ? v.slice(0, 80) : null);

export async function registrarEvento(e: {
  tipo: TipoEvento;
  visitante?: string | null;
  caminho?: string | null;
  referencia?: string | null;
  utm?: Utm | null;
}) {
  try {
    await db.evento.create({
      data: {
        tipo: e.tipo,
        visitante: corta(e.visitante),
        caminho: corta(e.caminho),
        referencia: e.referencia ?? null,
        utmSource: corta(e.utm?.source),
        utmMedium: corta(e.utm?.medium),
        utmCampaign: corta(e.utm?.campaign),
        utmContent: corta(e.utm?.content),
      },
    });
  } catch (err) {
    // Métrica nunca derruba venda.
    console.error("[analytics]", err);
  }
}

export function lerUtmCookie(valor?: string): Utm | null {
  if (!valor) return null;
  try {
    const u = JSON.parse(valor) as Utm;
    return { source: u.source ?? null, medium: u.medium ?? null, campaign: u.campaign ?? null, content: u.content ?? null };
  } catch {
    return null;
  }
}

export function ehRobo(ua: string | null) {
  return !ua || /bot|crawl|spider|preview|facebookexternalhit|headless|lighthouse|curl|wget/i.test(ua);
}
