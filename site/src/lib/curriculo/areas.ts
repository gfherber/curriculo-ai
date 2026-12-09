/** Áreas atendidas: cada uma tem ordem de seções, modelos recomendados, cor e sugestões próprias. */

export type SecaoId = "resumo" | "experiencias" | "formacoes" | "cursos" | "competencias" | "idiomas" | "atividades";

export type AreaId = "administrativo" | "vendas" | "ti" | "saude" | "primeiro-emprego";

export type Area = {
  id: AreaId;
  nome: string;
  chamada: string;
  /** cor de destaque dos modelos nesta área (só em títulos e linhas; o texto continua preto) */
  cor: string;
  ordem: SecaoId[];
  modelos: string[];
  exemplosCargo: string[];
  exemploResumo: string;
  competencias: string[];
  dicaExperiencia: string;
  pedeRegistro: boolean;
};

const ORDEM_PADRAO: SecaoId[] = ["resumo", "experiencias", "formacoes", "cursos", "competencias", "idiomas", "atividades"];

export const AREAS: Area[] = [
  {
    id: "administrativo",
    nome: "Administrativo",
    chamada: "Auxiliar, assistente, recepção, financeiro, RH",
    cor: "#1f4e79",
    ordem: ORDEM_PADRAO,
    modelos: ["classico", "tradicional", "compacto", "moderno"],
    exemplosCargo: ["Auxiliar Administrativo", "Assistente Financeiro", "Recepcionista", "Assistente de RH"],
    exemploResumo:
      "Auxiliar administrativo com 3 anos de experiência em rotinas de escritório, controle de documentos e atendimento. Organizado, com domínio de Excel e foco em prazos.",
    competencias: [
      "Pacote Office",
      "Excel intermediário",
      "Atendimento ao cliente",
      "Contas a pagar e receber",
      "Arquivo e documentação",
      "Emissão de notas fiscais",
      "Organização",
      "Rotinas de departamento pessoal",
      "Agenda e follow-up",
    ],
    dicaExperiencia: "Mostre volume e resultado: \"Organizei o arquivo de 2 mil contratos e reduzi o tempo de busca\".",
    pedeRegistro: false,
  },
  {
    id: "vendas",
    nome: "Vendas e atendimento",
    chamada: "Vendedor, consultor, operador de caixa, telemarketing",
    cor: "#a33b20",
    ordem: ["resumo", "experiencias", "competencias", "formacoes", "cursos", "idiomas", "atividades"],
    modelos: ["moderno", "classico", "compacto", "tradicional"],
    exemplosCargo: ["Vendedor", "Consultor de Vendas", "Operador de Caixa", "Atendente"],
    exemploResumo:
      "Vendedor com 4 anos de experiência no varejo, acostumado a metas mensais e atendimento consultivo. Bom relacionamento com clientes e facilidade com sistemas de PDV.",
    competencias: [
      "Atendimento ao cliente",
      "Negociação",
      "Metas de vendas",
      "Pós-venda",
      "Operação de caixa",
      "CRM",
      "Prospecção",
      "Comunicação",
      "Resolução de conflitos",
    ],
    dicaExperiencia: "Use números: \"Bati a meta em 10 de 12 meses\", \"Atendia 60 clientes por dia\".",
    pedeRegistro: false,
  },
  {
    id: "ti",
    nome: "Tecnologia (TI)",
    chamada: "Suporte, desenvolvimento, dados, infraestrutura",
    cor: "#14532d",
    ordem: ["resumo", "competencias", "experiencias", "formacoes", "cursos", "idiomas", "atividades"],
    modelos: ["moderno", "compacto", "classico", "tradicional"],
    exemplosCargo: ["Analista de Suporte", "Desenvolvedor Front-end", "Analista de Dados", "Técnico de Informática"],
    exemploResumo:
      "Desenvolvedor front-end com 2 anos de experiência em React e TypeScript. Foco em sites rápidos e acessíveis, com experiência em times ágeis.",
    competencias: [
      "JavaScript",
      "TypeScript",
      "React",
      "Python",
      "SQL",
      "Git",
      "Linux",
      "Redes",
      "Suporte técnico",
      "Power BI",
    ],
    dicaExperiencia: "Diga a tecnologia e o efeito: \"Automatizei relatórios com Python e economizei 6 h por semana\".",
    pedeRegistro: false,
  },
  {
    id: "saude",
    nome: "Saúde",
    chamada: "Enfermagem, técnico, recepção clínica, farmácia",
    cor: "#0e6e74",
    ordem: ["resumo", "formacoes", "experiencias", "cursos", "competencias", "idiomas", "atividades"],
    modelos: ["tradicional", "classico", "moderno", "compacto"],
    exemplosCargo: ["Técnico de Enfermagem", "Enfermeiro", "Recepcionista de Clínica", "Atendente de Farmácia"],
    exemploResumo:
      "Técnica de enfermagem com 5 anos de experiência em clínica médica e pronto atendimento. Cuidado humanizado, administração de medicamentos e registro em prontuário eletrônico.",
    competencias: [
      "Administração de medicamentos",
      "Sinais vitais",
      "Curativos",
      "Prontuário eletrônico",
      "Biossegurança",
      "Atendimento humanizado",
      "Primeiros socorros",
      "Trabalho em equipe",
    ],
    dicaExperiencia: "Cite o setor e a rotina: \"Pronto atendimento com 40 leitos, plantão 12x36\".",
    pedeRegistro: true,
  },
  {
    id: "primeiro-emprego",
    nome: "Primeiro emprego",
    chamada: "Jovem aprendiz, estágio, sem experiência",
    cor: "#5b2a86",
    ordem: ["resumo", "formacoes", "cursos", "atividades", "competencias", "idiomas", "experiencias"],
    modelos: ["moderno", "classico", "tradicional", "compacto"],
    exemplosCargo: ["Jovem Aprendiz", "Estagiário Administrativo", "Auxiliar de Loja", "Atendente"],
    exemploResumo:
      "Estudante do 3º ano do ensino médio em busca da primeira oportunidade. Responsável, pontual e com facilidade para aprender. Conhecimento em Pacote Office e internet.",
    competencias: [
      "Pacote Office",
      "Internet e e-mail",
      "Comunicação",
      "Trabalho em equipe",
      "Pontualidade",
      "Vontade de aprender",
      "Organização",
      "Atendimento ao público",
    ],
    dicaExperiencia: "Sem emprego formal? Use a seção \"Atividades\": voluntariado, projetos da escola, bicos, grêmio.",
    pedeRegistro: false,
  },
];

export function area(id: string): Area | undefined {
  return AREAS.find((a) => a.id === id);
}

export function areaOuPadrao(id: string): Area {
  return area(id) ?? AREAS[0];
}

export const NOMES_SECOES: Record<SecaoId, string> = {
  resumo: "Resumo",
  experiencias: "Experiência profissional",
  formacoes: "Formação",
  cursos: "Cursos e certificações",
  competencias: "Competências",
  idiomas: "Idiomas",
  atividades: "Atividades e projetos",
};
