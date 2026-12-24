<!-- ERP COMPANY — FOODMANAGER
@file CHANGELOG.md
@module Documentation
@layer Documentation
@description EN: Delivery history and change log / PT: Histórico de entregas e decisões
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-24
@modifiedBy Matheus Rodrigues
@version 1.0.10
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-24 | 1.0.10 | Matheus Rodrigues | DOCS | PDV product card readability / Legibilidade dos cards do PDV
@history 2026-12-24 | 1.0.9 | Matheus Rodrigues | DOCS | PDV attendance mode / Modo atendimento do PDV
@history 2026-12-23 | 1.0.8 | Matheus Rodrigues | DOCS | Isolated PDV preview / Prévia isolada do PDV
@history 2026-12-23 | 1.0.7 | Matheus Rodrigues | DOCS | Release 0.21.0 candidate and cash QA records / Candidata 0.21.0 e registros de QA do Caixa
@history 2026-12-23 | 1.0.6 | Matheus Rodrigues | DOCS | Cash integrated QA candidate / Candidata de QA integrado do Caixa
@history 2026-12-23 | 1.0.5 | Matheus Rodrigues | DOCS | Cash and menu integration candidate / Candidata de integração Caixa e Cardápio
@history 2026-12-23 | 1.0.4 | Matheus Rodrigues | DOCS | Cash integration and job rights / Integração de Caixa e direitos por função
-->

## Atualização R47 — correção dos cards do PDV

**R47 — 24/12/2026 — candidata 0.21.0, sem commit.** Após experimentar R46, Matheus aprovou visualmente o modo tela cheia e relatou nomes e preços cortados em cards longos. Autorização expressa: “Autorizo a R47 para corrigir os cards dos produtos conforme a proposta, preservando o modo tela cheia e todas as funcionalidades existentes.” A grade passa a reservar linhas independentes para código, nome (duas linhas com reticências), detalhe de bebida (uma linha com reticências), preço (sem quebra) e situação de indisponibilidade (pode crescer sem truncamento). Altura mínima de 124 px contra 92 px anteriores; a grade pode crescer para acomodar situações maiores, sem comprimir linhas. Nome integral mantido no DOM, título de ponteiro e nome acessível dos botões; lápis dos produtos disponíveis abre personalização com nome integral, lista compacta não trunca nomes. Produto indisponível segue bloqueado; contraste do texto mantido, sem liberar ações. Cards sem imagens; nenhuma mudança de modelo, sessão, preços, permissões, dependências, banco ou modo atendimento. Tablet físico chegou; teste de rede isolada após commit, exige planejamento e autorização próprios, sem expor Lab atual (loopback).

**Base e QA:** 343/343 hashes brutos de R46 reconstruída verificados; HEAD confirmado anterior `600beb3155c4a5857742de8a6b43cc2f2fcdd7ec`. Preflight local exige R46 integral e HEAD original, incluindo seis arquivos R45 ainda não commitados. 18/18 testes direcionados; `npm run check` aprovado; JSX/CSS parsing aprovado. DOM estático com CSS de Caixa/PDV e 52 produtos ativos do catálogo fictício: 5 resoluções × 2 modos = 10/10 combinações; 520 inspeções de cards (repetidas, não casos únicos), preços em linha única, código/nome/detalhe/situação dentro dos cards, altura de 124 px e posição de preço uniformes na fixture. Não é execução React. Regressão frontend 332 aprovações e três erros de carregamento por React ausente (R46: 331 e mesmos três erros). Node 22.16.0 fora de 24/26; lint e integração/build bloqueados por ausência de ESLint/Vite. QA real, aceite dos cards e commit pendentes. 8 modificados, 335 preservados byte a byte, nenhum novo/excluído/movido. Escopo 34.1 exclusivamente; R44–R46 e demais pendências preservados. R37 externa ausente.

---

## Atualização R46 — ajuste visual da 34.1

**R46 — 24/12/2026 — candidata 0.21.0, sem commit.** Matheus autorizou expressamente o ajuste de modo atendimento em tela cheia após experimentar a R45. A captura mostrou área útil reduzida e quebra de preços na lista de bebidas. Em modo `qa-pdv`, o botão Tela cheia esconde somente menu lateral, cabeçalho administrativo e controles de cenário QA; faixa compacta com data civil local, operador autenticado do Lab, perfil simulado, aviso QA, central de pedidos, status do Caixa e saída visível. Não confundir data civil com data operacional; não altera o expediente. Sem Fullscreen API, independente do F11. Estado e rascunhos mantidos durante alternância; voltar restaura shell e controles, sem remontar a simulação. Cards continuam sem imagens; lista com colunas explícitas e moeda indivisível; tablet vertical até 800 px úteis usa painel do carrinho. Não altera código comercial, permissões, dados, dependências ou lockfiles; não modifica App/shell global. A preferência de tela cheia é temporária e inicia desativada. R44/R45 continuam vigentes exceto a adição expressa deste modo e correção visual.

