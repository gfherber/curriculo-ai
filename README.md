# Curriculo.ai

Site que vende currículos prontos (`/site`). Nas próximas fases: gerador de vídeos e postagem automática.

- `marca.json`: nome, domínio, @, contato e **preços**. É o único lugar para trocar a marca ou o preço.
- `site/`: Next.js + TypeScript + Postgres/Prisma + Pix (Mercado Pago, Orders API).
- Partes reaproveitadas de `gfherber/cigana-responde` (Pix, webhook, conciliação, métricas UTM, painel), sem alterar o original.

## Como o site funciona

1. A pessoa escolhe a área (administrativo, vendas, TI, saúde, primeiro emprego) e preenche em 6 etapas. **Sem conta.** O rascunho é salvo sozinho.
2. Pode importar o **PDF do perfil do LinkedIn** (Perfil > Mais > Salvar como PDF). O arquivo é lido na memória e descartado.
3. Vê a **prévia com marca d'água** e troca entre 4 modelos (Clássico, Moderno, Tradicional, Compacto), todos compatíveis com ATS: uma coluna, sem tabela, sem ícone, texto selecionável.
4. Para baixar, cria a conta só com o **e-mail + código de 6 dígitos** (sem senha). O rascunho passa para a conta.
5. Escolhe **R$ 9,90** (1 download) ou **R$ 19,90** (30 dias ilimitados), paga o **Pix** e baixa o PDF sem marca.
6. Em **Minha conta**: editar currículos, baixar de novo e apagar a conta.

## Rodar no computador (modo demo, sem nenhuma chave)

Precisa de Node 22+ e de um Postgres.

```bash
cd site
cp .env.example .env      # preencha só DATABASE_URL
npm install
npx prisma migrate deploy
npm run build && npm start
```

Abra http://localhost:3000. Sem chaves o site fica em **modo demo**:
- o Pix é simulado (botão "Simular pagamento");
- o código de login aparece na tela (não há envio de e-mail ainda);
- o painel fica em `/painel` (senha local: `demo-local`).

Em produção (`APP_ENV=production`) o site **se recusa a subir** em modo demo, sem envio de e-mail ou com segredo faltando.

## Testes

```bash
cd site
npm test           # unitários + integração (Postgres de teste em TEST_DATABASE_URL, padrão: localhost:5433/curriculo_test)
npm run test:e2e   # navegador com tela de celular, fluxo completo em modo demo (banco próprio em E2E_DATABASE_URL, zerado a cada execução)
```

## Segurança do Pix (herdado da cigana-responde)

1. O preço vem do `marca.json` no servidor; o navegador nunca manda valor.
2. O webhook valida o `x-signature` (HMAC-SHA256 com o segredo do painel do Mercado Pago).
3. Depois disso, status e valor são consultados na API (`GET /v1/orders/{id}`), sem confiar no corpo da notificação.
4. Só libera se a order for do pedido, estiver `processed/accredited` e o valor total e o pago forem exatamente o preço.
5. A troca para PAGO e a liberação (download ou plano) acontecem numa transação só, com troca condicional de status: avisos repetidos ou simultâneos nunca liberam duas vezes.
6. Se o webhook falhar, a página do Pix consulta a API (no máximo a cada 8 s) e a rota `/api/cron/diario` confere os pendentes.

## Dados pessoais (LGPD)

- O currículo não tem campo de CPF, RG, foto, idade ou estado civil.
- Código de login e sessão ficam no banco só como hash.
- `/api/cron/diario` (com `CRON_SECRET`) apaga contas sem acesso há 90 dias, rascunhos parados há 90 dias e Pix não pagos antigos. Pix pagos ficam só como registro financeiro, sem o currículo e sem IP.
- A pessoa pode apagar a conta na hora em Minha conta.

## Ainda falta (próximos passos da Fase 1)

- Escolher hospedagem, banco e serviço de e-mail (comparação de custo e uso comercial).
- Ligar o Mercado Pago (teste e depois produção) e o agendador do `/api/cron/diario`.
- Preencher `responsavel`, `documento` e `cidadeUf` no `marca.json` (aparecem nos termos e na privacidade).
