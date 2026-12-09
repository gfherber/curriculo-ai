"use client";

import { useActionState } from "react";
import { acaoEntrar, type EstadoEntrar } from "../acoes";

export function Entrar({ volta }: { volta: string }) {
  const [estado, acao, enviando] = useActionState<EstadoEntrar, FormData>(acaoEntrar, { etapa: "email", volta });
  return (
    <form action={acao} className="cartao pilha">
      <input type="hidden" name="volta" value={estado.volta} />
      {estado.etapa === "email" ? (
        <>
          <h1 style={{ fontSize: "1.6rem" }}>Entrar ou criar conta</h1>
          <p className="suave" style={{ margin: 0 }}>Só o e-mail. A gente manda um código de 6 números. Sem senha.</p>
          <div className="campo">
            <label htmlFor="email">E-mail</label>
            <input id="email" name="email" type="email" inputMode="email" autoComplete="email" required maxLength={120} defaultValue={estado.email} />
          </div>
          {estado.erro && <p className="erro" style={{ margin: 0 }}>{estado.erro}</p>}
          <button className="botao botao-largo" disabled={enviando}>{enviando ? "Enviando..." : "Receber código"}</button>
          <small>Ao continuar, tu concorda com os <a href="/termos">Termos</a> e a <a href="/privacidade">Política de Privacidade</a>.</small>
        </>
      ) : (
        <>
          <h1 style={{ fontSize: "1.6rem" }}>Digita o código</h1>
          <p className="suave" style={{ margin: 0 }}>
            Mandamos para <b>{estado.email}</b>. Olha também o spam. Vale por 10 minutos.
          </p>
          {estado.codigoDemo && (
            <p className="aviso" style={{ margin: 0 }} data-testid="codigo-demo">
              Modo demonstração (sem e-mail configurado): o código é <b>{estado.codigoDemo}</b>
            </p>
          )}
          <div className="campo">
            <label htmlFor="codigo">Código</label>
            <input
              id="codigo"
              name="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              style={{ fontSize: "1.5rem", letterSpacing: "0.3em", textAlign: "center" }}
            />
          </div>
          {estado.erro && <p className="erro" style={{ margin: 0 }}>{estado.erro}</p>}
          <button className="botao botao-largo" name="acao" value="confirmar" disabled={enviando}>{enviando ? "Conferindo..." : "Entrar"}</button>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <button className="botao-texto" name="acao" value="trocar" formNoValidate>Trocar e-mail</button>
            <button className="botao-texto" name="acao" value="reenviar" formNoValidate>Mandar outro código</button>
          </div>
        </>
      )}
    </form>
  );
}