**Base e QA:** 343/343 hashes brutos da candidata R45 reconstruída conferidos, HEAD local ainda informado `600beb3155c4a5857742de8a6b43cc2f2fcdd7ec`; captura indica execução de prévia, mas logs de aplicação, testes e Git locais da R45 ainda não foram enviados. Preflight R46 confere a árvore R45 completa, inclusive seis arquivos novos não commitados, sem aceitar alterações divergentes. 17/17 testes direcionados (16 anteriores e um estrutural novo); check Node aprovado; regressão frontend 331 aprovações e três falhas de carregamento por React ausente, mesmas da R45. JSX/CSS parsing e teste de layout CSS isolado em Chromium, cinco resoluções, aprovado; fixture DOM estática não comprova execução React nem laboratório completo. Lint e teste integrado não executados efetivamente por ausência de ESLint/Vite; Node 22.16.0 fora da faixa 24/26. A execução real dos testes de navegador ampliados, aceite visual, tablet físico e commit seguem pendentes. 8 arquivos modificados sobre R45, 335 preservados byte a byte, nenhum novo, excluído ou movido. Manter históricos e pendências R43–R45; R37 externa ausente. 34.2 não autorizada.

---

## Atualização R45 — estado vigente (histórico)

**R45 — 23/12/2026 — candidata de 34.1, versão global 0.21.0.** R43: etapa 33 tecnicamente concluída, HEAD confirmado por Matheus `600beb3155c4a5857742de8a6b43cc2f2fcdd7ec`; 745/745 execuções locais da release, seis referências de versão e preflight anterior 337/337 aprovados. R44 adicionado ao planejamento; Matheus aprovou integralmente a rodada 8 e autorizou exclusivamente 34.1. Base reconstruída da R42 conferida por 337/337 hashes brutos do manifesto; equivalência com HEAD atual ainda depende de preflight local. R44 e histórico das decisões continuam vigentes; nenhuma autorização para 34.2, 35–37 ou produção.

**Escopo:** prévia PDV em modo `qa-pdv`, loopback, AuthGate e validação de sessão sintética do Lab; reaproveita catálogo fictício (53 produtos, 4 acréscimos), apresentação do Caixa, autenticação e infraestrutura QA. Cards sem imagens, busca, lista, carrinho com lápis e snapshots, acréscimos, três modalidades, preferência simulada por dispositivo, rascunhos em memória, central fictícia, pagamento parcial/misto, troco, cenários de bloqueio, perda de resposta e expiração. Dados, numeração e pagamentos fictícios, sem cobrança, impressão, persistência comercial, APIs comerciais, armazenamento de rascunhos ou alteração do backend comercial. Caixa integrado normal preservado. Ajustes no shell restritos ao modo QA (recolher menu ao entrar e aviso antes de logout voluntário com rascunhos); ESLint e gitignore ignoram apenas a saída de build QA adicional. Sem atualização de dependências/lockfiles ou versão global. Taxas, descontos, cancelamentos/estornos comerciais, armazenamento de preferências e sincronização real permanecem fora da 34.1.

**QA no ambiente disponível:** Node 22.16.0 fora da faixa suportada 24/26; 16/16 testes de PDV, sintaxe Node e parsing JSX/CSS aprovados. Regressão geral frontend 330 aprovações e 3 arquivos de teste com erro de importação por ausência de React (base original: 314 aprovações, os mesmos 3 erros). Suítes direcionadas 23/23 Caixa, 34/34 Produtos, 30/30 Produtos UI/fixtures e 6/6 Lab, com sobreposição de testes; não somar como casos únicos. Lint e builds normal/QA bloqueados pela ausência de ESLint/Vite; teste Chromium/MongoDB não chegou a executar, pois exige build. Não declarar aceite visual/responsividade, isolamento de bundle compilado ou regressão integral aprovados até validar Windows. Aplicação, teste real, aceite e commit pendentes. C01–C15 e tablet físico, limpeza do Lab, aceite de cliente e produção continuam pendentes conforme R43. R37 externa não recuperada. Próxima etapa 34.2 somente após aceite e autorização. Preservar 35–71 e prazo 04/01/2027 de risco alto. Conteúdo anterior preservado como histórico, superado apenas quanto ao estado corrente.

