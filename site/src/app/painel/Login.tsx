"use client";

import { useActionState } from "react";
import { entrar } from "./acoes";

export function Login() {
  const [erro, acao, enviando] = useActionState(entrar, undefined);
  return (
    <form action={acao} className="cartao pilha" style={{ maxWidth: 380, margin: "40px auto" }}>
      <h2>Painel</h2>
      <div className="campo">
        <label htmlFor="senha">Senha</label>
        <input id="senha" name="senha" type="password" required autoComplete="current-password" />
      </div>
      {erro && <p className="erro">{erro}</p>}
      <button className="botao botao-largo" disabled={enviando}>Entrar</button>
    </form>
  );
}
