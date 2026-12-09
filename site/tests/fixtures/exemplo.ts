import { DadosCurriculo } from "../../src/lib/curriculo/tipos";

export const EXEMPLO = DadosCurriculo.parse({
  nome: "Joana Ribeiro da Conceição",
  cargo: "Auxiliar Administrativa",
  cidade: "Porto Alegre/RS",
  telefone: "(51) 99999-1234",
  email: "joana.exemplo@email.com",
  linkedin: "linkedin.com/in/joana-exemplo",
  resumo: "Auxiliar administrativa com 3 anos de experiência em rotinas de escritório, controle de documentos e atendimento. Organizada, com domínio de Excel e foco em prazos. 🚀",
  experiencias: [
    { cargo: "Auxiliar Administrativa", empresa: "Comércio Sul Ltda.", cidade: "Porto Alegre", inicio: "03/2022", atual: true,
      descricao: "- Controle de contas a pagar e receber\n• Emissão de notas fiscais e conferência de boletos\nOrganizei o arquivo de 2 mil contratos e reduzi o tempo de busca pela metade" },
    { cargo: "Recepcionista", empresa: "Clínica Bem Viver", cidade: "Canoas", inicio: "01/2020", fim: "02/2022", descricao: "Atendimento presencial e por telefone, agenda de 5 médicos" },
  ],
  formacoes: [
    { curso: "Tecnólogo em Gestão Financeira", instituicao: "Faculdade Exemplo", inicio: "2023", fim: "12/2025", situacao: "cursando" },
    { curso: "Ensino Médio", instituicao: "Escola Estadual Júlio de Castilhos", inicio: "2016", fim: "2018", situacao: "concluido" },
  ],
  cursos: [{ nome: "Excel Avançado", instituicao: "SENAC", ano: "2023", horas: "40" }],
  competencias: ["Pacote Office", "Excel intermediário", "Atendimento ao cliente", "Emissão de notas fiscais"],
  idiomas: [{ idioma: "Inglês", nivel: "basico" }, { idioma: "Espanhol", nivel: "intermediario" }],
});