---


## Atualização R42 — estado vigente

**R42 — 23/12/2026 — candidata 0.21.0, etapa 33.5 autorizada.** Última versão confirmada 0.20.0; HEAD informado `91127d39b66fb1d288aaf05e13fa3ff8287cab8a` (`test(caixa): consolida homologacao integrada`), main, árvore limpa e referências locais do remoto alinhadas. Base de 337 arquivos reconstruída do Git archive `1f7d3d4` + R38 + R40; CRC e SHA-256 dos manifestos conferidos. Equivalência integral ao HEAD local exige preflight; R40 foi aplicada manualmente e a saída dos nove hashes não foi enviada. Matheus autorizou 33.5. Frontend e backend candidatos 0.21.0, manifests e lockfiles gerados por `npm version` sem tag, scripts de ciclo de vida ou atualização de dependências; identidade de todas as demais propriedades JSON conferida. Nenhuma alteração de código comercial, scripts npm, dependências resolvidas, layout, schema, coleção, índice, migração ou produção.

**Estado e QA:** 33.1 prévia visual, 33.2 backend e sessão compartilhada (`1f7d3d4`), 33.3 integração com Cardápio (`ce0551d`) e 33.4 QA integrado (`91127d3`) tecnicamente encerradas. R39: 833/833 execuções locais sobrepostas, sintaxe/lint/build e MongoDB/navegador aprovados. R41: 36/36 execuções locais (23 Caixa, 6 Lab, 7 integradas), sintaxe e build aprovados; aceite rápido 5/5 confirmado, incluindo abertura, restauração de produto/acréscimo, bloqueios preservados, recarga e navegação. Não somar suítes. Homologação manual integral C01–C15, tablet físico, limpeza do Lab e aceite de cliente não comprovados; não marcar como aprovados. Build anterior Vite 8.4.1 com aviso de bundle 751,93 kB, não bloqueante. Falhas antes/depois da inserção e recriação HTTP aprovadas em MongoDB isolado; não equivalem a failover físico do banco, desligamento do SO ou recuperação agendada em produção. Medição BSON: 1.951 bytes para dois itens reais; 5.648.617 bytes para 10.000 itens sintéticos (33,67% de 16 MiB), não é teste de carga. Preservar R38–R41 e evidências originais.

**Fronteira funcional:** um expediente operacional por unidade, login individual, direitos 77/78/81 e veto efetivo, solicitação pela recepção, abertura por autorização explícita, data operacional permanece após meia-noite, sem valor inicial nem reforços/retiradas genéricos no MVP. Abertura persistida restaura somente ativos `next` bloqueados antes do instante de abertura, com revisão e marcador idempotente; não restaura manual, pending, inativos ou bloqueios no mesmo expediente. Duas gravações distintas, sem atomicidade entre Caixa e catálogo; recuperação por consulta, nunca repetir POST incerto. Não retroagir restauração a expedientes legados. Não usar versão antiga sobre eventos novos sem compatibilidade e estratégia aprovada. Venda, pagamentos, impressão comercial, encerramento/conferência e integração financeira ainda não disponíveis neste escopo. Sem nova autorização de produção.

**Continuidade:** 33.5 candidata, aplicação, QA da versão e commit pendentes; 80% técnico (4/5), não percentual de prontidão comercial. Após fechamento, planejar 34 (PDV PC/tablet, Salão/Viagem/Delivery), 35 (carrinho, adicionais e cálculo no servidor), 36 (pedidos e numeração), 37 (pagamentos e alterações); revalidar disponibilidade e preservar snapshots por inclusão, conciliar restauração antes de venda/fechamento e resolver consistência da intenção de impressão antes de 36. Preservar 38–71, R29, pendências Equipe/28.2, histórico de preços, agendamentos e gestão coletiva adiados. Meta 04/01/2027, risco alto. R37 documental externo não recuperado; não substituir Fontes integrais mais novas por cópias antigas. Histórico abaixo preservado e superado apenas quanto ao estado corrente.

---


## Atualização R40

