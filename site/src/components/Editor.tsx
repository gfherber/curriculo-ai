"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Area } from "@/lib/curriculo/areas";
import { montarDocumento } from "@/lib/curriculo/documento";
import {
  lerDados,
  NIVEIS,
  progresso,
  RE_EMAIL,
  RE_MES_ANO,
  RE_TELEFONE,
  SITUACOES,
  type Atividade,
  type Curso,
  type DadosCurriculo,
  type Experiencia,
  type Formacao,
  type Idioma,
} from "@/lib/curriculo/tipos";
import { Folha } from "./Folha";
import { SeletorModelo } from "./SeletorModelo";

/**
 * Editor do currículo: formulário em etapas, com salvamento automático e prévia ao vivo.
 * `token` identifica o rascunho na URL e permite editar sem ter conta.
 */
type Props = { token: string; area: Area; modelo: string; dados: DadosCurriculo; marca: string; logado: boolean };

const ETAPAS = ["Dados", "Resumo", "Experiência", "Formação", "Competências", "Revisar"] as const;

// Itens em branco usados pelos botões "+ Adicionar". São copiados ({ ...vazio }) para não compartilhar o mesmo objeto.
const vazioExp: Experiencia = { cargo: "", empresa: "", cidade: "", inicio: "", fim: "", atual: false, descricao: "" };
const vazioForm: Formacao = { curso: "", instituicao: "", inicio: "", fim: "", situacao: "concluido" };
const vazioCurso: Curso = { nome: "", instituicao: "", ano: "", horas: "" };
const vazioIdioma: Idioma = { idioma: "", nivel: "intermediario" };
const vazioAtiv: Atividade = { titulo: "", descricao: "" };

/** Coloca a barra sozinha: "032024" -> "03/2024" */
function mascaraMes(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 6);
  if (d.length <= 2) return d;
  if (d.length === 4 && !v.includes("/") && Number(d.slice(0, 2)) > 12) return d; // só o ano: "2021"
  return `${d.slice(0, 2)}/${d.slice(2)}`;
}

