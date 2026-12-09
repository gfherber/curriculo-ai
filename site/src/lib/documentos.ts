import { passeAtivo } from "./conta";
import { montarDocumento } from "./curriculo/documento";
import { lerDados } from "./curriculo/tipos";
import { MARCA } from "./config";
import { db } from "./db";
import { gerarPdf } from "./pdf/gerar";

/** Com o plano de 30 dias ativo: libera um download do currículo como está agora. */
export async function baixarComPasse(usuario: { id: string; passeAte: Date | null }, cv: { id: string; area: string; modelo: string; dados: unknown }) {
  if (!passeAtivo(usuario)) return null;
  return db.documento.create({
    data: { usuarioId: usuario.id, curriculoId: cv.id, origem: "passe", area: cv.area, modelo: cv.modelo, dados: cv.dados as object },
  });
}

export async function documentoDoUsuario(id: string, usuarioId: string) {
  if (!/^[a-z0-9]{20,32}$/.test(id)) return null;
  const d = await db.documento.findUnique({ where: { id } });
  return d && d.usuarioId === usuarioId ? d : null;
}

export async function pdfDoDocumento(d: { area: string; modelo: string; dados: unknown }) {
  const dados = lerDados(d.dados);
  return gerarPdf(montarDocumento(dados, d.area, d.modelo), {
    titulo: `Currículo - ${dados.nome || "sem nome"}`,
    autor: dados.nome,
    produtor: MARCA.nome,
  });
}
