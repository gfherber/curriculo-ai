import { z } from "zod";

/**
 * Conteúdo do currículo. Guardamos só o que vai no papel.
 * De propósito NÃO pedimos: CPF, RG, foto, data de nascimento, estado civil, endereço completo.
 * (Não ajudam na vaga, aumentam o risco de discriminação e são dados pessoais desnecessários.)
 */

/**
 * O esquema é tolerante de propósito: o editor salva enquanto a pessoa digita,
 * então um campo inválido ou pela metade (ex.: "03/20") vira vazio em vez de recusar tudo.
 * O editor mostra o aviso do formato na hora, no próprio campo.
 */
const texto = (max: number) =>
  z
    .string()
    .catch("")
    .transform((s) => s.trim().slice(0, max));
const formato = (re: RegExp, max: number) =>
  z
    .string()
    .catch("")
    .transform((s) => s.trim().slice(0, max))
    .transform((s) => (re.test(s) ? s : ""));
const lista = <T extends z.ZodType>(item: T, max: number) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((a) =>
      a.slice(0, max).map((x) => {
        const r = item.safeParse(x && typeof x === "object" ? x : {});
        return (r.success ? r.data : item.parse({})) as z.output<T>;
      }),
    );

export const RE_MES_ANO = /^((0[1-9]|1[0-2])\/\d{4}|\d{4})$/;
export const RE_TELEFONE = /^[\d\s()+-]{8,25}$/;
export const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** "MM/AAAA" ou "AAAA" */
const mesAno = formato(RE_MES_ANO, 7);

export const Experiencia = z.object({
  cargo: texto(80),
  empresa: texto(80),
  cidade: texto(60),
  inicio: mesAno,
  fim: mesAno,
  atual: z.boolean().catch(false),
  /** Uma realização por linha */
  descricao: texto(1200),
});

export const Formacao = z.object({
  curso: texto(100),
  instituicao: texto(100),
  inicio: mesAno,
  fim: mesAno,
  situacao: z.enum(["concluido", "cursando", "trancado"]).catch("concluido"),
});

export const Curso = z.object({
  nome: texto(100),
  instituicao: texto(80),
  ano: formato(/^\d{4}$/, 4),
  horas: formato(/^\d{1,4}$/, 4),
});

export const Idioma = z.object({
  idioma: texto(40),
  nivel: z.enum(["basico", "intermediario", "avancado", "fluente", "nativo"]).catch("intermediario"),
});

export const Atividade = z.object({
  titulo: texto(100),
  descricao: texto(600),
});

export const DadosCurriculo = z.object({
  nome: texto(80),
  cargo: texto(80),
  cidade: texto(60),
  telefone: formato(RE_TELEFONE, 25),
  email: formato(RE_EMAIL, 120).transform((s) => s.toLowerCase()),
  linkedin: texto(120),
  /** Registro profissional (COREN, CRM, CREFITO...). Usado principalmente na área da saúde. */
  registro: texto(60),
  resumo: texto(900),
  experiencias: lista(Experiencia, 12),
  formacoes: lista(Formacao, 8),
  cursos: lista(Curso, 15),
  competencias: z
    .array(z.unknown())
    .catch([])
    .transform((a) => [...new Set(a.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 50)).filter(Boolean))].slice(0, 30)),
  idiomas: lista(Idioma, 8),
  atividades: lista(Atividade, 8),
});

export type DadosCurriculo = z.infer<typeof DadosCurriculo>;
export type Experiencia = z.infer<typeof Experiencia>;
export type Formacao = z.infer<typeof Formacao>;
export type Curso = z.infer<typeof Curso>;
export type Idioma = z.infer<typeof Idioma>;
export type Atividade = z.infer<typeof Atividade>;

export const NIVEIS: Record<z.infer<typeof Idioma>["nivel"], string> = {
  basico: "Básico",
  intermediario: "Intermediário",
  avancado: "Avançado",
  fluente: "Fluente",
  nativo: "Nativo",
};

export const SITUACOES: Record<z.infer<typeof Formacao>["situacao"], string> = {
  concluido: "Concluído",
  cursando: "Cursando",
  trancado: "Trancado",
};

export function curriculoVazio(): DadosCurriculo {
  return DadosCurriculo.parse({});
}

/** Lê o que veio do banco ou do navegador. Nunca lança: o que for inválido volta vazio. */
export function lerDados(valor: unknown): DadosCurriculo {
  const r = DadosCurriculo.safeParse(valor && typeof valor === "object" ? valor : {});
  return r.success ? r.data : curriculoVazio();
}

/** Quanto do currículo está preenchido (0 a 100), para a barra de progresso. */
export function progresso(d: DadosCurriculo) {
  const itens = [
    d.nome.length > 2,
    d.cargo.length > 2,
    !!(d.telefone || d.email),
    d.cidade.length > 1,
    d.resumo.length > 40,
    d.experiencias.length > 0 || d.atividades.length > 0,
    d.formacoes.length > 0,
    d.competencias.length >= 3,
  ];
  return Math.round((itens.filter(Boolean).length / itens.length) * 100);
}
