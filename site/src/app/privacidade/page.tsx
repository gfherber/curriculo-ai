import { MARCA } from "@/lib/config";

export const metadata = { title: "Política de privacidade" };

export default function Privacidade() {
  const email = <a href={`mailto:${MARCA.emailContato}`}>{MARCA.emailContato}</a>;
  return (
    <div className="container texto-legal" style={{ paddingTop: 20 }}>
      <h1>Política de privacidade</h1>
      <p><small>Última atualização: 9 de dezembro de 2026 · Lei Geral de Proteção de Dados (Lei 13.709/2018)</small></p>

      <h2>Quem cuida dos teus dados</h2>
      <p>
        Controlador: {MARCA.responsavel} ({MARCA.documento}, {MARCA.cidadeUf}), responsável pelo {MARCA.nome}. Contato do
        encarregado: {email}.
      </p>

      <h2>O que coletamos e para quê</h2>
      <ul>
        <li>
          <strong>Conteúdo do currículo</strong> (nome, contato, cidade, experiências, formação, competências): para montar, mostrar
          e gerar o teu currículo. Base legal: execução de contrato. Não pedimos CPF, RG, foto, data de nascimento nem estado civil.
        </li>
        <li><strong>E-mail</strong>: para entrar na conta (código de acesso) e vincular as tuas compras. Base legal: execução de contrato.</li>
        <li>
          <strong>PDF do LinkedIn</strong>, se tu usar a importação: é lido na hora para preencher os campos e descartado. Não guardamos o arquivo.
        </li>
        <li>
          <strong>Dados do pagamento</strong> (identificador, valor e status do Pix): para liberar o download e cumprir obrigações legais.
          Não recebemos dados bancários: o Pix é processado pelo Mercado Pago.
        </li>
        <li><strong>Endereço IP</strong>: para segurança e prevenção de abuso. Base legal: legítimo interesse.</li>
        <li>
          <strong>Métricas</strong>: um identificador aleatório de visitante e a origem da visita (parâmetros UTM), em cookies próprios, para
          contar visitas e vendas. Não usamos Google Analytics, pixel de anúncios ou rastreadores de terceiros.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        Usamos só cookies próprios e necessários: sessão da conta, rascunho do currículo feito antes de entrar, identificador de
        visitante e origem da visita.
      </p>

      <h2>Com quem compartilhamos</h2>
      <ul>
        <li><strong>Mercado Pago</strong>: e-mail e valor, para emitir e confirmar o Pix.</li>
        <li><strong>Envio de e-mail</strong>: o teu e-mail, para mandar o código de acesso.</li>
        <li><strong>Hospedagem e banco de dados</strong>: provedores que guardam o site e os dados em nosso nome.</li>
      </ul>
      <p>Não vendemos nem alugamos dados pessoais e não usamos o teu currículo para treinar inteligência artificial.</p>

      <h2>Por quanto tempo</h2>
      <ul>
        <li>Conta, currículos e downloads: apagados automaticamente {MARCA.diasRetencao} dias depois do teu último acesso.</li>
        <li>Rascunho feito sem conta: apagado {MARCA.diasRetencao} dias depois da última edição.</li>
        <li>Pix não pago: apagado em {MARCA.diasRetencao} dias.</li>
        <li>
          Pagamentos: o registro financeiro (valor, data e identificador do Mercado Pago, sem o conteúdo do currículo) é mantido pelo
          prazo exigido pela lei fiscal.
        </li>
      </ul>

      <h2>Teus direitos</h2>
      <p>
        Tu pode apagar a conta a qualquer momento em <a href="/conta">Minha conta</a>. Também pode pedir confirmação, acesso, correção,
        portabilidade ou informações sobre compartilhamento pelo e-mail {email}. Respondemos em até 15 dias. Tu também pode reclamar à
        ANPD (gov.br/anpd).
      </p>

      <h2>Segurança</h2>
      <p>
        Conexão criptografada (HTTPS), entrada por código de uso único (guardado só como hash), links de currículo com 256 bits aleatórios
        e chaves de acesso guardadas fora do código.
      </p>
    </div>
  );
}
