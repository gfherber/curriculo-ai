import { MARCA, reais } from "@/lib/config";

export const metadata = { title: "Termos de uso" };

export default function Termos() {
  const { download, passe30 } = MARCA.precos;
  return (
    <div className="container texto-legal" style={{ paddingTop: 20 }}>
      <h1>Termos de uso</h1>
      <p><small>Última atualização: 9 de dezembro de 2026</small></p>

      <h2>O serviço</h2>
      <p>
        O {MARCA.nome} é uma ferramenta para montar currículos. Tu escreve o conteúdo, escolhe um modelo, vê a prévia grátis e, se
        quiser, paga para baixar o PDF sem marca d&apos;água. Responsável: {MARCA.responsavel} ({MARCA.documento}, {MARCA.cidadeUf}).
      </p>

      <h2>O que não prometemos</h2>
      <p>
        Não somos agência de empregos. Não garantimos entrevista, contratação ou salário. Os modelos seguem boas práticas para sistemas de
        recrutamento (ATS), mas cada empresa usa o seu sistema e seus critérios.
      </p>

      <h2>Teu conteúdo</h2>
      <p>
        Tu é responsável pelo que escreve no currículo, que deve ser verdadeiro. O conteúdo é teu: só usamos para montar e entregar o
        currículo, como explicado na <a href="/privacidade">Política de privacidade</a>.
      </p>

      <h2>Preços e pagamento</h2>
      <ul>
        <li><strong>{download.titulo}</strong>: {reais(download.centavos)}. Libera o PDF do currículo como estava na hora do pagamento. Tu pode baixar de novo essa mesma versão pela tua conta enquanto ela existir.</li>
        <li><strong>{passe30.titulo}</strong>: {reais(passe30.centavos)}. Downloads ilimitados, de qualquer currículo da tua conta, por {MARCA.diasPasse} dias corridos a partir da confirmação do Pix. Não renova sozinho.</li>
      </ul>
      <p>O pagamento é por Pix, processado pelo Mercado Pago. O preço mostrado na hora do Pix é o que vale.</p>

      <h2>Conta</h2>
      <p>
        A conta usa só o e-mail e um código de acesso. Ela é apagada automaticamente após {MARCA.diasRetencao} dias sem uso, junto com os
        currículos e downloads. Baixa teus PDFs antes disso. Tu pode apagar a conta quando quiser.
      </p>

      <h2>Uso proibido</h2>
      <p>Não é permitido usar o serviço para fraude, para montar currículo de outra pessoa sem autorização ou para tentar burlar o pagamento.</p>

      <h2>Reembolso e contato</h2>
      <p>
        Veja a <a href="/reembolso">Política de reembolso</a>. Dúvidas: <a href={`mailto:${MARCA.emailContato}`}>{MARCA.emailContato}</a>.
      </p>
    </div>
  );
}
