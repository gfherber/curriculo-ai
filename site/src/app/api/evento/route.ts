import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ehRobo, registrarEvento, lerUtmCookie, type Utm } from "@/lib/analytics";
import { COOKIE_UTM, COOKIE_VISITANTE } from "@/lib/requisicao";

const limpa = (v: unknown) => (typeof v === "string" && v ? v.slice(0, 80) : null);

export async function POST(req: Request) {
  if (ehRobo(req.headers.get("user-agent"))) return new NextResponse(null, { status: 204 });
  let corpo: { tipo?: string; caminho?: string; utm?: Utm | null };
  try {
    corpo = await req.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (corpo.tipo !== "visita") return new NextResponse(null, { status: 400 });

  const c = await cookies();
  let visitante = c.get(COOKIE_VISITANTE)?.value;
  const res = new NextResponse(null, { status: 204 });
  const opcoes = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };
  if (!visitante || !/^[A-Za-z0-9_-]{16,32}$/.test(visitante)) {
    visitante = randomBytes(12).toString("base64url");
    res.cookies.set(COOKIE_VISITANTE, visitante, { ...opcoes, maxAge: 60 * 60 * 24 * 180 });
  }

  // Primeiro toque: a origem com UTM fica por 30 dias, sem ser sobrescrita por visitas diretas.
  let utm = lerUtmCookie(c.get(COOKIE_UTM)?.value);
  if (corpo.utm?.source) {
    utm = { source: limpa(corpo.utm.source), medium: limpa(corpo.utm.medium), campaign: limpa(corpo.utm.campaign), content: limpa(corpo.utm.content) };
    res.cookies.set(COOKIE_UTM, JSON.stringify(utm), { ...opcoes, maxAge: 60 * 60 * 24 * 30 });
  }

  await registrarEvento({ tipo: "visita", visitante, caminho: limpa(corpo.caminho), utm });
  return res;
}