**R40 — 23/12/2026.** 33.3 fechada tecnicamente em `ce0551df6e448d37703db85bd38099fca9380cc5`, main e árvore limpa conforme relato local R39; QA local R38 833/833 execuções sobrepostas, 17/17 hashes positivos por relato, sintaxe/lint/build e Lab aprovados no escopo registrado. Aceite manual agrupado pendente. Matheus autorizou 33.4. Base de desenvolvimento reconstruída do ZIP integral 1f7d3d4 e incremental R38 com CRC e hashes 335+17 conferidos; equivalência integral ao novo HEAD depende de preflight local. Candidata QA 33.4: três novos cenários integrados e extensão do cenário existente de permissões, um teste de unidade do decorador de falhas, recriação HTTP e recuperação explícita da auditoria em laboratório isolado, sem alteração em `src/` comercial, frontend, versão global, dependência, lockfile, coleção, índice ou produção. 93/93 execuções direcionadas (23 Caixa, 34 Produtos, 30 UI/fixtures, 6 Lab), sintaxe aprovada em Node 22.16.0; não somar aos QA anteriores. Vite/Playwright indisponíveis nesta cópia, testes MongoDB/navegador, medição BSON, aplicação, checklist manual e commit ainda pendentes. Medir catálogos sintéticos sem gravar lotes grandes; nenhuma prova de capacidade de produção. 33.5 0.21.0 somente após homologação e autorização. Manter roadmap 34–71, R29, Equipe/28.2, demais adiamentos e prazo 04/01/2027 de risco alto. R37 externo ainda não recuperado.

---

## Atualização R38

**R38 — 23/12/2026.** Base comercial 0.20.0, HEAD `1f7d3d42a6b4157df27a3381570f310c9fb2097d`, 335/335 caminhos e zero divergências no relatório local; ZIP Git archive recebido e CRC/comentário conferidos. Etapa 33.3 previamente autorizada. Candidata de integração: abertura persistida dispara restauração somente de produtos/acréscimos ativos `next` cujo bloqueio antecede o instante real de abertura; revisão única de catálogo, marcador por expediente (inclusive vazio), trilha de auditoria por item e recuperação por consulta autenticada, sem novo endpoint ou concessão de direitos. Sessões antigas sem marcador não são reprocessadas. Lab de Caixa passa a semear 53 produtos e 4 acréscimos fictícios, com um produto e um acréscimo em `next`. Sem mudanças de versão global, dependência, coleção, índice, migração ou dados comerciais. Aplicação, QA real MongoDB/Chromium, lint/build, aceite e commit pendentes; 33.4 QA integrado e 33.5 consolidação 0.21.0 permanecem. Preservar 34–71, R29 e pendências anteriores; meta 04/01/2027, risco alto. R37 foi informado na conversa mas o ZIP documental R37 não foi recuperado neste chat; nenhum registro intermediário de QA inventado.

---

## Atualização R35

**R35 — 23/12/2026.** 33.1 commitada em `6e395a7da1b1780abd14c92769e24aef6cade265`; conferência local 327/327, zero divergências, 219 CRLF/LF. Matheus autorizou 33.2 e confirmou direitos 77/78/81 explicitamente por função, sem abertura padrão pela recepção (possibilidade adiada), sem inferir permissões pelo nome. Candidata 33.2 integra `/vendas`, persistência por revisão atômica em `cash_sessions_v1`, solicitação e abertura, auditoria, consulta e sincronização 10 s; prévia isolada preservada. Sem faturamento fictício no integrado, vendas/pagamentos/impressão bloqueados, sem fechamento real e sem restauração `next` nesta etapa. QA direcionado aprovado; aplicação, QA MongoDB/Chromium, lint/build local, aceite e commit pendentes. Software 0.20.0; 33.3 Cardápio, 33.4 QA, 33.5 0.21.0. Preservar 34–71, R29 e pendências anteriores.

---


## Atualização R31

**R31 — 23/12/2026.** Base confirmada pelo relatório local R28: 0.20.0, `fb04f9c`. R30 aprovado e implementação 33.1 autorizada. Prévia de Caixa em memória produzida para QA, aplicação, testes integrados, aceite visual e commit pendentes. Sem nova dependência, alteração comercial, banco de Caixa ou produção. 33.2 backend após aceite e autorização; 33.3 Cardápio; 33.4 QA; 33.5 consolidação 0.21.0. Preservar R29, 34–71 e pendências. Conteúdo anterior abaixo é histórico.

---

# Histórico de entregas — candidata 0.20.0 (R27)

**ERP Company · FoodManager | Versão documental 1.0.2 | 22/12/2026**

