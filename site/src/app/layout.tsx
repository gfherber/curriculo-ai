import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Rastreio } from "@/components/Rastreio";
import { MARCA, siteUrl } from "@/lib/config";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${MARCA.nome}: currículo pronto em minutos`, template: `%s · ${MARCA.nome}` },
  description: MARCA.slogan,
  openGraph: { title: MARCA.nome, description: MARCA.slogan, locale: "pt_BR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

function Logo() {
  const [antes, depois] = MARCA.nome.split(".");
  return (
    <Link href="/" className="logo">
      {antes}
      {depois !== undefined && <b>.{depois}</b>}
    </Link>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="topo">
          <div className="container container-largo">
            <Logo />
            <nav>
              <Link href="/conta">Minha conta</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="rodape">
          <div className="container container-largo">
            <nav>
              <Link href="/termos">Termos de uso</Link>
              <Link href="/privacidade">Privacidade</Link>
              <Link href="/reembolso">Reembolso</Link>
              <Link href="/contato">Contato</Link>
            </nav>
            <p style={{ margin: 0 }}>
              {MARCA.nome} monta currículos a partir do que tu digita. Não somos agência de empregos e não garantimos vaga nem
              entrevista.
            </p>
          </div>
        </footer>
        <Rastreio />
      </body>
    </html>
  );
}
