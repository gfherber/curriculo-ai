"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Registra a visita (uma vez por página) e guarda a origem UTM do primeiro acesso. Sem serviços de terceiros. */
export function Rastreio() {
  const caminho = usePathname();
  useEffect(() => {
    if (caminho.startsWith("/painel")) return;
    const q = new URLSearchParams(window.location.search);
    const utm = {
      source: q.get("utm_source"),
      medium: q.get("utm_medium"),
      campaign: q.get("utm_campaign"),
      content: q.get("utm_content"),
    };
    const corpo = JSON.stringify({ tipo: "visita", caminho, utm: utm.source ? utm : null });
    fetch("/api/evento", { method: "POST", body: corpo, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
  }, [caminho]);
  return null;
}
