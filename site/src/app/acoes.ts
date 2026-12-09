"use server";

import { redirect } from "next/navigation";
import { apagarUsuarios, confirmarCodigo, lembrarRascunho, pedirCodigo, sair, usuarioAtual } from "@/lib/conta";
import { abrirCurriculo, criarCurriculo } from "@/lib/curriculos";
import { baixarComPasse } from "@/lib/documentos";
import { criarPedido } from "@/lib/pedidos";
import { contexto } from "@/lib/requisicao";
import type { TipoPedido } from "@/lib/config";

/** Só aceita voltar para um caminho do próprio site (evita redirecionar para fora). */
function caminhoSeguro(v: unknown) {
  const s = typeof v === "string" ? v : "";
  return /^\/(?!\/)[A-Za-z0-9/_-]*$/.test(s) ? s : "/conta";
}

export async function acaoCriarCurriculo(form: FormData) {
  const ctx = await contexto();
  const u = await usuarioAtual();
  const r = await criarCurriculo(String(form.get("area") ?? ""), u, ctx);
  if (!r.ok) redirect(`/?erro=${encodeURIComponent(r.erro)}`);
  if (!u) await lembrarRascunho(r.token);
  redirect(`/cv/${r.token}`);
}

export type EstadoEntrar = { etapa: "email" | "codigo"; email?: string; erro?: string; codigoDemo?: string; volta: string };

export async function acaoEntrar(estado: EstadoEntrar, form: FormData): Promise<EstadoEntrar> {
  const volta = caminhoSeguro(form.get("volta") ?? estado.volta);
  const ctx = await contexto();
  if (form.get("acao") === "trocar") return { etapa: "email", volta };
  if (estado.etapa === "email" || form.get("acao") === "reenviar") {
    const email = form.get("email") ?? estado.email;
    const r = await pedirCodigo(email, ctx.ip);
    if (!r.ok) return { ...estado, erro: r.erro, volta };
    return { etapa: "codigo", email: r.email, codigoDemo: r.codigoDemo, volta };
  }
  const r = await confirmarCodigo(estado.email, form.get("codigo"), ctx);
  if (!r.ok) return { ...estado, erro: r.erro, volta };
  redirect(volta);
}

export async function acaoSair() {
  await sair();
  redirect("/");
}

export async function acaoApagarConta(form: FormData) {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  if (String(form.get("confirmacao") ?? "").trim().toUpperCase() !== "APAGAR") redirect("/conta?erro=confirmacao");
  await sair();
  await apagarUsuarios([u.id]);
  redirect("/?apagada=1");
}

export async function acaoComprar(form: FormData) {
  const u = await usuarioAtual();
  const token = String(form.get("token") ?? "");
  if (!u) redirect(`/entrar?volta=/baixar/${token}`);
  const tipo = String(form.get("tipo")) as TipoPedido;
  if (tipo !== "download" && tipo !== "passe30") redirect(`/baixar/${token}`);
  const a = await abrirCurriculo(token, u);
  if (!a.ok) redirect("/conta");
  const r = await criarPedido(tipo, u, { id: a.cv.id, area: a.cv.area, modelo: a.cv.modelo, dados: a.dados }, await contexto());
  if (!r.ok) redirect(`/baixar/${token}?erro=${encodeURIComponent(r.erro)}`);
  redirect(`/pagar/${r.token}`);
}

export async function acaoBaixarComPasse(form: FormData) {
  const u = await usuarioAtual();
  const token = String(form.get("token") ?? "");
  if (!u) redirect(`/entrar?volta=/baixar/${token}`);
  const a = await abrirCurriculo(token, u);
  if (!a.ok) redirect("/conta");
  const d = await baixarComPasse(u, { id: a.cv.id, area: a.cv.area, modelo: a.cv.modelo, dados: a.dados });
  if (!d) redirect(`/baixar/${token}`);
  redirect(`/documento/${d.id}`);
}
