export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { garantirConfig, modoPagamento, emProducao } = await import("@/lib/config");
  // Em produção, configuração inválida (inclusive modo demo) impede o servidor de subir.
  garantirConfig();
  console.log(`[curriculo] modo de pagamento: ${modoPagamento()}${emProducao() ? " (produção)" : ""}`);
}