export function Editor(props: Props) {
  // `dados` guarda exatamente o que foi digitado; a versão validada fica em `limpos`, logo abaixo.
  const [dados, setDados] = useState<DadosCurriculo>(props.dados);
  const [modelo, setModelo] = useState(props.modelo);
  const [etapa, setEtapa] = useState(0);
  const [previa, setPrevia] = useState(false);
  const [salvo, setSalvo] = useState<"" | "salvando" | "salvo" | "erro">("");
  // Evita salvar logo ao abrir a página, quando nada mudou ainda.
  const primeiro = useRef(true);
  // Último conteúdo ainda não confirmado pelo servidor. Fica em ref para não causar nova renderização.
  const pendente = useRef<string | null>(null);
  const topo = useRef<HTMLDivElement>(null);

  // Prévia e progresso usam os dados já validados, sem alterar o que a pessoa está digitando.
  const limpos = useMemo(() => lerDados(dados), [dados]);
  const doc = useMemo(() => montarDocumento(limpos, props.area.id, modelo), [limpos, props.area.id, modelo]);
  const pct = progresso(limpos);

  // Salvamento automático (espera a pessoa parar de digitar)
  const enviar = useCallback(
    async (corpo: string, sair = false) => {
      setSalvo("salvando");
      try {
        const r = await fetch(`/api/cv/${props.token}`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: corpo,
          // keepalive deixa o envio terminar mesmo se a página for fechada.
          keepalive: sair,
        });
        // Só limpa se nada mudou durante o envio; senão, perderia a alteração mais nova.
        if (pendente.current === corpo) pendente.current = null;
        setSalvo(r.ok ? "salvo" : "erro");
      } catch {
        setSalvo("erro");
      }
    },
    [props.token],
  );

  useEffect(() => {
    if (primeiro.current) {
      primeiro.current = false;
      return;
    }
    // Cada tecla cancela o envio anterior: só salva após 700 ms sem mudanças.
    const corpo = JSON.stringify({ dados, modelo });
    pendente.current = corpo;
    const t = setTimeout(() => enviar(corpo), 700);
    return () => clearTimeout(t);
  }, [dados, modelo, enviar]);

  useEffect(() => {
    // No celular, trocar de app pode encerrar a página sem aviso. Ao sair da tela, salva o que estiver pendente.
    const aoSair = () => {
      if (pendente.current && document.visibilityState === "hidden") enviar(pendente.current, true);
    };
    document.addEventListener("visibilitychange", aoSair);
    return () => document.removeEventListener("visibilitychange", aoSair);
  }, [enviar]);

  useEffect(() => {
    // Trava a rolagem do fundo enquanto a prévia em tela cheia está aberta.
    document.body.style.overflow = previa ? "hidden" : "";
  }, [previa]);

  function irPara(n: number) {
    setEtapa(Math.max(0, Math.min(ETAPAS.length - 1, n)));
    topo.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Altera um campo simples (nome, resumo...). O tipo K garante que o valor combina com o campo.
  const muda = <K extends keyof DadosCurriculo>(k: K, v: DadosCurriculo[K]) => setDados((d) => ({ ...d, [k]: v }));

  // As quatro funções abaixo servem para todas as listas (experiências, formações, cursos...).
  // Sempre criam uma lista nova, porque o React só percebe a mudança se a referência mudar.
  function mudaItem<K extends "experiencias" | "formacoes" | "cursos" | "idiomas" | "atividades">(
    k: K,
    i: number,
    parcial: Partial<DadosCurriculo[K][number]>,
  ) {
    setDados((d) => ({ ...d, [k]: (d[k] as object[]).map((x, j) => (j === i ? { ...x, ...parcial } : x)) }));
  }
  function addItem<K extends "experiencias" | "formacoes" | "cursos" | "idiomas" | "atividades">(k: K, novo: DadosCurriculo[K][number]) {
    setDados((d) => ({ ...d, [k]: [...(d[k] as object[]), novo] }));
  }
  function tirarItem(k: "experiencias" | "formacoes" | "cursos" | "idiomas" | "atividades", i: number) {
    setDados((d) => ({ ...d, [k]: (d[k] as object[]).filter((_, j) => j !== i) }));
  }
  // Troca o item de lugar com o de cima.
  function subirItem(k: "experiencias" | "formacoes" | "cursos" | "idiomas" | "atividades", i: number) {
    if (i === 0) return;
    setDados((d) => {
      const a = [...(d[k] as object[])];
      [a[i - 1], a[i]] = [a[i], a[i - 1]];
      return { ...d, [k]: a };
    });
  }

  const linkBaixar = `/baixar/${props.token}`;

  return (
    <div className="layout-editor">
      <div className="editor" ref={topo}>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <span className="etiqueta">{props.area.nome}</span>
            <span className="salvo" role="status" aria-live="polite">
              {salvo === "salvando" ? "Salvando..." : salvo === "salvo" ? "Salvo ✓" : salvo === "erro" ? "Sem conexão: tentando de novo" : ""}
            </span>
          </div>
          <div className="barra" style={{ marginTop: 10 }} aria-label={`${pct}% preenchido`}>
            <div style={{ width: `${pct}%` }} />
          </div>
        </div>

        <nav className="etapas" aria-label="Etapas">
          {ETAPAS.map((e, i) => (
            <button key={e} type="button" className={`etapa ${i === etapa ? "ativa" : ""}`} onClick={() => irPara(i)} aria-current={i === etapa ? "step" : undefined}>
              {i + 1}. {e}
            </button>
          ))}
        </nav>

        <div className="cartao pilha">
          {etapa === 0 && (
            <>
              <Importar token={props.token} aoImportar={(d) => setDados(d)} />
              <h2>Teus dados</h2>
              <Campo rotulo="Nome completo" id="nome">
                <input id="nome" value={dados.nome} onChange={(e) => muda("nome", e.target.value)} autoComplete="name" maxLength={80} />
              </Campo>
              <Campo rotulo="Cargo que tu busca" id="cargo" dica={`Ex.: ${props.area.exemplosCargo.slice(0, 2).join(", ")}`}>
                <input id="cargo" list="cargos" value={dados.cargo} onChange={(e) => muda("cargo", e.target.value)} maxLength={80} />
                <datalist id="cargos">{props.area.exemplosCargo.map((c) => <option key={c} value={c} />)}</datalist>
              </Campo>
              <Campo rotulo="Cidade/UF" id="cidade" dica="Ex.: Porto Alegre/RS. Não precisa do endereço.">
                <input id="cidade" value={dados.cidade} onChange={(e) => muda("cidade", e.target.value)} autoComplete="address-level2" maxLength={60} />
              </Campo>
              <div className="duas">
                <Campo rotulo="Telefone" id="tel" erro={dados.telefone && !RE_TELEFONE.test(dados.telefone.trim()) ? "Confira o número" : ""}>
                  <input id="tel" type="tel" inputMode="tel" value={dados.telefone} onChange={(e) => muda("telefone", e.target.value)} autoComplete="tel" maxLength={25} />
                </Campo>
                <Campo rotulo="E-mail" id="email" erro={dados.email && !RE_EMAIL.test(dados.email.trim()) ? "Confira o e-mail" : ""}>
                  <input id="email" type="email" inputMode="email" value={dados.email} onChange={(e) => muda("email", e.target.value)} autoComplete="email" maxLength={120} />
                </Campo>
              </div>
              <Campo rotulo="LinkedIn (opcional)" id="li">
                <input id="li" value={dados.linkedin} onChange={(e) => muda("linkedin", e.target.value)} placeholder="linkedin.com/in/teu-nome" maxLength={120} />
              </Campo>
              {props.area.pedeRegistro && (
                <Campo rotulo="Registro profissional (opcional)" id="reg" dica="Ex.: COREN-RS 123456">
                  <input id="reg" value={dados.registro} onChange={(e) => muda("registro", e.target.value)} maxLength={60} />
                </Campo>
              )}
              <p className="dica suave" style={{ margin: 0, fontSize: "0.85rem" }}>
                Não coloque CPF, RG, foto, idade ou estado civil: não ajudam na vaga.
              </p>
            </>
          )}

          {etapa === 1 && (
            <>
              <h2>{props.area.id === "primeiro-emprego" ? "Teu objetivo" : "Resumo profissional"}</h2>
              <p className="suave" style={{ margin: 0 }}>3 ou 4 linhas: quem tu é, experiência e o que sabe fazer bem.</p>
              <Campo rotulo="Resumo" id="resumo" dica={`${dados.resumo.length}/900`}>
                <textarea id="resumo" value={dados.resumo} onChange={(e) => muda("resumo", e.target.value)} maxLength={900} placeholder={props.area.exemploResumo} rows={6} />
              </Campo>
              {!dados.resumo && (
                <button type="button" className="botao botao-sec" onClick={() => muda("resumo", props.area.exemploResumo)}>
                  Usar o exemplo e adaptar
                </button>
              )}
            </>
          )}

          {etapa === 2 && (
            <>
              <h2>Experiência</h2>
              <p className="aviso" style={{ margin: 0 }}>{props.area.dicaExperiencia}</p>
              {dados.experiencias.map((e, i) => (
                <div key={i} className="item-lista">
                  <Campo rotulo="Cargo" id={`ex-c-${i}`}>
                    <input id={`ex-c-${i}`} value={e.cargo} onChange={(ev) => mudaItem("experiencias", i, { cargo: ev.target.value })} maxLength={80} />
                  </Campo>
                  <div className="duas">
                    <Campo rotulo="Empresa" id={`ex-e-${i}`}>
                      <input id={`ex-e-${i}`} value={e.empresa} onChange={(ev) => mudaItem("experiencias", i, { empresa: ev.target.value })} maxLength={80} />
                    </Campo>
                    <Campo rotulo="Cidade" id={`ex-l-${i}`}>
                      <input id={`ex-l-${i}`} value={e.cidade} onChange={(ev) => mudaItem("experiencias", i, { cidade: ev.target.value })} maxLength={60} />
                    </Campo>
                  </div>
                  <div className="duas">
                    <CampoMes rotulo="Início" id={`ex-i-${i}`} valor={e.inicio} aoMudar={(v) => mudaItem("experiencias", i, { inicio: v })} />
                    {!e.atual && <CampoMes rotulo="Fim" id={`ex-f-${i}`} valor={e.fim} aoMudar={(v) => mudaItem("experiencias", i, { fim: v })} />}
                  </div>
                  <label className="check">
                    <input type="checkbox" checked={e.atual} onChange={(ev) => mudaItem("experiencias", i, { atual: ev.target.checked })} /> Trabalho aqui atualmente
                  </label>
                  <Campo rotulo="O que tu fazia (uma coisa por linha)" id={`ex-d-${i}`}>
                    <textarea id={`ex-d-${i}`} value={e.descricao} onChange={(ev) => mudaItem("experiencias", i, { descricao: ev.target.value })} maxLength={1200} rows={4} />
                  </Campo>
                  <AcoesItem i={i} subir={() => subirItem("experiencias", i)} tirar={() => tirarItem("experiencias", i)} />
                </div>
              ))}
              {dados.experiencias.length < 12 && (
                <button type="button" className="botao botao-sec" onClick={() => addItem("experiencias", { ...vazioExp })}>
                  + Adicionar experiência
                </button>
              )}

              <h3 style={{ marginTop: 10 }}>Atividades e projetos {props.area.id === "primeiro-emprego" ? "" : "(opcional)"}</h3>
              <p className="suave" style={{ margin: 0, fontSize: "0.9rem" }}>Voluntariado, projetos da escola ou faculdade, bicos, grêmio, freelas.</p>
              {dados.atividades.map((a, i) => (
                <div key={i} className="item-lista">
                  <Campo rotulo="Atividade" id={`at-t-${i}`}>
                    <input id={`at-t-${i}`} value={a.titulo} onChange={(ev) => mudaItem("atividades", i, { titulo: ev.target.value })} maxLength={100} />
                  </Campo>
                  <Campo rotulo="Descrição (uma coisa por linha)" id={`at-d-${i}`}>
                    <textarea id={`at-d-${i}`} value={a.descricao} onChange={(ev) => mudaItem("atividades", i, { descricao: ev.target.value })} maxLength={600} rows={3} />
                  </Campo>
                  <AcoesItem i={i} subir={() => subirItem("atividades", i)} tirar={() => tirarItem("atividades", i)} />
                </div>
              ))}
              {dados.atividades.length < 8 && (
                <button type="button" className="botao botao-sec" onClick={() => addItem("atividades", { ...vazioAtiv })}>
                  + Adicionar atividade
                </button>
              )}
            </>
          )}

          {etapa === 3 && (
            <>
              <h2>Formação</h2>
              {dados.formacoes.map((f, i) => (
                <div key={i} className="item-lista">
                  <Campo rotulo="Curso" id={`fo-c-${i}`} dica="Ex.: Ensino Médio, Técnico em Enfermagem, Administração">
                    <input id={`fo-c-${i}`} value={f.curso} onChange={(ev) => mudaItem("formacoes", i, { curso: ev.target.value })} maxLength={100} />
                  </Campo>
                  <Campo rotulo="Instituição" id={`fo-i-${i}`}>
                    <input id={`fo-i-${i}`} value={f.instituicao} onChange={(ev) => mudaItem("formacoes", i, { instituicao: ev.target.value })} maxLength={100} />
                  </Campo>
                  <Campo rotulo="Situação" id={`fo-s-${i}`}>
                    <select id={`fo-s-${i}`} value={f.situacao} onChange={(ev) => mudaItem("formacoes", i, { situacao: ev.target.value as Formacao["situacao"] })}>
                      {Object.entries(SITUACOES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </Campo>
                  <div className="duas">
                    <CampoMes rotulo="Início" id={`fo-a-${i}`} valor={f.inicio} aoMudar={(v) => mudaItem("formacoes", i, { inicio: v })} />
                    <CampoMes rotulo={f.situacao === "cursando" ? "Previsão de término" : "Término"} id={`fo-b-${i}`} valor={f.fim} aoMudar={(v) => mudaItem("formacoes", i, { fim: v })} />
                  </div>
                  <AcoesItem i={i} subir={() => subirItem("formacoes", i)} tirar={() => tirarItem("formacoes", i)} />
                </div>
              ))}
              {dados.formacoes.length < 8 && (
                <button type="button" className="botao botao-sec" onClick={() => addItem("formacoes", { ...vazioForm })}>
                  + Adicionar formação
                </button>
              )}

              <h3 style={{ marginTop: 10 }}>Cursos e certificações</h3>
              {dados.cursos.map((c, i) => (
                <div key={i} className="item-lista">
                  <Campo rotulo="Curso" id={`cu-n-${i}`}>
                    <input id={`cu-n-${i}`} value={c.nome} onChange={(ev) => mudaItem("cursos", i, { nome: ev.target.value })} maxLength={100} />
                  </Campo>
                  <Campo rotulo="Onde fez" id={`cu-i-${i}`}>
                    <input id={`cu-i-${i}`} value={c.instituicao} onChange={(ev) => mudaItem("cursos", i, { instituicao: ev.target.value })} maxLength={80} />
                  </Campo>
                  <div className="duas">
                    <Campo rotulo="Ano" id={`cu-a-${i}`}>
                      <input id={`cu-a-${i}`} inputMode="numeric" value={c.ano} onChange={(ev) => mudaItem("cursos", i, { ano: ev.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="2024" />
                    </Campo>
                    <Campo rotulo="Horas" id={`cu-h-${i}`}>
                      <input id={`cu-h-${i}`} inputMode="numeric" value={c.horas} onChange={(ev) => mudaItem("cursos", i, { horas: ev.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="40" />
                    </Campo>
                  </div>
                  <AcoesItem i={i} subir={() => subirItem("cursos", i)} tirar={() => tirarItem("cursos", i)} />
                </div>
              ))}
              {dados.cursos.length < 15 && (
                <button type="button" className="botao botao-sec" onClick={() => addItem("cursos", { ...vazioCurso })}>
                  + Adicionar curso
                </button>
              )}
            </>
          )}

          {etapa === 4 && (
            <>
              <h2>Competências</h2>
              <p className="suave" style={{ margin: 0 }}>Toque para marcar. Use as palavras que aparecem nas vagas: é o que o sistema do recrutador procura.</p>
              <div className="chips">
                {/* Junta as sugestões da área com as adicionadas pela pessoa. O Set tira as repetidas. */}
                {[...new Set([...props.area.competencias, ...dados.competencias])].map((c) => {
                  const marcado = dados.competencias.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      className={`chip ${marcado ? "marcado" : ""}`}
                      aria-pressed={marcado}
                      onClick={() => muda("competencias", marcado ? dados.competencias.filter((x) => x !== c) : [...dados.competencias, c].slice(0, 30))}
                    >
                      {marcado ? "✓ " : "+ "}
                      {c}
                    </button>
                  );
                })}
              </div>
              <NovaCompetencia aoAdicionar={(c) => !dados.competencias.includes(c) && muda("competencias", [...dados.competencias, c].slice(0, 30))} />

              <h3 style={{ marginTop: 10 }}>Idiomas (opcional)</h3>
              {dados.idiomas.map((idi, i) => (
                <div key={i} className="item-lista">
                  <div className="duas">
                    <Campo rotulo="Idioma" id={`id-n-${i}`}>
                      <input id={`id-n-${i}`} value={idi.idioma} onChange={(ev) => mudaItem("idiomas", i, { idioma: ev.target.value })} maxLength={40} />
                    </Campo>
                    <Campo rotulo="Nível" id={`id-v-${i}`}>
                      <select id={`id-v-${i}`} value={idi.nivel} onChange={(ev) => mudaItem("idiomas", i, { nivel: ev.target.value as Idioma["nivel"] })}>
                        {Object.entries(NIVEIS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </Campo>
                  </div>
                  <AcoesItem i={i} subir={() => subirItem("idiomas", i)} tirar={() => tirarItem("idiomas", i)} />
                </div>
              ))}
              {dados.idiomas.length < 8 && (
                <button type="button" className="botao botao-sec" onClick={() => addItem("idiomas", { ...vazioIdioma })}>
                  + Adicionar idioma
                </button>
              )}
            </>
          )}

          {etapa === 5 && (
            <>
              <h2>Escolhe o modelo</h2>
              <p className="suave" style={{ margin: 0 }}>Todos têm uma coluna e texto de verdade, do jeito que os sistemas de recrutamento leem.</p>
              <SeletorModelo area={props.area.id} valor={modelo} aoMudar={setModelo} />
              <Folha doc={doc} marca={props.marca} />
              <Pendencias d={limpos} irPara={irPara} />
              <Link href={linkBaixar} className="botao botao-verde botao-largo" data-testid="baixar">
                Baixar PDF sem marca d&apos;água
              </Link>
              <p className="suave" style={{ margin: 0, fontSize: "0.85rem", textAlign: "center" }}>
                {props.logado ? "Teu currículo fica salvo na tua conta." : "Pra baixar, tu cria a conta só com o e-mail. Nada de senha."}
              </p>
            </>
          )}
        </div>

        {/* Na etapa Revisar, o botão de baixar substitui a navegação. */}
        {etapa < 5 && (
          <div className="flutuante">
            <div className="navegar">
              <button type="button" className="botao botao-sec so-celular" onClick={() => setPrevia(true)}>
                Ver prévia
              </button>
              <button type="button" className="botao" onClick={() => irPara(etapa + 1)}>
                {etapa === 4 ? "Revisar" : "Próximo"}
              </button>
            </div>
            {etapa > 0 && (
              <button type="button" className="botao-texto" onClick={() => irPara(etapa - 1)} style={{ marginTop: 6 }}>
                ← Voltar
              </button>
            )}
          </div>
        )}
      </div>

      {/* Prévia ao lado do formulário (telas largas). No celular, ela abre no modal abaixo. */}
      <aside className="lado-preview" aria-label="Prévia">
        <div className="pilha">
          <SeletorModelo area={props.area.id} valor={modelo} aoMudar={setModelo} />
          {etapa < 5 && <Folha doc={doc} marca={props.marca} />}
          {etapa < 5 && (
            <Link href={linkBaixar} className="botao botao-verde botao-largo">
              Baixar PDF sem marca d&apos;água
            </Link>
          )}
        </div>
      </aside>

      {previa && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Prévia do currículo">
          <div className="modal-topo">
            <b>Prévia</b>
            <button type="button" className="botao botao-sec botao-pequeno" onClick={() => setPrevia(false)}>
              Fechar
            </button>
          </div>
          <div className="modal-corpo">
            <Folha doc={doc} marca={props.marca} />
          </div>
          <div className="modal-base">
            <SeletorModelo area={props.area.id} valor={modelo} aoMudar={setModelo} />
            <Link href={linkBaixar} className="botao botao-verde botao-largo">
              Baixar PDF sem marca d&apos;água
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

/** Rótulo + campo + mensagem. O erro, quando existe, aparece no lugar da dica. */
function Campo(p: { rotulo: string; id: string; dica?: string; erro?: string; children: React.ReactNode }) {
  return (
    <div className="campo">
      <label htmlFor={p.id}>{p.rotulo}</label>
      {p.children}
      {p.erro ? <span className="erro" style={{ fontSize: "0.85rem" }}>{p.erro}</span> : p.dica ? <span className="dica">{p.dica}</span> : null}
    </div>
  );
}

/** Campo de mês/ano com máscara. Só acusa erro a partir de 4 caracteres, para não reclamar no início da digitação. */
function CampoMes(p: { rotulo: string; id: string; valor: string; aoMudar: (v: string) => void }) {
  const invalido = p.valor.length >= 4 && !RE_MES_ANO.test(p.valor);
  return (
    <Campo rotulo={p.rotulo} id={p.id} dica="MM/AAAA" erro={invalido ? "Use MM/AAAA" : ""}>
      <input id={p.id} inputMode="numeric" placeholder="MM/AAAA" value={p.valor} onChange={(e) => p.aoMudar(mascaraMes(e.target.value))} maxLength={7} />
    </Campo>
  );
}

/** Botões de cada item das listas. O primeiro item não mostra "Subir". */
function AcoesItem({ i, subir, tirar }: { i: number; subir: () => void; tirar: () => void }) {
  return (
    <div className="item-acoes">
      {i > 0 && (
        <button type="button" className="botao-texto" onClick={subir}>
          ↑ Subir
        </button>
      )}
      <button type="button" className="botao-texto" style={{ color: "var(--erro)" }} onClick={tirar}>
        Remover
      </button>
    </div>
  );
}

/** Campo para incluir uma competência fora das sugestões da área. */
function NovaCompetencia({ aoAdicionar }: { aoAdicionar: (c: string) => void }) {
  const [v, setV] = useState("");
  const add = () => {
    const c = v.trim().slice(0, 50);
    if (c) aoAdicionar(c);
    setV("");
  };
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <input
        aria-label="Outra competência"
        placeholder="Outra competência"
        value={v}
        maxLength={50}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          // Enter adiciona a competência em vez de acionar o comportamento padrão do navegador.
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
      />
      <button type="button" className="botao botao-sec" onClick={add}>
        Adicionar
      </button>
    </div>
  );
}

/** Lista o que falta preencher. Cada item leva para a etapa certa; nada aqui impede de baixar. */
function Pendencias({ d, irPara }: { d: DadosCurriculo; irPara: (n: number) => void }) {
  // [nome do campo, número da etapa em ETAPAS]
  const faltas: [string, number][] = [];
  if (!d.nome) faltas.push(["Nome", 0]);
  if (!d.telefone && !d.email) faltas.push(["Telefone ou e-mail", 0]);
  if (!d.resumo) faltas.push(["Resumo", 1]);
  if (!d.experiencias.length && !d.atividades.length) faltas.push(["Experiência ou atividades", 2]);
  if (!d.formacoes.length) faltas.push(["Formação", 3]);
  if (!faltas.length) return <p className="ok" style={{ margin: 0 }}>Tudo preenchido. Confere a prévia e baixa.</p>;
  return (
    <div className="aviso">
      Ainda falta:{" "}
      {faltas.map(([t, n], i) => (
        <span key={t}>
          <button type="button" className="botao-texto" onClick={() => irPara(n)} style={{ padding: 0 }}>
            {t}
          </button>
          {i < faltas.length - 1 ? ", " : ""}
        </span>
      ))}
    </div>
  );
}

/** Importa o PDF do LinkedIn. O servidor lê o arquivo, junta com o currículo salvo e devolve o resultado. */
function Importar({ token, aoImportar }: { token: string; aoImportar: (d: DadosCurriculo) => void }) {
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<"" | "lendo" | "ok" | "erro">("");
  const [msg, setMsg] = useState("");

  async function enviar(f: File) {
    setEstado("lendo");
    const fd = new FormData();
    fd.append("arquivo", f);
    try {
      const r = await fetch(`/api/cv/${token}/importar`, { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) {
        setEstado("erro");
        setMsg(j.erro ?? "Não consegui ler o PDF.");
        return;
      }
      aoImportar(j.dados);
      setEstado("ok");
      setMsg(`Pronto! Li ${j.lidos.experiencias} experiência(s), ${j.lidos.formacoes} formação(ões) e ${j.lidos.competencias} competência(s). Confere tudo nas próximas etapas.`);
    } catch {
      setEstado("erro");
      setMsg("Sem conexão. Tenta de novo.");
    }
  }

  if (estado === "ok") return <p className="ok" style={{ margin: 0 }}>{msg}</p>;
  return (
    <div className="item-lista" style={{ background: "var(--azul-claro)", borderColor: "#c9d6f8" }}>
      <b>Tem LinkedIn? Preenche tudo de uma vez.</b>
      {!aberto ? (
        <button type="button" className="botao botao-pequeno" onClick={() => setAberto(true)}>
          Importar do LinkedIn
        </button>
      ) : (
        <>
          <ol style={{ margin: 0, paddingLeft: 20, fontSize: "0.92rem" }}>
            <li>No LinkedIn, abre o teu perfil.</li>
            <li>Toca em <b>Mais</b> (ou <b>Recursos</b>) e depois em <b>Salvar como PDF</b>.</li>
            <li>Volta aqui e escolhe o arquivo baixado.</li>
          </ol>
          <label className="botao botao-pequeno" style={{ cursor: "pointer" }}>
            {estado === "lendo" ? "Lendo o PDF..." : "Escolher o PDF"}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={estado === "lendo"}
              onChange={(e) => e.target.files?.[0] && enviar(e.target.files[0])}
              data-testid="arquivo-linkedin"
            />
          </label>
          {estado === "erro" && <p className="erro" style={{ margin: 0 }}>{msg}</p>}
          <small>O arquivo é lido e descartado na hora. Não guardamos o PDF.</small>
        </>
      )}
    </div>
  );
}