Produtos, Acréscimos, Preços e Cardápio: 31.1–32.2 commitados; aceite funcional do Cardápio e atualização das Fontes R26 confirmados pelo responsável em 22/12/2026. QA local da base 0.19.1: 814/814 execuções aprovadas, com sobreposição; frontend 364, backend 336, MongoDB 26, QA rápido 76, fixtures Lab 6, MongoDB Produtos 3 e navegador integrado 3. Lint, build e Lab aprovados; aviso de bundle 750,94 kB não bloqueante. Não somar resultados de outras revisões.

32.3 autorizado: versão do produto 0.20.0 preparada nesta entrega candidata a QA. Frontend e backend devem ser aplicados juntos. A versão 0.19.1 continua sendo a última confirmada no Git até a aplicação, validação e novo commit. Base informada `a4708b67d2aa92ac66a59085a0a4edb72e546104`; reconstrução ZIP 6bba665 + R21 + 32.1 + 32.2, hashes dos manifestos conferidos e 321 caminhos coincidentes com a cópia de trabalho. Preflight obrigatório; não equivale a conferir HEAD integral do PC. Sem consulta remota, mudança de lógica, dependências, schema, migração ou implantação.

| Etapa | Commit confirmado no relato local |
|---|---|
| 31.1 Backend | `b71b3a3` |
| 31.2 Frontend | `f294562` |
| 31.3 Acréscimos | `6bba665` |
| R21 correções | `7539aba` |
| 32.1 Preços | `5bfe264` |
| 32.2 Cardápio | `a4708b6` |
| 32.3 Versionamento | Entrega candidata, sem commit confirmado |

Validação da candidata em Node 22.16.0/npm 10.9.2: `npm run test:products` 34/34; `npm run test:products:ui` 28/28; autorização, contas, prévia e direitos 65/65; total 127/127; `npm run check` aprovado. Os quatro JSON foram atualizados por `npm --offline version 0.20.0 --no-git-tag-version --ignore-scripts` nas respectivas pastas. Comparação estrutural: somente a versão raiz e versão do pacote raiz nos lockfiles mudaram, 79 e 355 entradas de dependências respectivamente preservadas. Lint/build e MongoDB/Playwright reais não reexecutados na candidata por ausência das dependências locais; QA real R26 pertence à base anterior. No PC, conferir versões, executar check e testes direcionados, lint/build, integração de navegador e Lab isolado. Não exigir nova regressão completa se preflight e diff confirmarem exclusivamente versionamento/documentação; qualquer divergência exige reavaliação.

Próximo: 33 — abertura e sessão compartilhada do Caixa, data operacional e bloqueios. Restaurar `next` somente por abertura real posterior, confiável e idempotente; não restaurar `manual`, `pending`, inativos nem no mesmo expediente. 34–37: PDV, carrinho, pedidos e pagamentos; revalidar disponibilidade no servidor e preservar snapshots de preço por inclusão. Sem bloqueio de venda real ou restauração automática já integrados. Manter 38–71 e prazo operacional 04/01/2027 (risco alto); sem autorização de produção. Pendências de Equipe e 21 cenários 28.2, agendamentos 30.5.6, gestão coletiva 30.6 e consulta visual de histórico de preços, gráfico e reajuste coletivo mantidos; não cancelados.

---

## Documento anterior integral preservado (histórico)

# Histórico de entregas e decisões

**ERP Company · FoodManager | Versão documental 1.0.1 | 15/12/2026**  
**Marco:** Commit 18 aplicado por confirmação do responsável (hash e testes pós-aplicação pendentes); Commit 19 autorizado, implementação inicial entregue, instalação e validação HTTP pendentes. A versão documental não é a versão 1.0.0 do software.

## 1. Referência do desenvolvimento

Histórico consolidado do Documento Mestre, pacotes incrementais disponíveis e saída local de Git informada em 15/12/2026. Não são datas de commits recuperadas individualmente. SHA desconhecido é omitido, não inventado. A cópia atual de 59 fontes coincide com a anterior, mas não substitui um log completo do Git.

