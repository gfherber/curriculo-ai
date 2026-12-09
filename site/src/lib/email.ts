import { emailDemo, emProducao, MARCA } from "./config";

/**
 * Envio do código de login.
 * O provedor de e-mail será escolhido junto com a hospedagem (comparando custo e uso comercial).
 * Até lá: fora de produção, o código só aparece na tela e no log; em produção o site nem sobe sem provedor.
 */
export async function enviarCodigo(email: string, codigo: string) {
  if (emailDemo()) {
    if (emProducao()) throw new Error("Envio de e-mail não configurado");
    console.log(`[email demo] código para ${email.replace(/(.).*@/, "$1***@")}: ${codigo}`);
    return;
  }
  throw new Error(`Provedor de e-mail "${process.env.EMAIL_PROVEDOR}" ainda não implementado (${MARCA.nome})`);
}
