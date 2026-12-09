import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/conta";
import { Entrar } from "./Entrar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entrar", robots: { index: false, follow: false } };

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const { volta } = await searchParams;
  const destino = volta && /^\/(?!\/)[A-Za-z0-9/_-]*$/.test(volta) ? volta : "/conta";
  if (await usuarioAtual()) redirect(destino);
  return (
    <div className="container" style={{ paddingTop: 24, maxWidth: 460 }}>
      {destino.startsWith("/baixar/") && (
        <p className="ok">Teu currículo está salvo. Cria a conta (só o e-mail) pra baixar e poder voltar depois.</p>
      )}
      <Entrar volta={destino} />
    </div>
  );
}
