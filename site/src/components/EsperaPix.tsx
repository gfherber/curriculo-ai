"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Mostra o Pix copia e cola e pergunta ao servidor se já foi pago (o servidor confere no Mercado Pago). */
export function EsperaPix(props: { token: string; copiaCola: string; demo: boolean; expiraEm: string | null }) {
  const router = useRouter();
  const [copiado, setCopiado] = useState(false);
  const [pago, setPago] = useState(false);
  const [simulando, setSimulando] = useState(false);
  const inicio = useRef(Date.now());

  useEffect(() => {
    let ativo = true;
    let t: ReturnType<typeof setTimeout>;
    async function checar() {
      try {
        const r = await fetch(`/api/pedido/${props.token}/status`, { cache: "no-store" });
        const j = (await r.json()) as { status: string; destino: string | null };
        if (!ativo) return;
        if (j.status === "PAGO" && j.destino) {
          setPago(true);
          return router.replace(j.destino);
        }
        if (j.status === "EXPIRADO") return router.refresh();
      } catch {}
      const decorrido = Date.now() - inicio.current;
      if (ativo && decorrido < 70 * 60_000) t = setTimeout(checar, decorrido < 10 * 60_000 ? 4000 : 10000);
    }
    t = setTimeout(checar, 3000);
    const aoVoltar = () => document.visibilityState === "visible" && checar();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      ativo = false;
      clearTimeout(t);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [props.token, router]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(props.copiaCola);
    } catch {
      const area = document.getElementById("codigo-pix") as HTMLTextAreaElement | null;
      area?.select();
      document.execCommand("copy");
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  async function simular() {
    setSimulando(true);
    const r = await fetch(`/api/pedido/${props.token}/simular`, { method: "POST" });
    const j = (await r.json().catch(() => ({}))) as { destino?: string };
    router.replace(j.destino ?? "/conta");
  }

  return (
    <div className="copia-cola pilha">
      <code aria-label="Código Pix copia e cola">{props.copiaCola}</code>
      <textarea id="codigo-pix" className="sr-only" readOnly value={props.copiaCola} aria-hidden="true" tabIndex={-1} />
      <button className="botao botao-largo" onClick={copiar} type="button">
        {copiado ? "Código copiado ✓" : "Copiar código Pix"}
      </button>
      <div className="status-pix" role="status" aria-live="polite">
        <span className="pulso" aria-hidden="true" />
        {pago ? "Pagamento confirmado! Abrindo teu PDF..." : "Aguardando o pagamento..."}
      </div>
      {props.expiraEm && (
        <small className="suave">
          Válido até {new Date(props.expiraEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}.
        </small>
      )}
      {props.demo && (
        <button className="botao botao-sec botao-largo" onClick={simular} disabled={simulando} type="button" data-testid="simular">
          {simulando ? "Simulando..." : "Simular pagamento (modo demonstração)"}
        </button>
      )}
    </div>
  );
}
