"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { COOKIE_ADMIN, criarSessao, sessaoValida, tentarLogin } from "@/lib/admin";
import { emProducao } from "@/lib/config";
import { consultarEAtualizar } from "@/lib/pagamento/processar";
import { ipDaRequisicao } from "@/lib/requisicao";

export async function exigirAdmin() {
  const c = await cookies();
  if (!sessaoValida(c.get(COOKIE_ADMIN)?.value)) redirect("/painel");
}

export async function entrar(_: string | undefined, form: FormData): Promise<string | undefined> {
  const r = await tentarLogin(String(form.get("senha") ?? ""), await ipDaRequisicao());
  if (r === "bloqueado") return "Muitas tentativas erradas. Espere 15 minutos.";
  if (r === "errada") return "Senha incorreta.";
  (await cookies()).set(COOKIE_ADMIN, criarSessao(), {
    httpOnly: true,
    secure: emProducao() || process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/painel",
    maxAge: 12 * 60 * 60,
  });
  redirect("/painel");
}

export async function sair() {
  (await cookies()).delete({ name: COOKIE_ADMIN, path: "/painel" });
  redirect("/painel");
}

export async function acaoConsultar(form: FormData) {
  await exigirAdmin();
  try {
    await consultarEAtualizar(String(form.get("id")));
  } catch (e) {
    console.error("[painel] consulta falhou", e);
  }
  revalidatePath("/painel");
}