| Commit | Entrega histórica | Evidência / estado |
|---|---|---|
| 01 | Estrutura inicial | Histórico de entrega |
| 02 | Identidade visual | Pacote incremental disponível; histórico de entrega |
| 03 | NavBar e revisão | Pacote incremental disponível; histórico de entrega |
| 04 | Header | Pacote incremental disponível; histórico de entrega |
| 05 | Rotas | Pacote incremental disponível; histórico de entrega |
| 05A | Estrutura de testes nativos (node --test) | Histórico de entrega |
| 06 | Componentes reutilizáveis | Pacote incremental disponível; histórico de entrega |
| 07 | Início e páginas reservadas | Pacote incremental disponível; histórico de entrega |
| 08 | Arquitetura financeira | Pacote incremental disponível; histórico de entrega |
| 09 | Visão Geral financeira | Pacote incremental disponível; histórico de entrega |
| 10 | Lançamentos | Pacote incremental disponível; histórico de entrega |
| 11 | Drawer de lançamento | Pacote incremental disponível; histórico de entrega |
| 12 | Filtros e paginação | Pacote incremental disponível; histórico de entrega |
| 13 | Cadastro de contas e conciliação | Log local: `a2182c5` |
| 14 | Categorias e subcategorias | Pacote incremental disponível; histórico de entrega |
| 15 | Contas a pagar/receber e liquidações parciais | Log local: `d1e3e6a` |
| 16 | Movimentações, transferências e estornos | Log local: `f4533cb` |
| 17 | Evolução financeira e comparação entre períodos | Log local: `53b887e`; baseline validado |

## 2. 15/12/2026 — planejamento e validações antes do Commit 18

- Arquitetura do FoodManager revisada: 06.11.1 e 06.11.4 aguardam provedor/plano; demais decisões de arquitetura preservadas. Arquitetura central ERP Company v1.0 aprovada (8 capítulos, 138 itens); FoodManager primeiro, integração futura.
- PoC QZ Tray/ESC-POS: 9/9 grupos preliminares, 11/11 cenários de falha e 7/7 segurança em escopo experimental. T09 é grupo subdividido, não somar como testes independentes. Bloqueio manual original e renovação aceitos; INC-PRINT-001 sobre comando de bloqueio não resolvido. 07.04 adiada. Documentação experimental v0.1.1 preservada integralmente.
- Auditoria local do usuário: `53b887e` main, Node 26.13.1/npm 11.20.0, 201 testes aprovados, lint sem erros, build 6,32 s; alerta 806,63 kB (gzip 228,49 kB). Sem comprovação nova de homologação operacional.
- Fontes do projeto configuradas conforme confirmação do responsável; governança v1.1 e continuidade v1.0 vigentes na referência.

## 3. Commit 18 — Fundação documental

**Data da elaboração:** 15/12/2026. **Estado:** entregue e aplicado conforme confirmação do responsável; hash e testes após aplicação ainda não informados. Versão dos novos documentos 1.0.0. Mensagem proposta: `docs: consolida a arquitetura, o roadmap e os padrões técnicos do FoodManager`.

Adiciona guia de entrada, arquitetura, padrões, contribuição, histórico, inventário, roadmap, consolidação de requisitos e relatórios de baseline; inclui fontes integrais de referência e pacote histórico de impressão v0.1.1 (42 arquivos preservados). PDFs para consulta, MD para edição. Nenhum arquivo de código da aplicação, dependência ou banco foi alterado; scripts de PoC copiados como evidência, sem integração à aplicação.

Validação nesta sessão: 59/59 fontes idênticas, 14 testes recuperados, 201/201 testes em Node 22.16.0, lint e build tentados mas indisponíveis por ausência de executáveis instalados (código 127). Conferir aplicação local. O alerta de tamanho do bundle permanece como dívida técnica; tratar sob escopo aprovado, proposta Commit 27.

## 4. Próximas entregas

Commit 19 autorizado e entregue parcialmente: fundação local, instalação e HTTP pendentes. Commit 20 será proposto após validação local e confirmação de hash. A ordem dos demais commits é proposta no ROADMAP, sujeita à revisão de dependências. A versão do software não foi promovida para 1.0.0.

## 5. Commit 19 — Estrutura inicial do backend

15/12/2026: pacote backend 0.1.0, Express 5.3.0 declarado, ESM, configuração local, health, erros estruturados, testes unitários/HTTP preparados. Nenhuma alteração frontend ou banco. 24 testes unitários e 201 regressão frontend aprovados; sintaxe de 7 JS aprovada; HTTP bloqueado por instalação npm EAI_AGAIN, lockfile pendente; lint/build frontend não executáveis aqui. Node 22.16.0 no ambiente de testes, Node 24/26 a validar. Sem hash/aplicação confirmada do Commit 19. Mensagem proposta: `feat: implementa a estrutura inicial do backend do FoodManager`. Ver docs/validation/COMMIT19.md.
