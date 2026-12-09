"use client";

import { area as areaPorId } from "@/lib/curriculo/areas";
import { MODELOS } from "@/lib/curriculo/modelos";

export function SeletorModelo({ area, valor, aoMudar }: { area: string; valor: string; aoMudar: (id: string) => void }) {
  const ordem = areaPorId(area)?.modelos ?? MODELOS.map((m) => m.id);
  const lista = ordem.map((id) => MODELOS.find((m) => m.id === id)!).filter(Boolean);
  return (
    <div className="modelos" role="radiogroup" aria-label="Modelo do currículo">
      {lista.map((m, i) => (
        <button
          key={m.id}
          type="button"
          role="radio"
          aria-checked={valor === m.id}
          className={`modelo-op ${valor === m.id ? "ativo" : ""}`}
          onClick={() => aoMudar(m.id)}
        >
          {m.nome}
          <small>{i === 0 ? "recomendado" : m.fonte === "serif" ? "serifado" : m.id === "compacto" ? "cabe mais" : "uma coluna"}</small>
        </button>
      ))}
    </div>
  );
}
