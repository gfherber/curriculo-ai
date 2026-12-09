import { acaoCriarCurriculo } from "./acoes";
import { AREAS } from "@/lib/curriculo/areas";
import { MARCA, reais } from "@/lib/config";

export default async function Inicio({ searchParams }: { searchParams: Promise<{ erro?: string; apagada?: string }> }) {
  const q = await searchParams;
  const { download, passe30 } = MARCA.precos;
  return (
    <div className="container">
      {q.apagada && <p className="ok" style={{ marginTop: 16 }}>Tua conta e teus currículos foram apagados.</p>}
      <section className="heroi">
        <h1>Teu currículo pronto em 10 minutos</h1>
        <p>Preenche no celular, vê na hora e baixa em PDF do jeito que os sistemas de recrutamento leem. Começa grátis.</p>
      </section>

      <section id="areas" style={{ marginTop: 8 }}>
        <h2>Escolhe tua área</h2>
        {q.erro && <p className="erro">{q.erro}</p>}
        <form action={acaoCriarCurriculo} className="areas">
          {AREAS.map((a) => (
            <button key={a.id} name="area" value={a.id} className="area-botao" data-testid={`area-${a.id}`}>
              <span className="cor" style={{ background: a.cor }} aria-hidden="true" />
              <div>
                <b>{a.nome}</b>
                <span>{a.chamada}</span>
              </div>
            </button>
          ))}
        </form>
      </section>

      <section>
        <h2>Como funciona</h2>
        <ol className="passos">
          <li>Escolhe a área e preenche em etapas curtas, ou importa do LinkedIn.</li>
          <li>Vê a prévia na hora e troca de modelo quantas vezes quiser. Grátis.</li>
          <li>Gostou? Paga no Pix e baixa o PDF sem marca d&apos;água.</li>
        </ol>
      </section>

      <section>
        <h2>Preço</h2>
        <div className="precos">
          <div className="cartao preco">
            <span className="suave">{download.titulo}</span>
            <b>{reais(download.centavos)}</b>
            <small>{download.resumo}</small>
          </div>
          <div className="cartao preco" style={{ borderColor: "var(--azul)" }}>
            <span className="suave">{passe30.titulo}</span>
            <b>{reais(passe30.centavos)}</b>
            <small>{passe30.resumo}</small>
          </div>
        </div>
        <p className="suave" style={{ fontSize: "0.88rem", marginTop: 10 }}>Pagamento único no Pix. Sem assinatura, sem renovação automática.</p>
      </section>

      <section className="pilha">
        <h2>Dúvidas</h2>
        <details>
          <summary>O que é currículo &quot;compatível com ATS&quot;?</summary>
          <p>
            Muitas empresas usam sistemas que leem o currículo antes de uma pessoa. Nossos modelos têm uma coluna, texto de verdade
            (não é imagem), sem tabelas nem ícones. É o formato que esses sistemas leem melhor.
          </p>
        </details>
        <details>
          <summary>Preciso criar conta?</summary>
          <p>Pra montar e ver a prévia, não. Pra baixar, sim: só o e-mail e um código de 6 números. Sem senha.</p>
        </details>
        <details>
          <summary>Vocês garantem que eu vou ser chamado?</summary>
          <p>Não. A gente ajuda a apresentar bem o que tu já fez. A decisão é sempre da empresa.</p>
        </details>
        <details>
          <summary>O que acontece com meus dados?</summary>
          <p>
            Guardamos só o que vai no currículo e o teu e-mail. Tu pode apagar a conta quando quiser, e ela é apagada sozinha depois de{" "}
            {MARCA.diasRetencao} dias sem uso.
          </p>
        </details>
      </section>
    </div>
  );
}
