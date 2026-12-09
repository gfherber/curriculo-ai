import { MARCA } from "@/lib/config";

export const metadata = { title: "Política de reembolso" };

export default function Reembolso() {
  return (
    <div className="container texto-legal" style={{ paddingTop: 20 }}>
      <h1>Política de reembolso</h1>
      <p><small>Última atualização: 9 de dezembro de 2026</small></p>
      <ul>
        <li>
          <strong>Arrependimento:</strong> tu pode pedir o dinheiro de volta em até 7 dias depois da compra, como prevê o Código de Defesa
          do Consumidor (art. 49), sem precisar explicar o motivo.
        </li>
        <li><strong>Problema técnico:</strong> se tu pagou e o PDF não baixou ou saiu com defeito, escreve pra nós. Corrigimos ou devolvemos o valor.</li>
        <li><strong>Pagamento em dobro:</strong> se pagar o mesmo Pix duas vezes, devolvemos a diferença.</li>
      </ul>
      <p>
        Para pedir, manda um e-mail para <a href={`mailto:${MARCA.emailContato}`}>{MARCA.emailContato}</a> com o e-mail da tua conta. A
        devolução é feita pelo Mercado Pago, para a mesma conta que fez o Pix, em até 7 dias úteis depois da confirmação.
      </p>
    </div>
  );
}
