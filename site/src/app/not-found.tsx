import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <div className="container" style={{ paddingTop: 30 }}>
      <h1>Página não encontrada</h1>
      <Link href="/" className="botao">Ir para o início</Link>
    </div>
  );
}
