<!-- ERP COMPANY — FOODMANAGER
@file FILE_REGISTRY.md
@module Documentation
@layer Documentation
@description EN: File registry and responsibility map / PT: Inventário de arquivos e responsabilidades
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-29
@modifiedBy Matheus Rodrigues
@version 1.3.77
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-29 | 1.3.77 | Matheus Rodrigues | FIX | Fresh HTTP sockets in delivery QA / Conexões HTTP novas no QA Delivery
@history 2026-12-29 | 1.3.76 | Matheus Rodrigues | FIX | Separate QA components for Fast Refresh / Separação dos componentes QA para Fast Refresh
@history 2026-12-29 | 1.3.75 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
@history 2026-12-29 | 1.3.74 | Matheus Rodrigues | FEAT | Administrative delivery frontend QA / Frontend administrativo Delivery QA
@history 2026-12-29 | 1.3.73 | Matheus Rodrigues | FIX | Non-disruptive background reads / Leituras em segundo plano sem interromper digitação
@history 2026-12-29 | 1.3.72 | Matheus Rodrigues | FEAT | Final bounded physical QA / QA físico final delimitado
@history 2026-12-29 | 1.3.71 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
@history 2026-12-29 | 1.3.70 | Matheus Rodrigues | FIX | Synchronize QA history failure / Sincronizar falha de histórico no QA
@history 2026-12-29 | 1.3.69 | Matheus Rodrigues | FIX | Stable manual print history / Histórico de impressão manual estável
-->

## 43.3 — Correção do transporte HTTP do QA (29/12/2026)

Base local `07fc0f263e7d07a7414e152a8c7c15071316e177`, 43.3 e correção de lint aplicadas sem commit, 477/477 arquivos verificados pelo aplicador. QA local reportado: frontend 40/40, build 5,45 s, lint direcionado sem saída de erros/avisos e regressão 18/18; backend 107/107; integrações 7/8 (MongoDB real, navegador integrado e laboratório React aprovados). Teste HTTP real falhou com ECONNRESET e reproduziu isoladamente. Não se comprova a etapa exata da falha no log original. Hipótese: reutilização de socket pelo fetch após restart na mesma porta. PDV e pedidos já utilizam conexão nova por requisição.

Correção autorizada: o teste Delivery passa a usar adaptador local dedicado com node:http, agent:false e Connection: close, escopo loopback, rotas delimitadas, cookies preservados entre gerações do servidor, timeout e diagnóstico por número/método/rota/código sem dados sensíveis. Sem redirecionamento ou repetição de gravações; preserva respostas HTTP e todas as asserções originais. `lab27.js`, código comercial, banco, permissões, frontend, impressão e dependências inalterados. QA de engenharia Node 22.16.0: 20/20 execuções (15 domínio/API e 5 regressões de transporte com servidor TCP real em loopback, reinício na mesma porta, conexões distintas, interrupção, respostas HTTP, recusa de destino/redirecionamento e ausência de reenvio). Integração Delivery completa bloqueada na importação de mongodb ausente; a causa original e a correção no Windows ainda requerem validação local. Não é homologação comercial. Preservar resultados anteriores não afetados; não somar execuções sobrepostas.

| Arquivo | Estado | Responsabilidade |
|---|---|---|
| `backend/integration/delivery.test.js` | Modificado | Cenário HTTP real; preserva asserções e usa transporte dedicado |
| `backend/integration/deliveryHttpTransport.js` | Novo | Transporte HTTP exclusivo de teste, sem reutilização de sockets |
| `backend/tests/deliveryHttpTransport.test.js` | Novo | Regressões de transporte em loopback sem dependência MongoDB |
| `CHANGELOG.md` | Modificado | Evidências, diagnóstico e limites |
| `FILE_REGISTRY.md` | Modificado | Inventário incremental |

## 43.3 — Correção de lint do laboratório (29/12/2026)

QA local informado: frontend 40/40 e build 5,45 s; três erros `react-refresh/only-export-components` em `deliveryQa.jsx`, sem avisos de lint direcionado. Correção autorizada antes do commit: três componentes extraídos e exportados em `DeliveryQaComponents.jsx`; entrada mantém inicialização, restrições QA e navegação. Sem desativar regras. `deliveryRegions.test.mjs` amplia a regressão estrutural. Backend, collections, permissões, PDV, impressão e dependências preservados. Lint real e regressão de navegador pendentes no ambiente local; nenhuma afirmação de aprovação antecipada. Commit permanece pendente na base `07fc0f263e7d07a7414e152a8c7c15071316e177`.

## 43.3 — Administração persistente do Delivery (29/12/2026)

Base confirmada localmente: `07fc0f263e7d07a7414e152a8c7c15071316e177` (main, limpa). 43.2 encerrada: 16 arquivos, 467/467 hashes após aplicação, QA local frontend 32/32, navegador 1/1, manual 10/10 e build 5,04 s. Autorização explícita da 43.3 sem produção. Candidata 43.3 não aplicada localmente nem commitada. FoodManager 0.21.0; 0.22.0 planejada, Print Agent 0.3.0 preservado. 42/71 etapas encerradas (59,2% nominal, não prontidão).

- API autenticada GET/POST `/api/v1/delivery/regions` e POST `/api/v1/delivery/regions/minimum`; rota `/delivery` real protegida. `/minhas-entregas` preservada; laboratório 43.2 isolado permanece disponível. Nenhuma mudança no PDV, pedidos, pagamentos ou impressão.
- `delivery_regions_v1`: sequência imutável por empresa/unidade/escopo QA. `delivery_settings_v1`: sequência de valor mínimo por empresa/escopo QA, unidade originadora auditada. Valores em centavos, revisão otimista por sequência com `_id_` único e escrita majority+j. Eventos `from/to` preservam cadastro, taxas e status. Sem exclusão, migração ou importação comercial. Auditoria reutiliza `security_audit_v1` e `security_pending_v1`; recuperação de auditoria pendente. API exibe até 100 eventos ao administrador, armazena todos. Reconstrução lê eventos da sequência, monitorar crescimento antes da escala; sem índice adicional nesta candidata.
- Direitos 196–201 e 207: proprietário/gestor administram, gerente/recepção consultam conforme acesso efetivo. Consulta 201 pode ser atribuída apenas por função pelo mecanismo existente (`jobOnly`), sem concessão individual ou automática a novas funções; ações administrativas não delegáveis. Escopo resolvido pelo servidor, revisão/autorizações revalidadas antes da gravação, conflito 409, resultado incerto exige nova consulta. Sem transação distribuída com mudanças de autorização; manter verificações existentes.
- Valor mínimo inicialmente desligado, zero; ao desligar preserva o último valor configurado. Critério de cálculo no pedido será validado na 43.4. Dados MAT-02 separados para conferência, não semeados. Duplicidade exige confirmação, não elimina registros. Usuário somente consulta não recebe histórico administrativo.
- Engenharia: Node 22.16.0, 92/92 execuções focadas aprovadas, incluindo 15 novos testes backend e 4 novos API frontend. MongoDB/Playwright/React/Vite ausentes no ambiente: integrações reais, navegador, navegação completa e build/lint local pendentes. Teste HTTP com dublê corrigido; expectativa antiga da lista delegável em teste de catálogo alinhada à lista existente, sem remover direitos. Nenhuma dependência adicionada. Não contar execuções sobrepostas como casos únicos.
- Próximo: aplicar com preflight, rodar QA MongoDB e navegador em laboratório sintético, homologar e confirmar commit. 43.4: endereço/taxa snapshot no pedido, regras de pendência e recebimento antecipado, opção A de bloqueio das duas vias até endereço completo e confirmação; não implementado na 43.3. 43.5: QA integrado e fechamento. Lint global, chunk Vite e fiscal permanecem pendentes; demonstração 04/01/2027 com risco alto, sem produção.

### Inventário incremental 43.3

| Arquivo | Estado |
|---|---|
| `ARCHITECTURE.md` | Modificado |
| `CHANGELOG.md` | Modificado |
| `FILE_REGISTRY.md` | Modificado |
| `ROADMAP.md` | Modificado |
| `backend/README.md` | Modificado |
| `backend/integration/catalogs.test.js` | Modificado |
| `backend/integration/delivery.test.js` | Novo |
| `backend/integration/deliveryIntegratedUi.test.js` | Novo |
| `backend/integration/deliveryRegionsUi.test.js` | Modificado |
| `backend/integration/lab27.js` | Modificado |
| `backend/integration/labQa.js` | Modificado |
| `backend/src/auth/authorization.js` | Modificado |
| `backend/src/auth/permissions.js` | Modificado |
| `backend/src/auth/routes.js` | Modificado |
| `backend/src/auth/service.js` | Modificado |
| `backend/src/catalogs/jobRights.js` | Modificado |
| `backend/src/core/audit/repository.js` | Modificado |
| `backend/src/core/audit/sanitizer.js` | Modificado |
| `backend/src/delivery/model.js` | Novo |
| `backend/src/delivery/repository.js` | Novo |
| `backend/src/delivery/routes.js` | Novo |
| `backend/tests/authorization.test.js` | Modificado |
| `backend/tests/delivery.test.js` | Novo |
| `frontend/README.md` | Modificado |
| `frontend/src/features/delivery/DeliveryIntegrated.jsx` | Novo |
| `frontend/src/features/delivery/DeliveryRegions.jsx` | Modificado |
| `frontend/src/features/delivery/deliveryApi.js` | Novo |
| `frontend/src/features/delivery/deliveryQa.jsx` | Modificado |
| `frontend/src/features/delivery/deliveryRegions.css` | Modificado |
| `frontend/src/layouts/components/navigation.js` | Modificado |
| `frontend/src/routes/router.jsx` | Modificado |
| `frontend/tests/deliveryApi.test.mjs` | Novo |
| `frontend/tests/deliveryRegions.test.mjs` | Modificado |
| `frontend/tests/navigation.test.mjs` | Modificado |

### Histórico de cabeçalhos arquivado (43.3)

- `ARCHITECTURE.md`: @history 2026-12-29 | 1.0.5 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop
- `CHANGELOG.md`: @history 2026-12-29 | 1.0.67 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
- `FILE_REGISTRY.md`: @history 2026-12-29 | 1.3.68 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
- `ROADMAP.md`: @history 2026-12-29 | 1.0.67 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
- `backend/README.md`: @history 2026-12-28 | 1.19.57 | Matheus Rodrigues | FEAT | Windows QA desktop packaging / Empacotamento desktop QA Windows
- `backend/integration/lab27.js`: * @history 2026-12-28 | 0.19.8 | Matheus Rodrigues | FEAT | Persistent print queue / Fila persistente de impressão
- `backend/integration/labQa.js`: * @history 2026-12-22 | 0.20.0 | Matheus Rodrigues | TEST | Seed extra lab samples / Semear exemplos de acréscimos no laboratório
- `backend/src/auth/authorization.js`: * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
- `backend/src/auth/permissions.js`: * @history 2026-12-22 | 0.20.1 | Matheus Rodrigues | DOCS | Header history reconciliation / Conciliação do histórico do cabeçalho
- `backend/src/auth/routes.js`: * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
- `backend/src/auth/service.js`: * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
- `backend/src/catalogs/jobRights.js`: * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
- `backend/src/core/audit/repository.js`: * @history 2026-12-17 | 0.8.1 | Matheus Rodrigues | FEAT | Technical identity and MFA / Identidade técnica e MFA
- `backend/src/core/audit/sanitizer.js`: * @history 2026-12-22 | 0.22.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
- `frontend/README.md`: @history 2026-12-19 | 1.7.0 | ERP Company | DOCS | Managed account consolidation / Consolidação de contas gerenciadas
- `frontend/src/routes/router.jsx`: * @history 2026-12-18 | 1.9.0 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil

## 43.2 — Frontend administrativo de regiões e taxas (29/12/2026)

Base local confirmada pelo responsável: `0aa2755282040520a83359bf5733b731d8cd1f01` (main, árvore limpa; 42.5 commitada, 30 arquivos, 462 inserções, 119 remoções). FoodManager 0.21.0, Print Agent QA 0.3.0; 0.22.0 planejada, não lançada. Etapas 01–42 encerradas no escopo documentado, 42/71 = 59,2% nominal. 43.1 concluída: cinco rodadas e opção A aprovadas, prévia 0.1.2 aceita. Matheus Rodrigues autorizou 43.2 frontend em laboratório, sem produção. Base de engenharia reconstruída de entregas incrementais, 459/459 hashes verificados com manifesto final 42.5; HEAD e estado da cópia Windows exigem preflight.

Decisões: uma unidade operacional inicial, sem seletor; preservar futura separação empresa/unidade no servidor. Delivery administrativo no menu lateral (regiões, central, entregadores, controle de valores, prestação de contas); operação no Caixa/PDV terá somente Central de entregas (44) e Entregadores (45). Regiões por bairro/região, sub-região/rua opcional, cadastro manual, pesquisa, taxa automática selecionada no PDV (43.4), possibilidade de nome repetido com aviso e confirmação, sem exclusão; situação ativa/inativa e histórico. MAT-02 TAXAS ENTREGAS.ods recuperada em ZIP, conferência de registros reais pendente; nenhuma importação ou persistência real. Mínimo por empresa opcional (subtotal dos produtos como referência provisória, a validar). Suspensão geral do Delivery, estimativa de entrega, importador de planilha e controle de desperdício adiados.

Opção A: registro de pedido incompleto somente após diálogo/lista de obrigatórios faltantes, asteriscos e destaque; preservar recebimentos antecipados conferidos sem duplicidade; bloquear ambas as vias e despacho enquanto incompleto. Após regularização, confirmar impressão das vias ainda não emitidas; pedido originalmente completo segue política automática, inclusive pagamento previsto na entrega. Via cozinha sem endereço/valores, controle interno de comanda; via cliente/entrega com endereço e valores, grampeada à embalagem. Troco previsto separado de recebimento efetivo e custódia do motoboy (46). Validar compatibilidade financeira e idempotência na 43.4; nenhuma destas regras de pedidos, pagamentos, impressão ou despacho foi implementada nesta candidata 43.2. Papel Delivery integrado pendente de equipamento; não repetir testes físicos anteriores sem razão.

Implementação candidata: componente React administrativo, editor lateral nativo, validação em centavos inteiros, pesquisa normalizada, filtros, paginação, confirmação de duplicidade e mudança de taxa, status, mínimo e histórico local fictício. Cinco exemplos, descarte ao sair/recarregar; sem acesso comercial, rede, armazenamento, dados reais ou impressão. Rota `/delivery` reservada em `pendingModules` com capacidade `delivery-admin` ainda não emitida pelo servidor; preservar `/minhas-entregas`, sem conceder permissão real. Laboratório separado em `delivery-qa.html`, dev Vite modo `qa-delivery` e loopback 127.0.0.1, sem API/proxy, reutiliza App/menu/tema reais com capacidades sintéticas apenas nessa entrada; outros módulos são referências, não operações. Build normal não importa a UI simulada. Backend operacional, PDV, pagamentos, agente e dependências inalterados. Permissões efetivas 196–207, MongoDB, histórico durável e integração comercial são próximos escopos; sem alterar banco nesta subetapa. Não publicar o laboratório.

QA engenharia Node 22.16.0: 65/65 execuções aprovadas (17 novas e 48 regressões de frontend/autorização); análise sintática de JS/JSX por TypeScript e node --check. Suíte completa de navegação bloqueada na importação de React, navegador bloqueado na importação de Playwright; build/lint real não executados por dependências ausentes. QA local em Node compatível, incluindo navegador e build normal, pendente. Não somar execuções repetidas. Sem aplicação local ou commit 43.2 confirmados. Risco da demonstração 04/01/2027 alto; não é autorização de implantação. Preservar lint global prévio, fiscal e demais pendências de 42.5; DanceManager inalterado.

### Inventário incremental 43.2

| Caminho | Estado |
|---|---|
| `ARCHITECTURE.md` | Modificado |
| `CHANGELOG.md` | Modificado |
| `FILE_REGISTRY.md` | Modificado |
| `ROADMAP.md` | Modificado |
| `backend/integration/deliveryRegionsUi.test.js` | Novo |
| `frontend/README.md` | Modificado |
| `frontend/delivery-qa.html` | Novo |
| `frontend/src/features/delivery/DeliveryRegions.jsx` | Novo |
| `frontend/src/features/delivery/deliveryQa.jsx` | Novo |
| `frontend/src/features/delivery/deliveryRegions.css` | Novo |
| `frontend/src/features/delivery/regionsModel.js` | Novo |
| `frontend/src/layouts/components/Sidebar.jsx` | Modificado |
| `frontend/src/layouts/components/navigation.js` | Modificado |
| `frontend/tests/deliveryRegions.test.mjs` | Novo |
| `frontend/tests/navigation.test.mjs` | Modificado |
| `frontend/vite.delivery.config.mjs` | Novo |

**Histórico de metadados anterior preservado:**

- @history 2026-12-29 | 1.3.67 | Matheus Rodrigues | FEAT | Manual print intent backend / Backend de solicitações manuais de impressão

---


## 42.5 — Correção complementar de fluidez (29/12/2026)

Matheus Rodrigues confirmou homologação manual original 14/14, atualização 0.2.0 → 0.3.0 e vinculação física; relatou perda de foco durante digitação, percebida como intervalo de 1000 ms. Autorizou correção complementar em ambiente isolado, sem produção. Não foi comprovado que o agente físico causa o sintoma; duas causas de interface verificadas no código: `orderState.busy` da consulta de 3 s desmontava o formulário de reimpressão; `busy` de Caixa/menu e revalidação do carrinho desabilitavam campos locais durante GETs. O contador visual de 1 s da Central continuava ativo mesmo oculto.

Separar bloqueio de escrita de leitura passiva. `cartController` marca `refreshing` somente para consulta de workspace confirmado sem pendência, com gate válido; contatos locais podem ser digitados durante essa leitura, preservados na publicação seguinte. Mutações continuam bloqueadas durante leitura, revisão incompatível, recusa, perda de conexão e resultado incerto. `PdvIntegrated` mantém campos locais de contato e personalização editáveis durante leitura normal, sem liberar gravação. `OrdersCenter` preserva formulário de impressão em consulta normal; `OrderPrinting` mantém bloqueio de submissão durante sincronização de pedidos e a validação de revisão/direitos, e oculta projeção em caso de recusa/falha real. Timer visual não roda quando a Central está oculta ou a aba não está visível. Não reduzir intervalos de sincronização nem mudar backend operacional, transporte, cota, assinatura, fila, valores financeiros, dependências ou desktop 0.3.0. Nenhuma nova impressão física necessária para esta correção de UI, salvo regressão observada.

QA engenharia: 80/80 testes direcionados frontend (inclui dois novos casos de leitura passiva e bloqueio por revisão/recusa/pendência); 55/55 integração de pedidos/gateway, com sobreposição de casos. Browser ampliado com GET retido e verificação de identidade do nó/foco/texto (nome, observação, personalização, pesquisa tablet, pagamento e reimpressão), preservando testes anteriores. Execução de navegador e fluidez real ainda pendentes; sem extrapolar testes de controlador para prova visual. 42.5 ainda sem commit: base HEAD de00e4a, 23 caminhos modificados da candidata original, 459 hashes antes da correção. Lint global anterior continua pendente antes de 0.22.0. Sem produção. Após QA local direcionado, confirmar commit conjunto e consolidar Fontes preservando DanceManager e históricos.



### Inventário da correção complementar

| Caminho | Versão anterior → nova |
|---|---|
| `ARCHITECTURE.md` | 1.0.9 → 1.0.10 |
| `CHANGELOG.md` | 1.0.71 → 1.0.72 |
| `FILE_REGISTRY.md` | 1.3.72 → 1.3.73 |
| `ROADMAP.md` | 1.0.71 → 1.0.72 |
| `backend/README.md` | 1.19.62 → 1.19.63 |
| `backend/integration/ordersIntegratedUi.test.js` | 0.1.6 → 0.1.7 |
| `frontend/src/features/cash/CashIntegrated.jsx` | 0.1.6 → 0.1.7 |
| `frontend/src/features/orders/OrderPrinting.jsx` | 0.1.2 → 0.1.3 |
| `frontend/src/features/orders/OrdersCenter.jsx` | 0.1.10 → 0.1.11 |
| `frontend/src/features/pdv/PdvCartPresentation.jsx` | 0.1.1 → 0.1.2 |
| `frontend/src/features/pdv/PdvIntegrated.jsx` | 0.2.3 → 0.2.4 |
| `frontend/src/features/pdv/cartController.js` | 0.1.1 → 0.1.2 |
| `frontend/tests/pdvCart.test.mjs` | 0.1.0 → 0.1.1 |

Históricos excedentes preservados integralmente:

- `backend/integration/ordersIntegratedUi.test.js`: `@history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Real React and MongoDB / React e MongoDB reais`
- `frontend/src/features/cash/CashIntegrated.jsx`: `@history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Persistent cash interface / Interface persistente do Caixa`
- `frontend/src/features/orders/OrdersCenter.jsx`: `@history 2026-12-27 | 0.1.3 | Matheus Rodrigues | FEAT | Use server rights and saved display preferences / Usar direitos do servidor e preferências visuais`
- `ARCHITECTURE.md`: `@history 2026-12-28 | 1.0.3 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada`
- `ARCHITECTURE.md`: `@history 2026-12-28 | 1.0.2 | Matheus Rodrigues | FEAT | Agent UI and QZ decision / Interface do agente e decisão QZ`
- `CHANGELOG.md`: `@history 2026-12-29 | 1.0.65 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop`
- `CHANGELOG.md`: `@history 2026-12-28 | 1.0.64 | Matheus Rodrigues | FEAT | Windows QA desktop packaging / Empacotamento desktop QA Windows`
- `ROADMAP.md`: `@history 2026-12-29 | 1.0.65 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop`
- `ROADMAP.md`: `@history 2026-12-28 | 1.0.64 | Matheus Rodrigues | FEAT | Windows QA desktop packaging / Empacotamento desktop QA Windows`
- `backend/README.md`: `@history 2026-12-28 | 1.19.56 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada`
- `backend/README.md`: `@history 2026-12-28 | 1.19.55 | Matheus Rodrigues | FEAT | Agent UI and QZ decision / Interface do agente e decisão QZ`
- `FILE_REGISTRY.md`: `@history 2026-12-29 | 1.3.66 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop`
- `FILE_REGISTRY.md`: `@history 2026-12-28 | 1.3.65 | Matheus Rodrigues | FEAT | Windows QA desktop packaging / Empacotamento desktop QA Windows`

## 42.5 — Candidata de homologação física final (29/12/2026)

**Inventário incremental:** 23 caminhos modificados; zero novos, exclusões ou renomeações.

| Caminho | Versão anterior → candidata |
|---|---|
| `ARCHITECTURE.md` | 1.0.8 → 1.0.9 |
| `CHANGELOG.md` | 1.0.70 → 1.0.71 |
| `FILE_REGISTRY.md` | 1.3.71 → 1.3.72 |
| `ROADMAP.md` | 1.0.70 → 1.0.71 |
| `backend/README.md` | 1.19.61 → 1.19.62 |
| `backend/integration/agentIntegrated.test.js` | 0.1.4 → 0.1.5 |
| `backend/integration/agentIntegratedLab.js` | 0.1.3 → 0.1.4 |
| `backend/integration/ordersIntegratedLab.js` | 0.1.7 → 0.1.8 |
| `backend/integration/ordersIntegratedUi.test.js` | 0.1.5 → 0.1.6 |
| `backend/package.json` | 0.21.0 → 0.21.0 |
| `backend/src/printing/agentDispatch.js` | 0.1.5 → 0.1.6 |
| `backend/src/printing/agentMonitor.js` | 0.1.3 → 0.1.4 |
| `backend/src/printing/agentStatusClient.js` | 0.1.6 → 0.1.7 |
| `backend/src/printing/agentStatusServer.js` | 0.1.6 → 0.1.7 |
| `backend/tests/agentDispatch.test.js` | 0.1.5 → 0.1.6 |
| `frontend/src/features/payments/paymentsQa.css` | 0.1.4 → 0.1.5 |
| `print-agent/desktop/README.md` | 0.2.0 → 0.3.0 |
| `print-agent/desktop/desktop.test.mjs` | 0.2.0 → 0.2.1 |
| `print-agent/desktop/package-lock.json` | 0.2.0 → 0.3.0 |
| `print-agent/desktop/package.json` | 0.2.0 → 0.3.0 |
| `print-agent/desktop/stage.mjs` | 0.2.0 → 0.3.0 |
| `print-agent/runtime.mjs` | 0.1.1 → 0.1.2 |
| `print-agent/ui/app.js` | 0.1.4 → 0.1.5 |

**Base e autorização:** Matheus Rodrigues autorizou integralmente 42.5, sem produção, com correção visual do cancelamento, reimpressão/recuperação física delimitada e instalador QA 0.3.0. Etapa 42.4 aplicada localmente 31/31, QA local 247/247 impressão, 55/55 pedidos/gateway, 2/2 MongoDB agente, 1/1 navegador pedidos, 4/4 navegador agente, 15/15 desktop; 324 execuções com possíveis sobreposições, sintaxe/lint direcionado/build aprovados, homologação manual 12/12 (segundo checklist corrige o anterior 0/12). Commit `de00e4a8ed70532ce7221a62aceee7880f214640`, main limpa, 31 caminhos, 422 inserções/97 remoções. Base reconstruída 459/459 exatos. FoodManager 0.21.0; 0.22.0 planejada; Print Agent instalado 0.2.0. Até aceite e commit da candidata 42.5, 41/71 etapas encerradas (57,7% nominal); 42.1–42.4 encerradas. Demonstração 04/01/2027, risco alto.

**Fronteira:** comando adicional `npm run lab:qa:printing:agent-final-physical`, somente Windows, ambiente fictício, loopback e banco de teste; o modo físico legado continua sem eventos manuais e sem rotação. Canal final permite conciliar o mesmo outbox manual/recovery somente no laboratório explicitamente autorizado, não em modo padrão. Direitos 70/71 e financeiro, escopo, revisão, CAS, auditoria, identidade por tarefa, hashes e snapshots da 42.2–42.4 preservados. Nenhum endpoint comercial novo, migração, dependência ou alteração financeira. QZ Tray descontinuado como transporte oficial, componentes históricos preservados.

**Segurança:** cota conservadora de seis liberações de bytes assinados (cada liberação consome uma tentativa mesmo se resposta ou envio falhar), controlada pelo orquestrador do servidor em memória por execução da unidade sintética, compartilhada entre sessões, além do limite nativo já existente. Não se trata de cota persistente comercial. Não retomar uma unidade anterior após reinício de laboratório; CLI cria unidade fictícia nova. Status e monitor HMAC incluem cota e contagem resolved no contrato final; assinatura, chave temporária nova, contexto da estação, ticket de uso único, prazo e bytes exatos mantidos. A versão anterior não entende o HMAC ampliado. `VINCULAR` revoga e drena o canal anterior, concilia e só cria outro se não há estado sending/reserved/uncertain/failed sem resolução nem cota esgotada. O agente anterior deve ser encerrado; nova sessão começa pausada, exige confirmação física novamente. Falha incerta interrompe; somente conferência autorizada e durável pode liberar nova sessão. `found` sem nova tarefa, `missing` nova tarefa única, `unknown` bloqueio. Histórico original não é reescrito, `resolved` é projeção separada. Não fazer injeção de falha no físico; comandos sintéticos continuam exclusivos da simulação. Não fabricar falha física nem repetir resultado duvidoso; prova real de recuperação somente se ocorrer falha genuína, senão distinguir prova automatizada com dublê de prova de papel pendente.

**Interface:** CSS em `paymentsQa.css`, seletor restrito ao botão Cancelar pedido do painel, largura total, flex-basis 100%, min-height 40px, texto centralizado; mesma ação e permissões, sem correção de regra funcional de cancelamento. Teste Playwright mede x/largura/altura em PC/tablet. Runtime não publica estado bloqueado antes da atualização da contagem após tentativa incerta. UI indica tentativas/liberações QA; aceite não confirma papel.

**Desktop:** versão 0.3.0 no package e lock raiz e estágio gerado; dependências e overrides idênticos; lista de 20 arquivos do estágio preservada, modo simulado padrão, confirmação nativa antes de vínculo, sem credenciais persistidas; NSIS Windows x64 por usuário, mesmo appId, sem publicação. Instalador não compilado neste ambiente Linux/Node 22.16.0; gerar em Windows Node 24/26 após auditoria, conferir hash/versão e status de assinatura, não desativar proteção. Assinatura digital e ASAR/hardening comercial pendentes.

**QA de engenharia:** impressão 251/251 final (247 anteriores + 4 testes de canal final com transporte dublê, incluindo rotação, limite, assinatura, lease e runtime); pedidos/gateway 55/55; desktop 15/15; sintaxe backend/desktop aprovada. Uma execução intermediária 249/250: estado blocked publicado antes do refresh de monitor, corrigido e reexecutado. MongoDB/Playwright indisponíveis (ERR_MODULE_NOT_FOUND), Vite/ESLint/Electron Builder não instalados; integração real ampliada (3 testes MongoDB agente), browser PC/tablet e build/instalador Windows não confirmados. Nenhum envio físico, acesso remoto ou produção em engenharia. QA local e manual pendentes nesta candidata.

**Continuidade:** aplicar com preflight 459/459 e backup; executar QA local indicado na entrega; gerar e instalar 0.3.0 localmente; homologar modo físico com até seis liberações e verificar papéis/ausência de duplicação, sem fabricar falhas. Após aceites e commit, consolidar 41/42 nas Fontes e avançar para 43 (Delivery). Lint global anterior (5 erros, 4 avisos) obrigatório antes de 0.22.0, correção separada autorizada depois; margens/economia de papel adiadas (revisão proposta 66), assinatura, identidade permanente, ASAR, fiscal, MAT/TEC, tablet físico HTTPS e segurança comercial preservados. Não confundir demonstração com produção.

## 42.4 — Recuperação autorizada de falhas (29/12/2026)

**Inventário incremental:** 31 caminhos modificados; sem novos, exclusões, renomeações ou dependências.

| Caminho | Versão |
|---|---|
| `ARCHITECTURE.md` | 1.0.7 → 1.0.8 |
| `CHANGELOG.md` | 1.0.69 → 1.0.70 |
| `FILE_REGISTRY.md` | 1.3.70 → 1.3.71 |
| `ROADMAP.md` | 1.0.69 → 1.0.70 |
| `backend/README.md` | 1.19.60 → 1.19.61 |
| `backend/integration/agentIntegrated.test.js` | 0.1.3 → 0.1.4 |
| `backend/integration/agentIntegratedLab.js` | 0.1.2 → 0.1.3 |
| `backend/integration/agentUiBrowser.test.js` | 0.1.2 → 0.1.3 |
| `backend/integration/lab27.js` | 0.19.13 → 0.19.14 |
| `backend/integration/ordersGateway.js` | 0.1.2 → 0.1.3 |
| `backend/integration/ordersGateway.test.js` | 0.1.2 → 0.1.3 |
| `backend/integration/ordersIntegratedLab.js` | 0.1.6 → 0.1.7 |
| `backend/integration/ordersIntegratedUi.test.js` | 0.1.4 → 0.1.5 |
| `backend/src/core/audit/sanitizer.js` | 0.24.3 → 0.24.4 |
| `backend/src/orders/repository.js` | 0.1.4 → 0.1.5 |
| `backend/src/orders/routes.js` | 0.1.4 → 0.1.5 |
| `backend/src/printing/agentMonitor.js` | 0.1.2 → 0.1.3 |
| `backend/src/printing/agentStatusClient.js` | 0.1.5 → 0.1.6 |
| `backend/src/printing/agentStatusServer.js` | 0.1.5 → 0.1.6 |
| `backend/src/printing/manualService.js` | 0.1.1 → 0.1.2 |
| `backend/src/printing/queueModel.js` | 0.1.1 → 0.1.2 |
| `backend/src/printing/queueReceipt.js` | 0.1.3 → 0.1.4 |
| `backend/src/printing/queueRepository.js` | 0.1.2 → 0.1.3 |
| `backend/src/printing/queueService.js` | 0.1.1 → 0.1.2 |
| `backend/tests/agentDispatch.test.js` | 0.1.4 → 0.1.5 |
| `backend/tests/printQueue.test.js` | 0.1.6 → 0.1.7 |
| `frontend/src/features/orders/OrderPrinting.jsx` | 0.1.1 → 0.1.2 |
| `frontend/src/features/orders/ordersApi.js` | 0.1.3 → 0.1.4 |
| `frontend/tests/ordersIntegrated.test.mjs` | 0.1.1 → 0.1.2 |
| `print-agent/ui/app.js` | 0.1.3 → 0.1.4 |
| `print-agent/ui/index.html` | 0.1.2 → 0.1.3 |

**Históricos de metadados excedentes preservados:**

- `backend/integration/lab27.js`: * @history 2026-12-27 | 0.19.7 | Matheus Rodrigues | FIX | Scoped financial inspection / Inspeção financeira delimitada
- `backend/integration/ordersIntegratedLab.js`: * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Shared order lab / Laboratório compartilhado de pedidos
- `backend/src/core/audit/sanitizer.js`: * @history 2026-12-22 | 0.21.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
- `backend/tests/printQueue.test.js`: * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Queue and failure scenarios / Cenários de fila e falha
- `ARCHITECTURE.md`: @history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.63 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.64 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
- `ROADMAP.md`: @history 2026-12-28 | 1.0.63 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
- `backend/README.md`: @history 2026-12-28 | 1.19.54 | Matheus Rodrigues | FEAT | Integrated simulated agent / Agente simulado integrado


**Base/autorização:** 42.3 homologada manualmente 13/13 e commitada localmente por Matheus no HEAD `85612a4b088c155477deaaea809e832c3eb5ce10`, main limpa, 28 caminhos, 498 inserções e 107 remoções. Duas correções de histórico/sincronização preservadas; QA 239/239 impressão, 53/53 pedidos, 2/2 pedidos MongoDB, 2/2 agente MongoDB, 15/15 desktop, 1/1 navegador após correções, lint direcionado e build aprovados; não somar sobreposições. Lint global anterior (5 erros, 4 avisos) pendente obrigatório antes da release 0.22.0. Responsável autorizou 42.4 integral, somente simulação, sem produção. Base reconstruída 459/459 SHA-256 exatos; HEAD real verificado pelo aplicador local. FoodManager 0.21.0, Print Agent instalado 0.2.0, 0.22.0 planejada. 41/71 (57,7% nominal), 42.1–42.3 encerradas, candidata 42.4 não aplicada nem homologada.

**Contrato e persistência:** endpoint `POST /api/v1/orders/:orderId/printing/recovery` com UUID da operação, revisão comercial esperada, evento e revisão do evento, via única, UUID da tentativa manual alvo ou null se automática, estado terminal esperado, decisão `found|missing|unknown` e observação obrigatória até 250 caracteres. Direito 71 independente do 70; consulta de pedido, modalidade, unidade sintética, expediente atual, sessão/dispositivo/autoridade e direito financeiro para via cliente; negar por padrão. Conferir última tentativa real equivalente, origem e hashes, ausência de outbox em trânsito e lease, estado failed/uncertain exato e ausência de resolução definitiva; verificar novamente autoridade antes de persistir. A operação usa o CAS técnico de `orders_v1.manualPrintRevision`, UUID/replay exato por ator e hash, auditoria `order.printRecovered` e `manualPrintRequests` imutável. `unknown` grava conferência sem outbox, sem liberar fila ou solicitar via; `found` grava conferência com outbox de conciliação (sem tarefa de impressão); `missing` grava intenção de recuperação com nova identidade por operação/via. Nenhuma coleção nova; limites anteriores 100 operações por pedido (inclusive conferências) e 200 tarefas automáticas/400 totais consultadas. Casos não localizados, revisão divergente, resultado pendente, cancelado, aceito, em reserva ou envio não recuperáveis por esse endpoint; não varrer intenções antigas da 42.2. Preservar campos e revisão comercial, ledger, pagamento, valores, itens e estoque; não afirmar exatamente uma saída em papel.

**Conciliação:** apenas worker integrado opt-in simulação materializa o outbox. Validar registro idêntico à intenção gravada, origem automática imutável, identidade/hash da tentativa alvo e escopo. `missing` cria nova tarefa `event:manual` tipo recovery com motivo RECUPERAÇÃO e aviso de conferir via anterior; snapshot/evento histórico preservado, delta/cancelamento não vira pedido completo; redigir valores de produção e códigos de cliente. `found` não cria tarefa. Depois da inserção durável quando aplicável, aplicar CAS de metadado `resolution` no alvo, preservando estado de transporte failed/uncertain, hash e histórico anteriores e adicionando anotação de conferência; verificar replay idêntico se resposta de CAS perdida. Retirar outbox somente após confirmação durável. Bloquear nova recuperação concorrente/duplicada da mesma tentativa; nova tentativa com falha exige sua própria conferência. Reimpressão normal após via localizada ou última recuperação aceita exige direito 70; não permitir nova via enquanto a tentativa relevante ainda pendente/incerta. O resultado físico nunca é inferido do estado de transporte.

**Agente:** no canal simulado integrado a projeção redigida mostra `resolved` (Conferida pelo operador) separadamente, sem converter a tentativa original em accepted. Contagem resolved adicional somente quando houver conferida, contrato físico/HMAC com sete estados intacto; modo físico inspeciona estados originais, não considera resolução simulada liberação e não consome eventos manuais. Sessão que parou por resultado incerto permanece parada, sem auto-restart; encerrar e usar VINCULAR para revogar/criar sessão explicitamente, após conferir a fila. Comandos exclusivamente CLI do laboratório simulado `SIMULAR INCERTEZA` e `SIMULAR FALHA` revogam o canal anterior, drenam, conferem fila sem lease/incerto pendente, reservam/iniciam/liquidam uma via pendente no banco sintético sem renderizar ou transmitir bytes; até seis injeções por execução. Em falha de injeção não repetir cegamente. Sem rota web para injeção, sem spooler físico. Resumo simulado reconhece eventos manuais, sem mudar resumo físico. Desktop instalado 0.2.0 contém contrato anterior; usar runtime atualizado do repositório, novo instalador reservado à 42.5.

**Interface:** dentro do diálogo compacto existente, opção Recuperar por via falha/incerta, escolha explícita localizada/ausente/não confirmada e observação. Preservar histórico aberto e redigir registros desatualizados durante falha de consulta. Mostrar resultado do transporte e conferência em separado, sem aceitar automaticamente; após perda de resposta, consultar UUID já gravado no histórico, sem reenvio. Layout e ações de cancelamento/pagamento preservados; botão Cancelar pedido desalinhado, ajuste estritamente visual proposto para 42.5, eventual defeito funcional separado. Economia de papel/margens adiadas, proposta etapa 66.

**QA de engenharia:** Linux Node 22.16.0, não substitui Windows Node suportado ^24/^26. Regressão impressão final 247/247 (239 anteriores + 8 novos), pedidos/gateway 55/55 (53 + 2 novos), segurança/auditoria 86/86, desktop 15/15, check aprovado e análise/transpilação sintática JSX aprovada. Há sobreposição entre suítes; não somar como casos únicos. HTTP real loopback com dublê da persistência prova bloqueio e rotação de agente, nova contagem simulada, gate físico, injeção sem transporte. Dublê MongoDB prova CAS, estados e perda de resposta; não equivale a servidor MongoDB. Provas real MongoDB + PC/tablet e navegador ampliadas, mas indisponíveis no ambiente (mongodb/playwright ausentes); lint e build indisponíveis (eslint/vite ausentes). Novo teste Chromium do monitor preparado, execução local requerida. Nenhum papel enviado; não houve acesso remoto, produção ou dados reais. Manter logs anteriores de falha/correção. Aplicador local com preflight HEAD, main, árvore limpa, 459 hashes, ZIP e backup, verificação e reversão; sem commit automático.

**Continuidade:** após aplicação, QA e aceite local, commit 42.4; 42.5 exige escopo e autorização específicos, homologação física controlada e instalador, ajuste visual Cancelar pedido proposto. Lint global antes de 0.22.0; assinatura digital, ASAR, identidade comercial, fiscal proprietário/contador, tablet físico HTTPS, MAT/TEC e segurança antes de operação comercial. 43–47 Delivery; 48–50 fechamento, contrato mínimo 51 antes/junto de 50; 51–57 financeiro/compras; 58–63 gestão/admin; 64–68 segurança/homologação; 69–71 implantação. Demonstração 04/01/2027 risco alto; nenhuma produção/aceite cliente autorizados. Fontes centrais a consolidar preservando DanceManager e históricos; não sobrescrever automaticamente.

## 42.3 — Sincronização do QA do histórico (29/12/2026)

**42.3 — segunda execução do navegador (29/12/2026):** lint direcionado (`OrderPrinting.jsx`, `OrdersCenter.jsx`, `ordersApi.js`) sem mensagens; build de QA concluído. Navegador 0/1, linha 67: `failedReads` observado 0 quando esperado 1. O estado de indisponibilidade também ocorre em atualizações normais; a asserção podia avançar antes da resposta 503 injetada. Correção exclusivamente no teste: sincronizar por resposta HTTP 503 específica de GET de impressão, exigir uma única falha injetada e estado de consulta não confirmada, reter leituras seguintes até verificar expansão e ausência de linhas antigas; liberar em `finally`, verificar recuperação, seleção, motivo, solicitação única, estado aceito e abertura/reabertura. Código de produto, segurança, financeiro e agente inalterados. QA navegador ainda pendente no Windows; não afirmar homologação. Débito lint global permanece (5 erros/4 avisos).

| Caminho | Versão |
|---|---|
| `backend/integration/ordersIntegratedUi.test.js` | 0.1.3 → 0.1.4 |
| `CHANGELOG.md` | 1.0.68 → 1.0.69 |
| `ROADMAP.md` | 1.0.68 → 1.0.69 |
| `FILE_REGISTRY.md` | 1.3.69 → 1.3.70 |

Metadados históricos excedentes (preservados integralmente):

- `CHANGELOG.md`: `@history 2026-12-28 | 1.0.62 | Matheus Rodrigues | FEAT | Agent UI and QZ decision / Interface do agente e decisão QZ`
- `CHANGELOG.md`: `@history 2026-12-28 | 1.0.61 | Matheus Rodrigues | FEAT | Integrated simulated agent / Agente simulado integrado`
- `ROADMAP.md`: `@history 2026-12-28 | 1.0.62 | Matheus Rodrigues | FEAT | Agent UI and QZ decision / Interface do agente e decisão QZ`
- `ROADMAP.md`: `@history 2026-12-28 | 1.0.61 | Matheus Rodrigues | FEAT | Integrated simulated agent / Agente simulado integrado`
- `FILE_REGISTRY.md`: `@history 2026-12-28 | 1.3.63 | Matheus Rodrigues | FEAT | Agent UI and QZ decision / Interface do agente e decisão QZ`
- `FILE_REGISTRY.md`: `@history 2026-12-28 | 1.3.62 | Matheus Rodrigues | FEAT | Integrated simulated agent / Agente simulado integrado`

## 42.3 — Correção do histórico e QA local (29/12/2026)

**42.3 — correção direcionada (29/12/2026):** aplicação Windows informada 28/28, 459 arquivos conferidos; 239/239 impressão, 53/53 pedidos/gateway (há sobreposição), 2/2 pedidos MongoDB, 2/2 agente MongoDB, 15/15 desktop, sintaxe e build aprovados. Navegador 0/1: registro manual aceito pelo transporte encontrado oculto, timeout 30 s. Causa candidata: o elemento `details` era desmontado quando a consulta deixava de estar atual (inclusive após limpar dados no envio); expansão nativa perdida. Correção autorizada: manter `details` montado, esconder todos os registros quando dados não confirmados, sem alterar seleção/motivo, permissões, pedidos, fila, despacho ou financeiro. Teste integrado ampliado para abrir antes de solicitar, falhar uma leitura GET de propósito, verificar ausência de linhas antigas, recuperação da seleção/motivo, expansão mantida após envio e recolhimento/reabertura explícitos; uma única solicitação persistida. Não habilitar impressão física. QA Windows da correção pendente, não commitada; HEAD `a529a214dc5dcce29a1fe4c3374653acde68a233`.

**Débito de lint anterior à 42.3 (comparação de arquivos, sem execução comparativa):** AuthContext.jsx 2 avisos de dependências (`restore`, `lock`); CashIntegrated.jsx 2 erros set-state-in-effect e 1 aviso `onExpired`; PaymentsIntegrated.jsx 2 erros (refs durante render e set-state-in-effect) e 1 aviso `consult`; PdvPreview.jsx 1 erro de pureza (`Date.now`). Total 5 erros/4 avisos; arquivos, config e dependências inalterados na 42.3. Corrigir separadamente antes da release 0.22.0, mediante autorização, sem desativar regras; regressões de autenticação, caixa, pagamentos e PDV indispensáveis. Build aprovado com aviso de chunk >500 kB; otimização separada. Manter cancelamento e economia de papel pendentes. Não declarar lint global aprovado.

| Caminho | Versão |
|---|---|
| `frontend/src/features/orders/OrderPrinting.jsx` | 0.1.0 → 0.1.1 |
| `backend/integration/ordersIntegratedUi.test.js` | 0.1.2 → 0.1.3 |
| `CHANGELOG.md` | 1.0.67 → 1.0.68 |
| `ROADMAP.md` | 1.0.67 → 1.0.68 |
| `FILE_REGISTRY.md` | 1.3.68 → 1.3.69 |

## 42.3 — Integração de impressão manual (29/12/2026)

**Inventário incremental:** 28 caminhos; 1 novo, 27 modificados, sem exclusão/renomeação. Manifests e lockfiles de dependências preservados.

| Caminho | Versão |
|---|---|
| `ARCHITECTURE.md` | 1.0.6 → 1.0.7 |
| `CHANGELOG.md` | 1.0.66 → 1.0.67 |
| `FILE_REGISTRY.md` | 1.3.67 → 1.3.68 |
| `ROADMAP.md` | 1.0.66 → 1.0.67 |
| `backend/README.md` | 1.19.59 → 1.19.60 |
| `backend/integration/agentIntegrated.test.js` | 0.1.2 → 0.1.3 |
| `backend/integration/agentIntegratedLab.js` | 0.1.1 → 0.1.2 |
| `backend/integration/lab27.js` | 0.19.12 → 0.19.13 |
| `backend/integration/ordersGateway.js` | 0.1.1 → 0.1.2 |
| `backend/integration/ordersGateway.test.js` | 0.1.1 → 0.1.2 |
| `backend/integration/ordersIntegratedUi.test.js` | 0.1.1 → 0.1.2 |
| `backend/src/orders/model.js` | 0.1.5 → 0.1.6 |
| `backend/src/orders/repository.js` | 0.1.3 → 0.1.4 |
| `backend/src/printing/agentDispatch.js` | 0.1.4 → 0.1.5 |
| `backend/src/printing/agentMonitor.js` | 0.1.1 → 0.1.2 |
| `backend/src/printing/manualService.js` | 0.1.0 → 0.1.1 |
| `backend/src/printing/queueModel.js` | 0.1.0 → 0.1.1 |
| `backend/src/printing/queueReceipt.js` | 0.1.2 → 0.1.3 |
| `backend/src/printing/queueRepository.js` | 0.1.1 → 0.1.2 |
| `backend/src/printing/queueService.js` | 0.1.0 → 0.1.1 |
| `backend/tests/agentDispatch.test.js` | 0.1.3 → 0.1.4 |
| `backend/tests/printQueue.test.js` | 0.1.5 → 0.1.6 |
| `frontend/src/features/orders/OrderPrinting.jsx` | novo — 0.1.0 |
| `frontend/src/features/orders/OrdersCenter.jsx` | 0.1.9 → 0.1.10 |
| `frontend/src/features/orders/orders.css` | 0.1.3 → 0.1.4 |
| `frontend/src/features/orders/ordersApi.js` | 0.1.2 → 0.1.3 |
| `frontend/tests/ordersIntegrated.test.mjs` | 0.1.0 → 0.1.1 |
| `print-agent/ui/app.js` | 0.1.2 → 0.1.3 |

**Históricos de metadados excedentes preservados:**

- `backend/integration/lab27.js`:  * @history 2026-12-27 | 0.19.6 | Matheus Rodrigues | FEAT | Clean synthetic orders only / Limpar somente pedidos sintéticos
- `frontend/src/features/orders/OrdersCenter.jsx`:  * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | FIX | Independent metrics and advanced filters / Indicadores e filtros avançados independentes
- `ARCHITECTURE.md`: @history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.60 | Matheus Rodrigues | FEAT | Controlled independent native proof / Prova nativa independente controlada
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.61 | Matheus Rodrigues | FEAT | Controlled independent native proof / Prova nativa independente controlada
- `ROADMAP.md`: @history 2026-12-28 | 1.0.60 | Matheus Rodrigues | FEAT | Controlled independent native proof / Prova nativa independente controlada
- `backend/README.md`: @history 2026-12-28 | 1.19.53 | Matheus Rodrigues | FEAT | Controlled independent native proof / Prova nativa independente controlada


**Base e autorização:** HEAD local informado `a529a214dc5dcce29a1fe4c3374653acde68a233`, main, árvore limpa; 42.2 commitada (16 caminhos, 278 inserções/42 remoções), 319/319 execuções locais aprovadas (231 impressão, 86 segurança, 2 HTTP/MongoDB), check aprovado. 42.1 compacta aprovada. Matheus autorizou expressamente integração 42.3 sem produção e somente simulação. Réplica reconstruída da 42.2: 458/458 SHA-256 exatos contra manifesto; HEAD real verificado apenas no aplicador local. FoodManager 0.21.0, próxima release 0.22.0, Print Agent instalado 0.2.0. 41/71 etapas encerradas (57,7% nominal), 42.1–42.2 encerradas; 42.3 candidata, não aplicada ou homologada.

**Interface:** botão Reimpressão imediatamente antes de Voltar aos pedidos, somente em pedidos persistentes de escopo sintético com direito efetivo de consulta e reimpressão/recuperação. Diálogo próprio compacto, mantém cards/lista/compacto, eventos e revisões explícitos, uma ou duas vias, justificativa, consulta de estados reais e histórico expansível. Via cliente depende do direito financeiro; vetos, modalidade, sessão/dispositivo e caixa corrente continuam validados pelo backend. A solicitação usa UUID e revisão do pedido, sem POST automático/reenvio cego após falha; consulta identifica recibo já gravado; tentativa não localizada bloqueia novo envio na mesma janela. Após perda de resposta, encerrar/reabrir somente depois de conferir estado e histórico. A seleção não muda silenciosamente para novo evento durante atualização. Impressão aceita pelo transporte não prova papel. Ação de recuperação após falha/incerto bloqueada, reservada à 42.4. Sem modificação das ações de pagamento/cancelamento existentes; defeito de cancelamento previamente relatado continua pendente e deve ser investigado separadamente (priorizar se financeiro). Configurações/margens/economia de papel adiadas conforme aceite.

**Persistência:** `orders_v1.manualPrintRequests` permanece histórico imutável; novas operações escrevem também `manualPrintOutbox` atomicamente no CAS técnico já existente, sem alterar revisão comercial, ledger, valores, itens ou status. Índice parcial `manual_print_outbox_pending` apenas no banco sintético. Não varrer intenções 42.2 antigas sem outbox; elas permanecem bloqueadas até tratamento explícito. Conciliação opt-in simulação: conferir intenção idêntica à gravada no histórico e referência automática exata, hash do payload original e escopo; criar tarefa `event:manual` por UUID de solicitação/via em `print_jobs_v1`; `payload.event` continua o evento histórico original/change/cancel, `payload.manual` identifica motivo, tipo e operação; não alterar snapshot original. Remover outbox somente depois de todas as vias duráveis; duplicidade de chave somente reconhecida com hash/identidade/metadados coincidentes. Perda de insert/ack, concorrência e reinício não produzem novas identidades. Histórico manual projeta estado real da tarefa; 100 solicitações por pedido, até 200 automáticas + 200 manuais na consulta; excesso bloqueia, paginação/retenção posterior. Repetição com nova operação só após última via equivalente aceita; bloquear pendente, reserva, envio, falha, cancelamento ou incerto. Idempotência original do UUID mantém recibo estável. Nenhuma nova coleção ou dependência.

**Transporte e templates:** opção `manualSimulation` falsa por padrão; habilitada exclusivamente no laboratório integrado simulado, worker e controller; fila padrão/física exclui `manual` na reserva, início e liquidação, controlador também impede manual se não explicitamente simulado e proíbe habilitação manual+física. Proteções de identidade, lease, tickets, bytes, prova física e limite de seis preservadas. Monitor redigido aceita evento manual, sem payload/hash/token; rótulo Via manual. O desktop instalado 0.2.0 não foi recompilado e seu monitor antigo pode recusar o novo evento; usar `npm run lab:qa:printing:agent-ui` (código atualizado) em segundo terminal, sem `--physical`, junto a `npm run lab:qa:printing:agent-integrated` em primeiro. Recompilar desktop no fechamento 42.5, não agora. Primeira via manual de cliente em alteração/cancelamento mantém o evento e delta/aviso; reimpressão de original usa template reprint, de alteração/cancelamento conserva o tipo e instruções do evento, com marcador explícito REIMPRESSÃO e aviso de conferência no motivo. Não imprimir comanda integral de alteração/cancelamento; não expor valores na produção/códigos na via cliente. Não alterar os templates ESC/POS existentes; nova projeção somente para evento manual. Não produzir papel nesta rodada, inclusive QA com dublê de transporte físico.

**QA de engenharia:** Linux Node 22.16.0, fora da faixa oficial ^24/^26. `npm run test:printing:agent` 239/239 finais (231 anteriores + 8 novos; falhas iniciais em 26 cenários do dublê antigo devido a filtro `$ne` não implementado; dublê corrigido sem retirar guardas; reruns aprovados). `npm run test:orders:integrated` 53/53, contém regressão de pedidos também presente na outra suíte; não somar como casos únicos. `npm test` desktop 15/15 com área de empacotamento e HTTP/dublê; sem NSIS/Windows real. Prova HTTP autenticada manual com dublê aprovada, filtro de modo padrão, monitor, persistência simulada e renderização. `npm run check` aprovado; TypeScript transpileModule verificou sintaxe JSX de dois componentes, não é build React. `npm run test:printing:agent:mongodb` e `npm run test:orders:mongodb` bloqueados na carga por ausência de mongodb; `npm run test:orders:integrated:ui` bloqueado na carga por ausência de playwright; lint/build frontend bloqueados por falta de eslint/vite. Cenários reais preparados no teste integrado (simulação de 10 vias, físico com dublê sem tarefas manuais, navegador solicita e acompanha via), não executados aqui. Executar localmente antes do commit; nenhuma prova em papel, produção, remoto ou cliente.

**Continuidade:** 42.4 recuperação e conferência humana explícita sem reenvio incerto automático; 42.5 homologação e novo instalador; 43–47 Delivery, 48–50 fechamento (contrato financeiro mínimo 51 antes/junto de 50), 51–57 financeiro/compras, 58–63 gestão/admin, 64–68 integração/segurança/homologação, 69–71 implantação. Demonstração 04/01/2027 risco alto. Pendências fiscal, identidade comercial, assinatura digital, ASAR, tablet físico HTTPS, MAT/TEC, QA automatizado local final 41.5.8 ainda sem logs e fontes centrais a consolidar preservando DanceManager. Sem autorização de produção.

## 42.2 — Backend de impressão manual (29/12/2026)

**Inventário incremental:** 16 caminhos; 1 novo, demais modificados, sem exclusão/renomeação. `backend/package.json` apenas script de sintaxe (JSON sem comentários); lockfile preservado.

- `ARCHITECTURE.md`
- `CHANGELOG.md`
- `FILE_REGISTRY.md`
- `ROADMAP.md`
- `backend/README.md`
- `backend/integration/lab27.js`
- `backend/integration/orders.test.js`
- `backend/package.json`
- `backend/src/auth/permissions.js`
- `backend/src/catalogs/jobRights.js`
- `backend/src/core/audit/sanitizer.js`
- `backend/src/orders/repository.js`
- `backend/src/orders/routes.js`
- `backend/src/printing/manualService.js`
- `backend/src/printing/queueRepository.js`
- `backend/tests/printQueue.test.js`

**Históricos de metadados excedentes preservados:**

- `backend/integration/orders.test.js`:  * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Orders across sessions and restart / Pedidos entre sessões e reinício
- `backend/integration/lab27.js`:  * @history 2026-12-24 | 0.19.5 | Matheus Rodrigues | TEST | HTTP-only lab without frontend build / Laboratório somente HTTP sem build do frontend
- `backend/src/auth/permissions.js`:  * @history 2026-12-22 | 0.20.0 | Matheus Rodrigues | FEAT | Independent extra rights / Direitos independentes de acréscimos
- `backend/src/auth/permissions.js`:  * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
- `backend/src/catalogs/jobRights.js`:  * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FEAT | Permission selection and validation / Seleção e validação de permissões
- `backend/src/catalogs/jobRights.js`:  * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account permission binding / Vinculação de permissões da conta
- `backend/src/core/audit/sanitizer.js`:  * @history 2026-12-22 | 0.20.1 | Matheus Rodrigues | DOCS | Header history reconciliation / Conciliação do histórico do cabeçalho
- `backend/src/core/audit/sanitizer.js`:  * @history 2026-12-22 | 0.20.0 | Matheus Rodrigues | FEAT | Extra audit allowlist / Lista permitida da auditoria de acréscimos
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.59 | Matheus Rodrigues | FEAT | Simulated independent dispatch / Despacho independente simulado
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.60 | Matheus Rodrigues | FEAT | Simulated independent dispatch / Despacho independente simulado
- `ROADMAP.md`: @history 2026-12-28 | 1.0.59 | Matheus Rodrigues | FEAT | Simulated independent dispatch / Despacho independente simulado
- `backend/README.md`: @history 2026-12-28 | 1.19.52 | Matheus Rodrigues | FEAT | Simulated independent dispatch / Despacho independente simulado


**Base:** Matheus confirmou `c86c1db0aafdf5cfef060af26c9cc71da4e97dee`, main, status limpo, 17 arquivos (300 inserções/55 remoções), homologação física 41.5.8 14/14 por relato. Logs automatizados locais finais não recebidos; 41 encerrada no escopo funcional de laboratório e commit. Print Agent 0.2.0, FoodManager 0.21.0, release 0.22.0 futura. 41/71 etapas (57,7% nominal). 42.1 prévia compacta aprovada (botão Reimpressão antes de Voltar aos pedidos; detalhes em janela separada). 42.2 autorizada expressamente, sem produção ou remoto.

**Contrato candidato:** GET e POST `/api/v1/orders/:orderId/printing`, sessão/dispositivo e guarda HTTP existentes, escopo alpha/unidade sintética/banco foodmanager_test_alpha; somente expediente atual aberto, inclusive pedidos cancelados/concluídos do expediente. Histórico de expedientes anteriores exige direito 49 e integração própria, não liberado. GET retorna estados automáticos, intenções automáticas ainda no outbox e solicitações manuais sem payload, tokens, hash ou chaves de fila; `canRecover:false`. POST exato: `operationId` UUID, `expectedRevision` do pedido, `event` original/change/cancel, `eventRevision` persistida, `vias` kitchen/customer únicas (1–2), `reason` texto não vazio até 250 caracteres. Direito 70 `order.reprint`, direito 71 `order.printRecover` independente (recuperação ainda bloqueada nesta etapa), padrões owner/manager/supervisor/reception; direitos explicitamente delegáveis por função, sem concessão automática, vetos preservados. Exigir consulta atual e modalidade; via cliente requer `order.financial` adicional, inclusive projeção de histórico. Razão livre não exposta na trilha técnica sanitizada; visibilidade de razão na janela restrita ao perfil financeiro. Revalidar sessão, direitos, escopo e caixa antes de persistir e responder.

**Persistência e integridade:** intenção manual `manualPrintRequests` embutida no documento `orders_v1`, revisão técnica independente `manualPrintRevision`, lote único atômico com auditoria `order.printRequested`, CAS do pedido e da revisão técnica, majority/journal. Auditoria de intenção crítica antes da alteração; sucesso pendente no mesmo write e publicação via mecanismo atual. UUID/idempotência por pedido e ator, hash canônico dos campos; mesmo UUID e conteúdo retorna recibo, divergência 409, concorrência e perda de resposta não geram nova solicitação. Sem alterar revisão comercial, itens, valores, ledger, pagamentos, estoque ou estados do pedido. Máximo 100 solicitações por pedido, leitura de até 200 tarefas automáticas (excedente bloqueia; paginação/retenção futura), limite existente de 4 MiB na candidata de gravação. Novo índice não único `print_order_history` em `print_jobs_v1`, criado apenas no banco sintético; sem nova coleção, dependência ou migração manual. Origem imutável por identidade e SHA-256 do snapshot guardado na fila; nunca usar cardápio atual ou conteúdo de impressão vindo do cliente. Reimpressão de via já aceita, ou primeira via manual de cliente em alteração/cancelamento usando snapshot completo da produção. Outbox do evento não reconciliado, ausência de original, duplicidade, falha, cancelamento de tarefa, resultado incerto ou estado não aceito bloqueiam a reimpressão da mesma via; primeira via manual de cliente é independente da via produção, sem assumir que esta saiu em papel. Solicitação registra evento/revisão escolhidos, não confundir histórico com estado atual. A integração 42.3 deve sinalizar revisão anterior/identificar reimpressão, validar novamente a referência e materializar as intenções de forma idempotente, com ciclo de vida e proteção contra duplicidade entre solicitações/tarefas; não despachar históricos em massa.

**Fronteira 42.2:** estado `pendingIntegration` ainda NÃO entra em `print_jobs_v1` nem em `printOutbox`; agente existente não consome a intenção. Mantém política automática original/alteração/cancelamento, renderizador e transporte sem alteração, não imprime papel. Sem integração UI/gateway, sem modificação desktop ou novo build NSIS. Recuperação após falha/incerto permanece 42.4, com conferência humana e nenhum reenvio cego. Acesso HTTP real e persistência MongoDB ainda a validar localmente. O cancelamento relatado como bug deve ser investigado separadamente; se houver impacto financeiro, priorizar correção antes de avançar. Economia de papel e configuração de margens/layout aprovadas como ideia futura, revisão proposta na 66; manter padrões físicos atuais.

**QA engenharia:** Linux Node 22.16.0 (fora da faixa ^24/^26 do produto): `npm run test:printing:agent` 231/231, 223 regressões + 8 novos casos; `node --test tests/authorization.test.js tests/catalogs.test.js tests/audit.test.js tests/accountCreation.test.js tests/managedAccount.test.js` 86/86. Contrato Mongo simulado, não banco real. Sintaxe `npm run check` aprovada. `npm run test:orders:mongodb` bloqueado na carga por ausência de mongodb; dois casos HTTP/MongoDB existentes, primeiro ampliado para direitos, persistência após restart, idempotência, estado incerto e integridade financeira. Executar em Windows Node 24/26, banco sintético, sem papel. Não declarar QA local, homologação ou commit da 42.2 antes de evidência. Próximo: aplicar após gate 457 caminhos, validar e commit; 42.3 UI compacta e integração idempotente, 42.4 recuperação, 42.5 homologação. 43–47 Delivery, 48–50 fechamento (contrato mínimo 51 antes/junto de 50), 51–57 financeiro/compras, 58–63 gestão/admin, 64–68 integração/segurança/homologação, 69–71 implantação. Demonstração 04/01/2027 risco alto. Sem produção, fiscal/identidade comercial/TLS/assinatura/ASAR pendentes.

## 41.5.8 — Consolidação física do aplicativo Windows QA (29/12/2026)
**Inventário incremental 41.5.8:** 17 caminhos; 1 novo(s), demais modificados, sem exclusão/renomeação.

- `ARCHITECTURE.md`
- `CHANGELOG.md`
- `FILE_REGISTRY.md`
- `ROADMAP.md`
- `backend/README.md`
- `backend/integration/agentUiBrowser.test.js`
- `print-agent/desktop/README.md`
- `print-agent/desktop/desktop.test.mjs`
- `print-agent/desktop/lifecycle.mjs`
- `print-agent/desktop/main.mjs`
- `print-agent/desktop/package-lock.json`
- `print-agent/desktop/package.json`
- `print-agent/desktop/physicalMode.mjs`
- `print-agent/desktop/stage.mjs`
- `print-agent/localServer.mjs`
- `print-agent/ui/app.js`
- `print-agent/ui/index.html`

**Histórico de metadados excedente preservado por caminho:**

- `CHANGELOG.md`: @history 2026-12-28 | 1.0.58 | Matheus Rodrigues | FEAT | Agent read-only foundation and history recovery / Base de leitura do agente e recuperação histórica
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.59 | Matheus Rodrigues | FEAT | Agent read-only foundation and history recovery / Base de leitura do agente e recuperação histórica
- `ROADMAP.md`: @history 2026-12-28 | 1.0.58 | Matheus Rodrigues | FEAT | Agent read-only foundation and history recovery / Base de leitura do agente e recuperação histórica
- `backend/README.md`: @history 2026-12-28 | 1.19.51 | Matheus Rodrigues | FEAT | Agent read-only foundation and history recovery / Base de leitura do agente e recuperação histórica



Base confirmada por Matheus: `0924c2616f893ebf8c8b2cb0add33bed3e9566a9`, main, árvore limpa; 41.5.7.2 homologada 14/14 em simulação, QA desktop 9/9, compilação NSIS x64, instalação e desinstalação aprovadas. Commit 17 arquivos (12 novos/5 modificados), 3949 inserções/13 remoções; lockfile local preservado, npm audit 0 reportado após overrides de tar 8.2.3, minimatch 11.0.28, semver 7.8.6, node-gyp 13.2.0. Electron 45.8.2 e Builder 26.18.0 mantidos. 41.5.7.1: prova em papel 6/6 aceita pelo spooler e sucesso relatado; físico com janela fechada adiado. Autorização expressa de 29/12 para 41.5.8, somente QA sintético; sem produção/remoto.

**Entrega candidata:** desktop QA 0.2.0 (FoodManager 0.21.0, próxima 0.22.0 não lançada). Nova seleção física em Configurações, antes de qualquer tentativa de vínculo, chave temporária com formato estrito, frase IMPRIMIR QA e confirmação modal nativa com cancelamento padrão, janela visível e focada. Seleção serializada, sem troca após vínculo (inclusive tentativa falha), sem ativação por argumento/autostart, sem persistir chave, código, token ou endereço. Inicialização sempre simulada e não vinculada; física começa sem vínculo, depois pausada, exige servidor sintético loopback autenticado e HMAC, retoma somente por ação explícita. Rota POST física opcional na ponte local, schema exato, capability e origem; laboratório anterior sem a rota operacional. Campo de chave apagado após submissão, não aparece em snapshot ou logs; chave em memória durante a sessão (não alegar zeroização de strings JavaScript). Preferência de intervalo preservada; bandeja identifica transporte. Fechar janela mantém processamento; encerrar bloqueia novas operações e aguarda núcleo. Sem novo transporte ou mudança em contrato backend, spooler, templates, outbox, finanças ou banco. Teto de seis tentativas independente no cliente e servidor, sem reenvio incerto, sem reconexão automática após perda de sessão. Aceite do spooler não prova papel.

**Empacotamento e segurança:** 20 arquivos no estágio (17 fonte/3 gerados), lista explícita; sem servidor de pedidos, MongoDB, credenciais, QZ ou dependências npm de build. Lockfile original do commit exportado e recuperado; somente campos de versão do pacote raiz alterados, versões/integridades resolvidas preservadas. Auditoria atual e build/assinatura precisam de evidência Windows; zero ocorrências anteriores não prova ausência de vulnerabilidades futuras. ASAR continua desabilitado no QA para preservar caminho físico do helper .ps1, risco de integridade de arquivos locais registrado; revisar antes da distribuição comercial e não desabilitar proteções do Windows. Identidade comercial persistente/TLS remoto, assinatura digital, proteção de arquivos instalados, autorização/expiração e recuperação definitivas seguem gates 63/65/66/69–71. Sem DPAPI nesta entrega porque não há credenciais persistentes.

**Revisão QZ:** execução direta QZ restrita a `backend/integration/printingStationLab.js` (`lab:qa:printing:station`, manual e explicitamente ativado), com biblioteca fornecida externamente e PKI de laboratório. `stationService.js` contém identidade compartilhada usada pelo servidor do agente e assinador histórico; `printingStationPki.js` ainda fornece leitura oculta usada pelo laboratório físico anterior. Testes históricos e evidências PRN preservados. QZ não é dependência do desktop nem do fluxo automático independente; não apagar legado/identidade/PKI sem autorização específica e revisão de dependências. Não alegar antirreplay do QZ: solução oficial é agente nativo independente.

**QA de engenharia:** Linux Node 22.16.0 abaixo da faixa ^24/^26 de build, npm 10.9.2. Desktop 15/15 (9 regressões e 6 novos); impressão 223/223; sintaxe backend/desktop aprovada; estágio real e HTTP autenticado com transporte nativo por dublê, sem papel. Testes de autorização, corrida de encerramento, tentativa de vínculo, ponte, segredo não persistido, modo oculto, limite, prova incorreta, indisponibilidade e resultado incerto. MongoDB/Playwright Node ausentes (ERR_MODULE_NOT_FOUND); tentativa adicional de Chromium via Python bloqueada por política local; novo teste Chromium preparado, não aprovado aqui. Build NSIS, confirmação nativa real e papel no aplicativo instalado pendentes. Nenhuma execução física ou banco real nesta entrega. Consulte `print-agent/desktop/README.md` para build/teste. Aplicação, homologação e commit pendentes; 40/71 etapas principais, 8/9 marcos anteriores do agente, demonstração 04/01/2027 risco alto. Etapa 42 permanece recuperação e reimpressão autorizada; 43–47 Delivery, 48–50 fechamento (contrato mínimo 51 antes/junto de 50); demais etapas preservadas.

## 41.5.7.2 — Aplicativo Windows QA e empacotamento NSIS (28/12/2026)

Base confirmada por Matheus: `a705646f3571cb35c27f191adba6500f1616e2a6`, main, árvore limpa. 41.5.7.1: 21 arquivos, 265 inserções/103 remoções; QA local 223/223, MongoDB 2/2, Chromium 2/2 (duas execuções, sem somar casos repetidos). Prova física integrada relatada com sucesso, interface mostrou 6/6 aceites pelo spooler, zero pendências/incertas/falhas e bloqueio por limite. Teste físico com janela fechada adiado expressamente, sem aprovação presumida. QZ descontinuado como solução oficial, legado preservado. Autorização expressa para 41.5.7.2 Electron + Electron Builder + NSIS, sem impressão física nem produção. FoodManager 0.21.0; próxima release 0.22.0 não lançada; agente desktop QA 0.1.0 (versão independente do ERP). Etapas principais 40/71, 56,3% nominal.

**Entrega candidata:** projeto em `print-agent/desktop/`; janela Electron própria com interface aprovada, núcleo e ponte existentes, bandeja, instância única por perfil, fechar oculta, sair aguarda núcleo, autostart pós-login opt-in e desinstalador NSIS por usuário. Electron 45.8.2 e Builder 26.18.0 fixados como dependências de desenvolvimento; sem dependência Node no runtime distribuído. Estágio explícito 19 arquivos (16 fonte/3 gerados), sem servidor, MongoDB, segredos, dados comerciais ou testes. `asar:false` para diagnóstico PowerShell em caminho real; instalador QA sem assinatura comercial prevista. Restrições do renderer: sandbox, isolamento de contexto, Node desabilitado, navegação/requests externas, downloads, permissões e webview bloqueados. Sem IPC genérico. Preferência de intervalo validada e persistida atomicamente; autostart no Windows. Nenhum código de vínculo, token, chave física ou endereço temporário persistido; DPAPI reservado à identidade comercial quando existente. Inicia não vinculado, pausado após vínculo; somente simulação no desktop. Laboratório físico 41.5.7.1 continua intacto; integrar autorização física ao app instalado na 41.5.8, com prova em papel e janela fechada, sem retirar limites. Não alterar templates, finanças, banco, remoto, DanceManager ou produção.

**QA de engenharia:** Linux Node 22.16.0 (abaixo da faixa ^24/^26), desktop 9/9, backend regressão 223/223, ambas verificações sintáticas aprovadas. Estágio real 19 arquivos e cópias conferidas; ciclo de vida/registro de login por dublês, runtime do estágio com HTTP real e fila de teste em memória (sem spooler). Não executou Electron/NSIS/Windows; DNS `EAI_AGAIN` no npm, `electron-builder: not found` no build (127). Lockfile não gerado; gerar e auditar no Windows antes de `npm ci`; não inventar hashes de dependências ou binário. MongoDB e Chromium da 41.5.7.1 já aprovados localmente; núcleo não modificado, não repetidos nesta rodada de engenharia. QA desktop Windows real, instalação, desinstalação, autostart, build e segurança das dependências pendentes. Não confundir projeto de compilação com instalador gerado. Sem impressão física.

**Comandos e aceite:** consultar `print-agent/desktop/README.md` (QA, lockfile, auditoria, build, hash, assinatura, instalação e teste simulado). Compilar em Windows x64 com Node 24/26; `npm run check`, `npm test`, `npm install --package-lock-only --ignore-scripts`, `npm audit --audit-level=high`, `npm ci`, `npm run dist:win` somente após cada passo aprovado. Saída esperada `print-agent/desktop/dist/FoodManager_Print_Agent_Setup.exe`, não existente no ambiente de engenharia. Preservar lockfile local no commit, não incluir node_modules/dist/.stage. Encerrar agente antes de desinstalar; não desabilitar SmartScreen ou proteções. Confirmar janela, atalhos, bandeja, segundo pedido com janela fechada em simulação, persistência de intervalo, instância única, login, desinstalação e independência QZ. Pendências 41.5.8: físico no app instalado, TLS e identidade persistente comercial conforme gates, auditoria de legado QZ, assinatura/distribuição e homologação. Etapa 42 recuperação/reimpressão permanece. Demonstração 04/01/2027, risco alto; produção não autorizada.

**Inventário desta entrega:** 5 documentos modificados, 11 arquivos novos, nenhum excluído ou renomeado. Lockfile a gerar localmente, fora do ZIP.

- `ARCHITECTURE.md`
- `CHANGELOG.md`
- `FILE_REGISTRY.md`
- `ROADMAP.md`
- `backend/README.md`
- `print-agent/desktop/.gitignore`
- `print-agent/desktop/README.md`
- `print-agent/desktop/build/icon.ico`
- `print-agent/desktop/build/installer.nsh`
- `print-agent/desktop/builder.json`
- `print-agent/desktop/desktop.test.mjs`
- `print-agent/desktop/lifecycle.mjs`
- `print-agent/desktop/main.mjs`
- `print-agent/desktop/package.json`
- `print-agent/desktop/preferences.mjs`
- `print-agent/desktop/stage.mjs`

## 41.5.7.1 — Integração física controlada da interface (28/12/2026)

Inventário incremental: 21 arquivos modificados, nenhum novo, excluído ou renomeado.

- `ARCHITECTURE.md`
- `CHANGELOG.md`
- `FILE_REGISTRY.md`
- `ROADMAP.md`
- `backend/README.md`
- `backend/integration/agentIntegrated.test.js`
- `backend/integration/agentIntegratedLab.js`
- `backend/integration/agentUiBrowser.test.js`
- `backend/integration/ordersIntegratedLab.js`
- `backend/integration/printingStationPki.js`
- `backend/package.json`
- `backend/src/printing/agentDispatch.js`
- `backend/src/printing/agentMonitor.js`
- `backend/src/printing/agentStatusClient.js`
- `backend/src/printing/agentStatusServer.js`
- `backend/tests/agentDispatch.test.js`
- `backend/tests/agentUiFixture.js`
- `print-agent/lab.mjs`
- `print-agent/runtime.mjs`
- `print-agent/ui/app.js`
- `print-agent/ui/index.html`

Base local confirmada por Matheus: `debb96d1ed7fa8a1a3a05ddb1f334312860cad5a`, main, árvore limpa; 41.5.6 commit local (21 arquivos, 434 inserções/35 remoções), QA local 213/213, MongoDB 1/1, Chromium 1/1 e manual 10/10. Base reconstruída por arquivos anteriores: 444/444 hashes brutos coincidentes; HEAD real somente verificado pelo aplicador local. Versão 0.21.0; 0.22.0 prevista. Autorização expressa para 41.5.7, primeiro integração física da interface; instalador fica para entrega posterior (41.5.7.2 proposta). QZ descontinuado oficialmente; históricos e código legado preservados. Sem acesso remoto, produção, alterações financeiras, templates ou DanceManager.

**Contrato:** modo `synthetic-dispatch-integrated-physical` isolado, opt-in em dois processos loopback, unidade sintética nova, chave aleatória de 32 bytes fora do canal, entrada oculta no terminal do agente, confirmação `IMPRIMIR QA`; código temporário de vínculo separado, UI começa pausada, retomar explícito. HMAC-SHA256 autentica status, monitor projetado, tarefa pronta (evento/via/ticket/bytes/hash/deadline) e liquidação; escopo/estação ligados à prova. Nenhum segredo de prova ou bytes no HTTP local da UI; sem alteração da ponte existente. Transporte real somente Windows, Elgin i9 FULL 2(USB) USB001, perfil e PowerShell nativo existentes, probe sem bytes, sem fallback QZ. Máximo seis tentativas no agente e seis liberações no controlador, gate persistente, sem rotação física de vínculo, sem reenvio automático de resultado incerto; pausa antes da reserva, espera por ciclo iniciado, sem cancelamento do spooler. Fila vazia sem sondagem automática nativa; diagnóstico manual somente consulta. Original duas vias, alteração/cancelamento produção, pagamento nenhuma; renderizador inalterado. Aceite spooler não prova papel; driver pode não detectar falta de papel; não forçar envio sem papel nem repetir após dúvida. Simulação permanece padrão e separada. Histórico e indicadores distinguem aceite do spooler de simulação, orçamento e bloqueio visíveis. Encerrar agente e servidor após conferência; não reiniciar para contornar limite.

**QA de engenharia:** Linux Node 22.16.0, 223/223 (213 regressões + 10 novos), npm run check código 0. HTTP local real, fila em memória, transporte nativo dublê (sem spooler físico), gate Windows/confirmação/chave, pausa, indisponibilidade/recuperação, assinatura de evento/bytes/monitor, replay, incerteza, limite seis e servidor independente. Testes integrados MongoDB e Chromium estendidos para modo físico com transporte injetado (esperado 2/2 em cada); execução bloqueada por ERR_MODULE_NOT_FOUND mongodb/playwright, nenhum cenário real executado aqui. QA Windows e impressão em papel pendentes. Node abaixo da faixa declarada. Não declarar prontidão comercial: identidade persistente, TLS, distribuição, assinatura do instalador, recuperação/reimpressão 42, homologação final e gates de produção pendentes.

**Execução local:** `npm run test:printing:agent`, `npm run check`, `npm run test:printing:agent:mongodb`, `npm run test:printing:agent:ui`. Terminal 1 `npm run lab:qa:printing:agent-integrated-physical`; terminal 2 `npm run lab:qa:printing:agent-ui-physical` (chave de prova em entrada oculta, depois IMPRIMIR QA); abrir URL completa local do segundo sem compartilhar; Configurações vincular com endereço/código do primeiro, diagnóstico, retomar. Somente laboratório e papel suficiente, fila vazia, sem outros trabalhos ou agentes ativos. Confirmar um pedido PC, outro tablet, alterar um e cancelar um, pagar outro: seis vias totais (4 produção, 2 cliente). Conferir papel, estados e IDs nativos; ao atingir seis o agente bloqueia novas reservas; se falha/incerteza, parar e conferir fila/papel, nunca repetir cegamente. Falta de papel apenas diagnóstico antes de enviar; não retirar papel durante trabalho. Sem novo vínculo físico na mesma execução. Encerrar agente primeiro, depois servidor; guardar contagens sem credenciais. 41.5.7.2 instalador, janela/bandeja e configuração persistente ainda não implementados.



Inventário incremental: 21 caminhos (10 novos, 11 modificados), nenhuma exclusão/renomeação.

- `ARCHITECTURE.md` — modificado
- `CHANGELOG.md` — modificado
- `FILE_REGISTRY.md` — modificado
- `ROADMAP.md` — modificado
- `backend/README.md` — modificado
- `backend/integration/agentIntegrated.test.js` — modificado
- `backend/integration/agentUiBrowser.test.js` — novo
- `backend/integration/lab27.js` — modificado
- `backend/package.json` — modificado
- `backend/src/printing/agentDispatch.js` — modificado
- `backend/src/printing/agentMonitor.js` — novo
- `backend/src/printing/agentStatusClient.js` — modificado
- `backend/src/printing/agentStatusServer.js` — modificado
- `backend/tests/agentUi.test.js` — novo
- `backend/tests/agentUiFixture.js` — novo
- `print-agent/lab.mjs` — novo
- `print-agent/localServer.mjs` — novo
- `print-agent/runtime.mjs` — novo
- `print-agent/ui/app.css` — novo
- `print-agent/ui/app.js` — novo
- `print-agent/ui/index.html` — novo

Histórico excedente preservado (cabeçalho limitado a sete entradas):

- `CHANGELOG.md`: @history 2026-12-28 | 1.0.55 | Matheus Rodrigues | FEAT | Integrated print simulation / Simulação de impressão integrada
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.54 | Matheus Rodrigues | FEAT | Native transport candidate / Candidata transporte nativo
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.53 | Matheus Rodrigues | FEAT | Dispatch-blocked reconciliation / Conciliação com envio bloqueado
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.56 | Matheus Rodrigues | FEAT | Integrated print simulation / Simulação de impressão integrada
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.55 | Matheus Rodrigues | FEAT | Native transport candidate / Candidata transporte nativo
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.54 | Matheus Rodrigues | FEAT | Dispatch-blocked reconciliation / Conciliação com envio bloqueado
- `ROADMAP.md`: @history 2026-12-28 | 1.0.55 | Matheus Rodrigues | FEAT | Integrated print simulation / Simulação de impressão integrada
- `ROADMAP.md`: @history 2026-12-28 | 1.0.54 | Matheus Rodrigues | FEAT | Native transport candidate / Candidata transporte nativo
- `ROADMAP.md`: @history 2026-12-28 | 1.0.53 | Matheus Rodrigues | FEAT | Dispatch-blocked reconciliation / Conciliação com envio bloqueado
- `backend/README.md`: @history 2026-12-28 | 1.19.48 | Matheus Rodrigues | FEAT | Integrated print simulation / Simulação de impressão integrada
- `backend/README.md`: @history 2026-12-28 | 1.19.47 | Matheus Rodrigues | FEAT | Native transport candidate / Candidata transporte nativo
- `backend/README.md`: @history 2026-12-28 | 1.19.46 | Matheus Rodrigues | FEAT | Dispatch-blocked reconciliation / Conciliação com envio bloqueado
- `backend/integration/lab27.js`: @history 2026-12-23 | 0.19.4 | Matheus Rodrigues | TEST | Opt-in isolated cash QA controls and HTTP recreation / Controles opcionais isolados de QA Caixa e recriação HTTP

`backend/package.json`: scripts de interface e verificação; sem alteração de versões de dependências/lockfile.



## 41.5.6 — Interface funcional do FoodManager Print Agent (28/12/2026)

Base `8ef6f31f379447d57cafae1bae4ce2a84b75a037`, main, 434 caminhos: 434/434 hashes SHA-256 brutos coincidentes com manifesto 41.5.5 na réplica; equivalência ao HEAD local somente no preflight. 41.5.5 commit local confirmado, árvore limpa, 13 arquivos, 366 inserções/38 remoções, QA Windows 205/205 (4,145037 s), MongoDB real sintético 1/1 (15,493009 s), manual 5/5 e seis vias aceitas em simulação; resumo final do laboratório manual não recebido. 41.5.4 físico 10/10 permanece válido no escopo da prova anterior. Software 0.21.0, release 0.22.0 prevista, produção não autorizada.

**Decisão expressa de Matheus:** descontinuar QZ Tray como solução oficial de impressão FoodManager, preservar históricos, PoCs, PKI de laboratório, templates ESC/POS e componentes reutilizáveis; nenhum arquivo QZ removido nem revogação/desinstalação realizada. FoodManager Print Agent independente é a solução oficial a desenvolver; auditoria/limpeza controlada posterior na 41.5.8 sob autorização. Esta decisão substitui o caminho QZ como arquitetura futura, sem eliminar os gates de segurança/antirreplay, sem alteração no DanceManager e sem autorizar produção.

Autorização 41.5.6 expressa, somente laboratório simulado. Nova pasta `print-agent/` independente, núcleo Node, ponte HTTP local com capability aleatória temporária em fragmento de URL e cabeçalho, interface HTML/CSS/JS local inspirada na prévia aprovada por captura (HTML original não disponível na base); sem dependência adicional. Janela em navegador nesta entrega, não instalador nem aplicativo Windows definitivo. Sem acesso direto ao banco, sem expor token de autorização interno, bytes, ticket, ID bruto, lease, dados de cliente, produtos ou valores à UI. Contrato `/v1/monitor` exclusivo do canal integrado sintético autenticado, dados de pedido numérico/via/evento/estado/horário e chave hash, 1000 registros máximo, contadores coerentes; projeção MongoDB delimitada na unidade sintética. Consulta serial pelo runtime, atualização da UI local, conexão explícita com código temporário mascarado, sem persistência de credenciais e sem acesso remoto; loopback e Host/Origin/capability restritos, CSP e sem CORS. Capabilities são locais e não devem ser compartilhadas. Configuração de intervalo 250–10000 ms em pausa; estação e impressora fixa exibidas, troca de estação exige novo vínculo com encerramento anterior. Início pausado, retomada explícita; pausa barra reserva antes de next e aguarda ciclo já iniciado, sem cancelamento de trabalho aceito; incerteza/lease pendente ou falha de protocolo bloqueia novos envios. Fechar navegador não encerra runtime. Desconexão sinaliza snapshot desatualizado, requer novo vínculo; sem reconexão automática cega. Diagnóstico do adaptador Windows por probe sem bytes; fora do Windows não suportado. Nenhuma chamada de envio físico pelo runtime, botão testar impressão desabilitado, aceites rotulados simulação. Histórico mostra estado persistido atual de tarefas terminais (não histórico completo de transições), fila filtrável, visão geral e diagnóstico; sem reimpressão, gestão definitiva ou configuração livre de impressora. 42 preservada. Não altera regras financeiras, templates, frontend web, dependências ou coleções.

QA engenharia Linux Node 22.16.0: 213/213 na execução final (205 regressões + 8 novos; 4,113563312 s após revisão de cabeçalhos), npm run check código 0. Novos testes: projeção sem dados privados, contrato/contagem, autenticação HTTP, pausa pré-reserva, ciclo pausado/retomado sem duplicidade, incerteza/lease, desconexão e segurança da ponte. Falha inicial do dublê de liquidação (assinatura incorreta), corrigida e reexecutada. Teste real MongoDB com extensão de projeção não executou cenário: ERR_MODULE_NOT_FOUND mongodb; teste Chromium Node não executou cenário: ERR_MODULE_NOT_FOUND playwright. Tentativa independente Python Playwright/Chromium bloqueada pela política local (ERR_BLOCKED_BY_ADMINISTRATOR). Não afirmar aceite visual, QA Windows, diagnóstico nativo ou integração MongoDB desta versão. Node abaixo da faixa declarada ^24/^26. Teste de UI Chromium e teste real MongoDB preparados para Windows. QA local: `npm run test:printing:agent`, `npm run check`, `npm run test:printing:agent:mongodb`, `npm run test:printing:agent:ui`. Terminal 1 `npm run lab:qa:printing:agent-integrated`; Terminal 2 `npm run lab:qa:printing:agent-ui`; abrir endereço local completo apresentado pelo segundo (não compartilhar fragmento). Configurações: preencher endereço do primeiro e código mascarado, vincular, começar pausado, retomar e confirmar pedido fictício; observar contadores, fila, filtros, pausa/retomada e diagnóstico sem papel; fechar/reabrir a janela sem encerrar terminal. Encerrar agente e depois servidor. 41.5.7 instalador/bandeja, 41.5.8 consolidação ainda propostas, TLS comercial, identidade persistente, manutenção/atualização, 42 recuperação/reimpressão e segurança final pendentes. Não repetir prova física nesta entrega.



## 41.5.5 — Integração automática simulada do agente independente (28/12/2026)

Base `7ab8693bbdd07aef1c131641334d1511b49e210d`, main, 432 caminhos: 432/432 SHA-256 brutos coincidentes com manifesto 41.5.4 na réplica. Commit local anterior confirmado, árvore limpa informada; sem comprovação de push. 41.5.4: QA Windows 197/197 (4,8103676 s), sintaxe sem erro, duas tarefas originais sintéticas persistidas accepted no MongoDB, jobs Windows 14/15 e aceite físico 10/10 explícito pelo responsável. Não repetir prova física nesta entrega; não equivale a pedido PDV iniciado pelo navegador nem a segurança comercial. Software 0.21.0; 0.22.0 prevista. 41.5.5 candidata: autorização expressa para implementação e QA simulado, sem autorização de produção, rede ou nova impressão física.

Novo modo `--printing-agent-integrated` exclusivo do laboratório integrado de pedidos, com API separada no loopback e unidade sintética alpha. Reutiliza o PDV e Caixa, fila, renderizador, reconciliador e controlador de tarefas existentes. Não insere tarefas de impressão diretamente neste modo: confirmação/alteração/cancelamento existentes persistem outbox; processador serial roda independentemente da presença do agente e materializa tarefas mesmo quando o agente está desconectado. Novo pedido duas vias; alteração/cancelamento somente produção; pagamento sem nova tarefa. O agente permanece em consulta serial por intervalo de 1 s, inclusive em fila vazia; transporte exclusivamente simulado, nunca invoca o spooler. A sessão de laboratório permanece até 15 min, limite de 1000 registros no contrato anterior, nenhuma persistência de credencial. Fechamento de janelas do navegador não encerra o servidor integrado neste modo. Ctrl+C encerra o laboratório e limpa apenas dados sintéticos existentes. Comando VINCULAR no terminal do servidor revoga o canal anterior e cria novo vínculo na mesma unidade, preservando fila; reconexão explícita, sem retry automático após erro de protocolo. Encerrar agente anterior antes de novo vínculo. Incerteza, envio ou reserva anterior não resolvida impedem novos despachos; recuperação de lease existente continua, não reenvia uncertain. Encerramento aguarda operações em curso; não garante cancelamento de transmissão já iniciada. Novo modo não aceita chave/modo físico; modos de leitura, simulação delimitada e prova física 41.5.4 preservados. Nenhum acesso direto ao MongoDB pelo agente, nova dependência, coleção, migração, frontend, alteração de pagamentos ou templates. QZ não reativado. Sem novos direitos comerciais; apenas laboratório.

QA engenharia Linux Node 22.16.0: 205/205 direcionados, 8 novos + 197 regressões, zero falhas na execução final (4,238030343 s); npm run check código 0. Novos testes: consulta ociosa e novas tarefas, indisponibilidade antes de reserva, interrupção do intervalo e concorrência, separação de modos, incerteza, novo vínculo sem replay, reconciliação independente e rotação com lease não resolvido. HTTP loopback real, dublês de persistência e transporte. O novo teste HTTP/MongoDB `integration/agentIntegrated.test.js` foi tentado; carregamento bloqueado por ERR_MODULE_NOT_FOUND: mongodb; 0 cenários executados, 1 falha de carregamento. Não afirmar QA MongoDB desta entrega nem repetir contagens sobrepostas. Node abaixo da faixa declarada ^24/^26. Playwright/Chromium, UI, Windows, MongoDB real e hardware não executados em engenharia. Teste integrado previsto valida dois pedidos por sessões PC/tablet HTTP independentes, conciliação sem agente, pagamento sem impressão, alteração/cancelamento, logout, rotação, seis tarefas únicas e isolamento de outra unidade. UI manual complementar a executar em Windows.

QA Windows em backend: `npm run test:printing:agent`, `npm run check`, `npm run test:printing:agent:mongodb`. Após aprovação: Terminal 1 `npm run lab:qa:printing:agent-integrated` abre PC e tablet simulados; Terminal 2 `npm run lab:qa:printing:agent-client -- <origem-local> --integrated-simulated`, substituir origem pelo endereço HTTP completo apresentado (não código), código temporário somente no prompt oculto. Nenhum papel deve sair. Confirmar novo pedido em cada janela, alterar/cancelar um pedido e receber pagamento conforme regras, conferir contagens e persistência; para testar desconexão encerre agente, confirme pedido adicional, use VINCULAR no terminal 1 e novo endereço/código no terminal 2. Não compartilhar credenciais. Não reiniciar cegamente em caso de incerteza. Ctrl+C no agente e depois no servidor; resumo MongoDB antes da limpeza. Build QA do laboratório ocorre no próprio comando. Produção, TLS comercial, autenticação persistente, interface funcional, instalador, recuperação/reimpressão autorizada e homologação final pendentes. 41.5.6–41.5.8 ainda planejamento proposto, sem aprovação automática. Manter decisões e históricos anteriores.

Inventário incremental — 13 arquivos (2 novos e 11 modificados), nenhum excluído/renomeado.

- `backend/src/printing/agentDispatch.js` — modificado
- `backend/src/printing/agentStatusServer.js` — modificado
- `backend/src/printing/agentStatusClient.js` — modificado
- `backend/integration/agentStatusCli.js` — modificado
- `backend/integration/ordersIntegratedLab.js` — modificado
- `backend/integration/agentIntegratedLab.js` — novo
- `backend/integration/agentIntegrated.test.js` — novo
- `backend/tests/agentDispatch.test.js` — modificado
- `backend/package.json` — modificado
- `CHANGELOG.md` — modificado
- `FILE_REGISTRY.md` — modificado
- `ROADMAP.md` — modificado
- `backend/README.md` — modificado



## 41.5.4 — Despacho físico independente controlado (28/12/2026)

Base `476d957794a962ea30c9683cc1d8012ce03c1fe8`, main, 432 arquivos: réplica de engenharia reconstruída com o ZIP da base 41.5.3 e seu incremento, CRC e SHA-256 de ambos aprovados, 432/432 hashes brutos coincidentes com o manifesto consolidado. Não equivale à inspeção do objeto Git Windows; o aplicador verifica HEAD, índice, árvore limpa e hashes antes de gravar. A 41.5.3 foi aplicada, QA Windows 185/185 (6,2259148 s), sintaxe sem erro, duas vias simuladas aceitas, commit local confirmado, sem comprovação de push. Software 0.21.0; próxima 0.22.0 planejada. A 41.5.4 é candidata; não há aplicação, impressão física, commit, aceite do cliente ou implantação confirmados desta entrega.

Modo padrão continua leitura e modo `--simulate-dispatch` preservado. Novo `--physical-dispatch` é exclusivo de terminal Windows interativo, loopback literal e unidade sintética alpha, com exatamente duas tarefas originais fictícias (produção/cliente) inseridas diretamente na fila. Não é teste de criação automática por pedido PDV. Servidor não chama spooler; agente independente sem acesso direto ao MongoDB. Vínculo temporário de uso único, sessão até 15 minutos. Chave HMAC-SHA256 aleatória de 32 bytes por sessão, distinta do código de vínculo e informada ao agente fora do HTTP em entrada oculta. Respostas de estado, preparação e liquidação autenticadas, vinculadas à unidade/estação e campos relevantes (modo, contagens, ID, via, ticket, validade, hash e bytes); comparação constante do MAC; chave não transmitida pela API nem registrada em arquivos. Validação de SHA-256, formato RAW, prazo, escopo e projeção durável preservada. Prova de modo físico exigida pelo cliente, nenhum fallback para simulação. Lista permitida de dois IDs sintéticos, ordem produção/cliente, evento original revisão 0, uma reserva/ticket por vez, limite de dois envios no agente e no adaptador delimitado; limite anterior de seis do laboratório integrado preservado. Tarefa fora da lista pode ficar reservada até expiração, sem liberar bytes; não repetir resultado incerto. Confirmação literal IMPRIMIR QA antes do envio e CONTINUAR QA após observar a primeira via e fila vazia. Duas tentativas máximas, não duas reimpressões. Spooler existente sem modificação: fila exata ELGIN i9 FULL 2(USB), porta USB001, local, não compartilhada, Normal, zero trabalhos antes de enviar; helper RAW fixo, trava local, sem shell, prazo e resposta limitados. ID de job nativo reportado no terminal, não persistido como comprovante físico. Accepted significa aceitação reportada pelo transporte, não papel impresso. Falha ou ambiguidade interrompe; não repetir nem reiniciar o laboratório para recuperar papel sem inspecionar a fila. Encerrar servidor com Ctrl+C, resumo MongoDB antes da limpeza sintética. Não compartilhar código, chave, prova ou outros segredos em logs enviados.

Limites de segurança: HMAC protege o conteúdo no escopo de sessão e impede substituição por hash não autenticado; não protege contra processo local comprometido com acesso aos segredos ou execução arbitrária do helper; HTTP loopback não é TLS nem autenticação comercial de rede. Revogação impede novas liberações, não recolhe bytes já liberados e pode ocorrer durante a janela de envio. Antirreplay do protocolo testado, não garantia de papel exatamente uma vez ou deduplicação persistente do spooler após falha de processo. Não habilitar em produção ou rede. Segurança comercial, identidade persistente, TLS, instalação/UI, PDV ponta a ponta e recuperação manual ainda pendentes; não renumerar ou aprovar automaticamente 41.5.5–41.5.8. QZ não reativado. Nenhuma nova dependência, coleção, migração ou alteração financeira/front-end/template.

QA engenharia Linux Node 22.16.0: 197/197, 12 novos + 185 regressões, zero falhas na execução final (4,37268929 s); `npm run check` código 0. Uma execução inicial de 196/197 identificou preparação de teste sem leitura de status antes de next; corrigido apenas o teste e repetida a suíte. HTTP loopback real, dublês de armazenamento e processo filho Windows, inclusive dois recibos nativos simulados, autenticação, alteração de bytes com hash recalculado, replay entre sessões, via/ID indevido, modo incorreto, indisponibilidade e perda de confirmação, limite de duas tentativas. Node abaixo da faixa declarada ^24/^26; MongoDB real, PowerShell/Windows e hardware não executados em engenharia. Não somar suítes repetidas. QA local dirigido: `npm run test:printing:agent` e `npm run check`. Depois, apenas uma prova física controlada com dois terminais, servidor `npm run lab:qa:printing:agent-server -- --physical-dispatch`, agente `npm run lab:qa:printing:agent-client -- <origem-local> --physical-dispatch`, chave e código em prompts separados, confirmação manual. Conferir impressora vazia antes do início; observar cada papel, corte, acentos, ausência de duplicidade e contagens finais (accepted=2, demais=0), IDs distintos, sem enviar valores secretos. Não repetir se houver falha/estado incerto. Etapas posteriores preservadas; nova prova física apenas por mudança relevante/gate de homologação, sem repetir automaticamente.

Inventário incremental — 11 arquivos modificados, nenhum novo/excluído/renomeado.

- `backend/src/printing/agentDispatch.js`
- `backend/src/printing/agentStatusServer.js`
- `backend/src/printing/agentStatusClient.js`
- `backend/integration/agentStatusLab.js`
- `backend/integration/agentStatusCli.js`
- `backend/integration/nativePrintingLab.js`
- `backend/tests/agentDispatch.test.js`
- `CHANGELOG.md`
- `FILE_REGISTRY.md`
- `ROADMAP.md`
- `backend/README.md`



## 41.5.3 — Despacho independente simulado (28/12/2026)

Base autorizada `0dd1d202f740deb5e35f6d5c03028ab7fed83252`, main, 430 arquivos. Versão do produto 0.21.0; 0.22.0 planejada. Entrega candidata, sem commit, aplicação local ou homologação física desta revisão. A 41 não está encerrada. Preservar o transporte Windows anterior e QZ inativo.

O servidor de laboratório continua somente leitura por padrão; `--simulate-dispatch` explicitamente habilita duas tarefas sintéticas (produção/cliente de um evento fictício, inseridas diretamente na fila, não por pedido PDV). Operações POST next e settle exclusivas do loopback autenticado. Backend conserva o token de reserva e usa o serviço/estado persistente existente, conciliação/recuperação autorizadas por worker separado, valida a projeção durável, escopo e hash; renderiza ESC/POS existente; entrega bytes delimitados, hash, prazo e ticket único em memória. Não aceita conteúdo, impressora, token de lease ou escopo fornecidos pelo agente. Aceite simulado reportado pelo cliente, não comprovação de papel. Nenhum adaptador físico habilitado; cliente CLI injeta simulação e mantém o modo leitura/diagnóstico original. A interface interna de transporte aceita probe/send por injeção, sem ativação física no CLI. Não expor HTTP loopback em rede, não confiar em processo local hostil nem interpretar hash sem chave como autenticação de servidor. Revogação impede novas operações, não recolhe bytes já entregues; proteção física contra replay e confiança do transporte para agente comercial ainda não comprovadas. Não habilitar envio físico com este canal.

Uma tarefa em aberto por sessão; ticket consumido antes de liquidação; identificador não repetido pelo cliente, que para em falha/ambiguidade; perda de resposta de início ou de liquidação não dispara novo envio. Lease expirado em sending vira uncertain pela recuperação existente; accepted registra resultado simulado. Recusa de bytes inválidos, prazo e sessão expirados. Sem coleções, índices, dependências, migrações, alterações financeiras, frontend, produção ou acesso direto ao MongoDB pelo agente. Identidade efêmera, sem TLS, sem credencial persistente, sem UI/instalador/tray, sem confirmação física. Limite do laboratório CLI: até seis ciclos, duas aceitações esperadas e verificação final das contagens; não é worker comercial contínuo.

QA de engenharia Linux Node 22.16.0: 185/185, 15 novos testes HTTP loopback/serviço de fila com dublê de armazenamento e transporte, 170 regressões; `npm run check` aprovado. Node abaixo de ^24/^26 declarado; MongoDB real, Windows, PowerShell nativo e hardware não executados nesta revisão de engenharia. Próximo gate local: `npm run test:printing:agent`, `npm run check`, servidor `npm run lab:qa:printing:agent-server -- --simulate-dispatch` e cliente `npm run lab:qa:printing:agent-client -- <origem-local> --simulate-dispatch` (código oculto, não compartilhar). Esperar duas vias aceitas em simulação, idle e contagens finais sem tarefas pendentes/incertas. Encerrar servidor com Ctrl+C e conferir resumo antes de limpeza da unidade sintética. Segurança de rede, agente comercial, UI, instalação e prova física independente pendentes; complementar cancelamento/acréscimos conforme planejamento 41.5.5; etapa 42 preservada.

Histórico deslocado do cabeçalho de `FILE_REGISTRY.md` (preservado):

- @history 2026-12-28 | 1.3.53 | Matheus Rodrigues | FIX | Protected lab PKI / PKI de laboratório protegida

Histórico deslocado de `backend/integration/lab27.js`:

- @history 2026-12-23 | 0.19.3 | Matheus Rodrigues | TEST | Scoped cleanup of synthetic cash data / Limpeza delimitada do Caixa sintético

### Inventário 41.5.3

- `backend/src/printing/agentDispatch.js` — novo, 0.1.0; controlador e cliente de despacho simulado.
- `backend/tests/agentDispatch.test.js` — novo, 0.1.0; testes de protocolo.
- `backend/src/printing/agentStatusServer.js` — 0.1.1; operações opt-in.
- `backend/src/printing/agentStatusClient.js` — 0.1.1; chamadas limitadas.
- `backend/integration/agentStatusLab.js` — 0.1.1; duas tarefas fictícias.
- `backend/integration/agentStatusCli.js` — 0.1.1; simulação explícita.
- `backend/integration/lab27.js` — 0.19.10; autorização restrita.
- `backend/package.json` — 0.21.0 preservada; novos testes e sintaxe.
- `CHANGELOG.md` — histórico.
- `ROADMAP.md` — continuidade.
- `FILE_REGISTRY.md` — inventário.
- `backend/README.md` — roteiro.



## 41.5.2 — Primeiro incremento do Print Agent: vínculo e leitura local (28/12/2026)

HEAD informado pelo responsável: `236b9d41c12d7667fb00f3eb081b029321ee54f0`, main, árvore limpa, 425 caminhos previstos. Commit 41.4: 12 caminhos (2 novos), 232 inserções e 442 exclusões de linhas. QA local 158/158 (3,9187668 s), check aprovado, 12 variantes cliente idênticas. Aceite físico 5/5 por relato de Matheus; log final da sessão 0.1.5 registra 4 tentativas, 4 aceitas (original produção/cliente e duas alterações), não seis. Não contar log repetido, nem atribuir evento específico sem evidência. Complementar alteração de acréscimos e cancelamento com prova controlada na 41.5.5; tablet físico e segurança comercial pendentes. Incidente anterior de conexão USB preservado. Sem push ou produção confirmados.

Decisão aprovada: alternativa B, Windows Spooler principal, QZ preservado inativo; HTML de referência aprovado, implementação funcional 41.5 autorizada. Preparação até 03/01/2027 e homologação demonstrativa na pastelaria fechada em 04/01/2027, sem garantia de prazo ou autorização de operação comercial. USB/Windows no escopo; Wi-Fi/Ethernet, impressão sem computador e agente compartilhado ERP Company ficam em evolução futura, sem presumir compatibilidade. A próxima etapa requer API sem credenciais MongoDB no cliente, vínculo/escopo, monitoramento real, pausa de manutenção, diagnóstico, UI, bandeja, instalação/inicialização, atualização e recuperação conforme prioridade. Não generalizar prematuramente.

Este incremento cria apenas prova independente de vínculo e leitura. `agentStatusServer.js` cria listener HTTP exclusivamente 127.0.0.1, porta aleatória, opt-in sintético, sem montar na aplicação normal, sem CORS, valida Host/origem, limita requisições e cinco tentativas de ativação; reaproveita identidade aleatória única, expiração e revogação de 15 min, verifica autenticação antes e depois da inspeção. Resposta somente contagens de estados da unidade sintética (até 1000 tarefas; acima disso bloqueia), sem payload, chave, dados financeiros ou token de reserva. `agentStatusClient.js` usa HTTP direto no loopback literal, sem proxy/redirecionamento, limites de resposta e prazo; não importa driver MongoDB nem lê configuração do banco. `agentStatusLab.js` usa startLab(null) e banco de testes, sem build frontend ou impressão; código de vínculo efêmero apresentado no terminal local, não compartilhar. `agentStatusCli.js` lê código sem eco, consulta estado e executa somente probe do adaptador Windows desabilitado. O estado do probe é disponibilidade informada, não prova física ou diagnóstico detalhado. Encerrar servidor revoga a sessão e limpa somente a unidade sintética conforme harness existente. O cliente CLI ainda não é executável distribuível; não possui UI funcional, monitoramento contínuo, credencial persistente, TLS para rede, rota de despacho, instalador, bandeja ou inicialização automática. HTTP sem TLS é exclusivamente prova local e não autorizado em LAN/produção. Nenhum comando de impressão disponibilizado, nem fallback QZ, nem nova collection, índice, migração ou dependência. `foodmanager_test_alpha`, `print_jobs_v1` (leitura) e demais fixtures sintéticas existentes do harness. Não usar credenciais ou dados reais.

QA de engenharia em Linux Node.js 22.16.0 (abaixo da faixa declarada ^24/^26): 170/170 (158 regressões + 12 novos testes HTTP reais loopback com fonte de dados simulada), `npm run check` aprovado. Não executado MongoDB real ou Windows neste ambiente; prova independente local pendente. Próximos passos: despacho autenticado por tarefa e lease com confirmação/incerteza sem reenvio, HTTPS confiável e vínculo seguro para rede, UI aprovada ligada aos estados reais, pausa e diagnóstico, instalação independente e QA; preservar etapa 42 para reimpressão/recuperação manual. Não habilitar impressão comercial.

Correção documental: em 41.4 a rotina de limitação de @history removeu registros arquivados do corpo do FILE_REGISTRY.md (397 linhas históricas em relação à base 41.3); também removeu uma linha do histórico no corpo de cada um de CHANGELOG, ROADMAP e backend/README. Restaurado corpo integral da edição 41.3 e preservados os blocos 41.4; entradas deslocadas dos cabeçalhos recuperadas com caminho e texto a partir dos pacotes anteriores acessíveis. Limite sete somente no cabeçalho; histórico do corpo não deve ser truncado. Sem reescrita de Git ou alteração de código homologado anterior. Aplicador exige HEAD 236b9d4, árvore limpa, 425 hashes verificados, backup e reversão; pacote somente caminhos novos/alterados. Fontes edição 2026-12-28.3 manter até consolidação.

### Inventário 41.5.2 — vínculo local

- `backend/src/printing/agentStatusServer.js` — novo, 0.1.0.
- `backend/src/printing/agentStatusClient.js` — novo, 0.1.0.
- `backend/integration/agentStatusLab.js` — novo, 0.1.0.
- `backend/integration/agentStatusCli.js` — novo, 0.1.0.
- `backend/tests/agentStatus.test.js` — novo, 0.1.0.
- `backend/package.json` — scripts de prova e QA, 0.21.0 preservada.
- `CHANGELOG.md`, `ROADMAP.md`, `FILE_REGISTRY.md`, `backend/README.md` — revisões documentais e recuperação histórica.

### Histórico recuperado — cabeçalhos de versões acessíveis

- `CHANGELOG.md`: @history 2026-12-28 | 1.0.49 | Matheus Rodrigues | FIX | Enlarged modality headers / Cabeçalhos de modalidade ampliados
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.48 | Matheus Rodrigues | FIX | Modality headers / Cabeçalhos de modalidade
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.50 | Matheus Rodrigues | FEAT | Persistent print queue / Fila persistente de impressão
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.51 | Matheus Rodrigues | FEAT | Restricted QZ laboratory station / Estação QZ restrita de laboratório
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.50 | Matheus Rodrigues | FIX | Enlarged modality headers / Cabeçalhos de modalidade ampliados
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.49 | Matheus Rodrigues | FIX | Modality headers / Cabeçalhos de modalidade
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.51 | Matheus Rodrigues | FEAT | Persistent print queue / Fila persistente de impressão
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.52 | Matheus Rodrigues | FEAT | Restricted QZ laboratory station / Estação QZ restrita de laboratório
- `ROADMAP.md`: @history 2026-12-28 | 1.0.49 | Matheus Rodrigues | FIX | Enlarged modality headers / Cabeçalhos de modalidade ampliados
- `ROADMAP.md`: @history 2026-12-28 | 1.0.48 | Matheus Rodrigues | FIX | Modality headers / Cabeçalhos de modalidade
- `ROADMAP.md`: @history 2026-12-28 | 1.0.50 | Matheus Rodrigues | FEAT | Persistent print queue / Fila persistente de impressão
- `ROADMAP.md`: @history 2026-12-28 | 1.0.51 | Matheus Rodrigues | FEAT | Restricted QZ laboratory station / Estação QZ restrita de laboratório
- `backend/README.md`: @history 2026-12-28 | 1.19.42 | Matheus Rodrigues | FIX | Enlarged modality headers / Cabeçalhos de modalidade ampliados
- `backend/README.md`: @history 2026-12-28 | 1.19.41 | Matheus Rodrigues | FIX | Modality headers / Cabeçalhos de modalidade
- `backend/README.md`: @history 2026-12-28 | 1.19.43 | Matheus Rodrigues | FEAT | Persistent print queue / Fila persistente de impressão
- `backend/README.md`: @history 2026-12-28 | 1.19.44 | Matheus Rodrigues | FEAT | Restricted QZ laboratory station / Estação QZ restrita de laboratório

## 41.4 — Refinamento visual da produção (28/12/2026)

Base local confirmada pelo log anterior: `5862559ffafff6b81a62253c12a323b72ae9886d`, main. Laboratório 41.4 aplicado (8 caminhos, 2 novos), ainda sem commit próprio confirmado; candidata de engenharia de 425 caminhos verificada por manifesto. QA local 142/142 (4,2739265 s), check aprovado. Primeira prova física: trabalho 53 aceito pelo Windows, segunda via pendente; falha de conexão USB, fila e página de teste Windows em erro. Trabalhos 53/54/55 tratados no diagnóstico; operador identificou cabo mal conectado e retomou. Fotos da segunda execução e relato evidenciam original produção/cliente, adicionar quantidade, retirar, adicionar outro item e cancelamento; via cliente R$ 46,00 (16 + 17 + 13), aprovada. Alteração específica de acréscimos, log final, contagem do spooler e tablet físico ainda sem confirmação individual; não presumir 6/6 dos cenários originalmente definidos. Sem produção autorizada.

Autorização expressa para refinar exclusivamente a produção: `escpos.js` 0.1.5, `queueReceipt.js` 0.1.2. Código após nome em parênteses, mínimo de três dígitos para códigos numéricos (007, 049, 050), sem truncar códigos maiores ou alterar cadastro. Altura dupla (GS ! 1) em todo texto operacional após primeira divisória, inclusive acréscimos, observações, resumos, instruções de conferência, alterações e cancelamentos; divisórias normais, cabeçalho raster e 46 colunas preservados. Código separado das observações na projeção de alteração; observações genuínas mantidas. Via cliente preservada byte a byte nas 12 amostras de regressão (3 modalidades × 4 eventos). Sem mudanças nos contratos de persistência, regras financeiras, transporte, ativação, fila, dependências ou configuração. QZ preservado inativo; sem habilitação comercial.

QA de engenharia Node.js 22.16.0: 158/158 direcionados (142 cenários anteriores, 16 novos, incluindo 12 hashes de referência da 0.1.4); check aprovado. Prova física da tipografia nova pendente. Testes alterados: `backend/tests/printing.test.js` 0.1.5, `backend/tests/printQueue.test.js` 0.1.4. Aplicador admite exclusivamente a base já aplicada da 41.4 sem commit adicional, com HEAD fixo, índice limpo, oito alterações previstas e verificação de todos os 425 caminhos; backup e reversão apenas do refinamento. Encerrar laboratório antes da aplicação e iniciar nova sessão sintética somente com fila vazia. Revalidar cenário de acréscimos na prova física. Melhorias de diagnóstico offline/USB e pausa do Print Agent permanecem para 41.5; texto estático de indisponibilidade na interface do laboratório permanece pendente, fora deste ajuste exclusivo do template. FoodManager 0.21.0, 0.22.0 planejada; etapa 41 ainda aberta.

## 41.4 — Candidata de homologação física controlada (28/12/2026)

Base local confirmada por log `5862559ffafff6b81a62253c12a323b72ae9886d` (main, status vazio), 423 arquivos reconstruídos e hashes conferidos com manifestos anteriores. QA Windows 41.3: 135/135 direcionados (3,3017808 s), HTTP/MongoDB 2/2 (29,5685516 s), check aprovado; commit 12 arquivos, 212 inserções e 30 exclusões de linhas. Sem push comprovado. FoodManager 0.21.0, 0.22.0 planejada. Preservar QZ inativo, templates, fila, contratos financeiros e gate de produção.

`npm run lab:qa:printing:physical` ativa exclusivamente laboratório novo e sintético no Windows, com confirmação interativa `IMPRIMIR QA`, diagnóstico do destino fixo previamente homologado ELGIN i9 FULL 2(USB)/USB001, fila vazia, transporte nativo e orçamento de seis tentativas (não garantia de seis papéis). Sem fallback QZ. Contagem antes de invocar, identidade não repetida na sessão, parada após limite ou resultado incerto; não repetir operações incertas. Worker termina antes da limpeza da unidade; resumo de estados do MongoDB e IDs de aceitação do spooler exibidos no terminal sem payload ou credenciais pelo novo componente. `accepted` não comprova papel. Modos sem impressão e simulado preservados; tablet simulado por padrão, tablet físico somente HTTPS confiável conforme parâmetros existentes. Não é agente independente nem configuração comercial. `foodmanager_test_alpha`, `orders_v1`, `print_jobs_v1`; sem collections, índices, migrações ou dependências novas. Escopo do laboratório sujeito às restrições pré-existentes (Delivery bloqueado).

QA engenharia Node 22.16.0, abaixo da faixa declarada: 142/142 direcionados (135 regressões + 7 novos controles), check aprovado. Novos testes simulados verificam modo, confirmação/plataforma, limite, duplicidade, falha/incerteza, concorrência/parada e resumo. Sem Windows, MongoDB real ou papel nesta execução; reutilizar QA MongoDB 41.3 (persistência inalterada), homologação física local obrigatória. Candidata pendente de aplicação, execução física e commit. 41.5 agente independente antecipado para demonstração 04/01/2027, sem garantia de prazo, sem autorização de produção.

### Inventário 41.4

- `backend/integration/nativePrintingLab.js` — novo, 0.1.0.
- `backend/tests/nativePrintingLab.test.js` — novo, 0.1.0.
- `backend/integration/ordersIntegratedLab.js` — 0.1.4.
- `backend/package.json` — scripts QA, versão 0.21.0 preservada.
- `CHANGELOG.md`, `ROADMAP.md`, `FILE_REGISTRY.md`, `backend/README.md` — revisões documentais.

## 41.3 — Integração PDV com transporte simulado (28/12/2026)

Base informada `aeca79218067ecf3c804148c5541969df0457f82` (main, status vazio, 422 arquivos reconstruídos e verificados). QA Windows da etapa 41.2: 126/126 em 3,1519633 s, sintaxe aprovada, `FM41_READY` (probe, sem envio); commit 11 arquivos, 324 inserções e 11 exclusões de linhas. Sem push comprovado. FoodManager 0.21.0, 0.22.0 planejada. Decisão B preservada, QZ alternativo inativo.

`integratedWorker.js` 0.1.0 combina conciliação e despacho serial por ciclo, escopo sintético, sem transporte padrão; parada impede novas fases e aguarda ciclo em andamento no laboratório, falha/incerteza encerra instância. `queueReceipt.js` 0.1.1 projeta original (duas vias) e alteração/cancelamento (somente produção) a partir de snapshots duráveis. Delta operacional por variante, sem usar preços nem IDs de lotes; personalização alterada retira variante anterior e adiciona nova; observação geral é ajuste explícito. Edição sem delta operacional gera aviso sem produzir novamente. Alterações acima de 100 instruções ou 500 caracteres por descrição, caracteres incompatíveis e dados inválidos são recusados, sem truncamento silencioso; revisão manual posterior. `nativeDispatcher.js` 0.1.1 também compara a projeção exata com a tarefa persistida. Sem mudança no renderizador, contratos de pedidos/pagamentos ou driver. Delivery, reimpressão e vias manuais seguem adiados. Aceitação simulada não comprova papel.

Lab `npm run lab:qa:printing:simulated` é opt-in exclusivo, unidade sintética nova, sem spooler nem QZ. Não inicia automaticamente no app normal. `lab27.js` disponibiliza harness Node interno, revoga ao fechar e preserva limpeza limitada à unidade sintética. `orders.test.js` integra HTTP/MongoDB com as quatro vias simuladas, verifica ordem, ausência de duplicidade e preservação financeira. `ordersIntegratedLab.js` inicia o worker após preparar UI e encerra antes de limpar dados; tablet simulado por padrão, HTTPS físico pelos parâmetros já aprovados. Sem dados comerciais, novas collections, índices, dependências ou migrações. Banco `foodmanager_test_alpha`, `orders_v1` e `print_jobs_v1`. Prova física controlada 41.4, recuperação operacional 42 e identificação de spooler durável pendentes. Antecipação 41.5 (Print Agent independente para homologação presencial 04/01/2027) aprovada; instalador, vínculo seguro e inicialização não implementados. Nenhuma garantia de prazo ou produção. Fontes 2026-12-28.3 manter até consolidação.

QA de engenharia Node 22.16.0 (versão disponível, abaixo da faixa declarada do projeto): 135/135 direcionados, 9 novos + 126 regressões; transporte simulado. Sintaxe aprovada. HTTP/MongoDB real pendente de execução local por dependência `mongodb` ausente na engenharia. Aplicação/commit da 41.3 pendentes. Não ativar transporte real antes da prova controlada.


### Inventário da integração 41.3

- `backend/src/printing/integratedWorker.js` — novo, 0.1.0.
- `backend/src/printing/queueReceipt.js` — 0.1.1.
- `backend/src/printing/nativeDispatcher.js` — 0.1.1.
- `backend/integration/lab27.js` — 0.19.9.
- `backend/integration/orders.test.js` — 0.1.6.
- `backend/integration/ordersIntegratedLab.js` — 0.1.3.
- `backend/tests/printQueue.test.js` — 0.1.3.
- `backend/package.json` — scripts, versão 0.21.0 preservada.
- `CHANGELOG.md`, `ROADMAP.md`, `FILE_REGISTRY.md`, `backend/README.md` — revisões documentais.

### Inventário do transporte nativo 41.2

- `CHANGELOG.md` — modificado; versão 1.0.54
- `FILE_REGISTRY.md` — modificado; versão 1.3.55
- `ROADMAP.md` — modificado; versão 1.0.54
- `backend/README.md` — modificado; versão 1.19.47
- `backend/package.json` — modificado; versão 0.21.0 (scripts)
- `backend/src/printing/nativeDispatcher.js` — novo; versão 0.1.0
- `backend/src/printing/queueReceipt.js` — novo; versão 0.1.0
- `backend/src/printing/windowsSpooler.js` — novo; versão 0.1.0
- `backend/src/printing/windowsSpooler.ps1` — novo; versão 0.1.0
- `backend/tests/printQueue.test.js` — modificado; versão 0.1.2
- `backend/tests/windowsSpooler.test.js` — novo; versão 0.1.0

Históricos excedentes preservados integralmente:
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.47 | Matheus Rodrigues | FIX | Full printable width / Largura imprimível completa
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.48 | Matheus Rodrigues | FIX | Full printable width / Largura imprimível completa
- `ROADMAP.md`: @history 2026-12-28 | 1.0.47 | Matheus Rodrigues | FIX | Full printable width / Largura imprimível completa
- `backend/README.md`: @history 2026-12-28 | 1.19.40 | Matheus Rodrigues | FIX | Full printable width / Largura imprimível completa


## 41.1/41.2 — Transporte nativo Windows, candidata isolada (28/12/2026)

Decisão expressa de Matheus: alternativa B, priorizar spooler nativo Windows e preservar QZ como alternativa. Base local informada `ca90b710e82aa2ab17d59751921b733d0bc75194` (main, árvore limpa), 417 caminhos reconstruídos e verificados pelos manifestos. Preparação anterior 110/110 + HTTP/MongoDB 2/2, check aprovado, 8 arquivos commitados. Sem push comprovado. Software 0.21.0, 0.22.0 prevista. QZ 2.3.0+1 e restrição local já verificados; assinatura QZ continua sem prova de antirreplay e não será fallback automático. O transporte nativo não usa assinatura QZ; risco de duplicidade de spooler/driver e ações de terceiros locais permanece. Não confundir aceitação com papel físico.

Nova candidata: `nativeDispatcher.js` 0.1.0, despacho de um trabalho por ciclo, somente escopo sintético, serviço e autorizador internos injetados, probe antes da reserva, estado sending persistente, verificação de escopo/lease/hash/autoridade antes da transmissão, sem repetição automática; falha ou resposta perdida interrompe a instância e liquida uncertain quando possível; se liquidação falhar, recuperação de lease existente. `windowsSpooler.js` e `windowsSpooler.ps1` 0.1.0: adaptador interno, desabilitado por padrão, Windows, destino fixo ELGIN i9 FULL 2(USB) / USB001, local não compartilhado, fila vazia, status Normal, mutex local de máquina, permissões de uso sem exigir administração, processo PowerShell sem shell ou bypass de política, bytes por stdin, ambiente de processo filho sem variáveis do banco, limite 256 KiB, prazo limitado, StartDocPrinter/WritePrinter/EndDocPrinter RAW, aceitação somente após retorno válido e contagem integral de bytes. Não há endpoint ou inicialização automática. Timeout/erro após início é incerto, não cancelar/repetir cegamente. Modelo de ameaça pressupõe conta Windows e arquivos locais confiáveis; sem promessa de segurança contra administrador ou processo local comprometido. O modo Probe abre/fecha handle e compila ponte, sem iniciar documento ou enviar bytes. A ponte não foi executada/compilada em Windows neste ambiente Linux; QA local necessário.

`queueReceipt.js` 0.1.0: projeção original salão/viagem, normaliza acréscimos por unidade para total da linha, sem alterar pedido, outbox, valores ou templates 0.1.4. Teste inicial revelou divergência de quantidade (cliente 2 produtos com 1 acréscimo por unidade); corrigida antes da entrega. Observação geral com quebra de linha normalizada na projeção. Alteração/cancelamento ainda requerem projeção específica na 41.3; delivery permanece bloqueado no fluxo de confirmação até taxa/endereço. Nenhuma impressão de pedidos antigos, nenhuma integração automática no app nesta entrega. Sem alterações de infraestrutura, certificados, QZ ou dados reais. Banco de testes `foodmanager_test_alpha`; collections existentes `orders_v1` e `print_jobs_v1`; sem novas collections, índices ou migrações. Sem novas dependências npm. QA de engenharia Node 22.16.0: 126/126 (16 novos + 110 regressões), 0 falhas finais; check JS aprovado. MongoDB real não reexecutado nesta candidata, contrato anterior preservado; nova integração MongoDB/PDV e físico pendentes. Probe de Windows esperado FM41_READY. Não habilitar envio automático antes de validar ponte e prova controlada; preservar escopo autorizado. Fontes edição 2026-12-28.3: consolidar decisão, evidências e novos componentes no fechamento da etapa; roadmap avulso antigo 2026-12-27.1 não substituir edição mais recente do pacote.


### Inventário da preparação 41.2

- `CHANGELOG.md` — modificado; versão 1.0.53
- `FILE_REGISTRY.md` — modificado; versão 1.3.54
- `ROADMAP.md` — modificado; versão 1.0.53
- `backend/README.md` — modificado; versão 1.19.46
- `backend/integration/orders.test.js` — modificado; versão 0.1.5
- `backend/package.json` — modificado; versão 0.21.0 (scripts)
- `backend/src/printing/queueProcessor.js` — novo; versão 0.1.0
- `backend/tests/printQueue.test.js` — modificado; versão 0.1.1

Históricos excedentes preservados integralmente:
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.46 | Matheus Rodrigues | FIX | Physical layout candidate / Candidata de ajuste físico
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.47 | Matheus Rodrigues | FIX | Physical layout candidate / Candidata de ajuste físico
- `ROADMAP.md`: @history 2026-12-28 | 1.0.46 | Matheus Rodrigues | FIX | Physical layout candidate / Candidata de ajuste físico
- `backend/README.md`: @history 2026-12-28 | 1.19.39 | Matheus Rodrigues | FIX | Physical layout candidate / Candidata de ajuste físico


## 41.1/41.2 — Transporte local e preparação da conciliação automática (28/12/2026)

Base: HEAD local informado `6dd5b914c277a8648ed980027cf738f1c0dcbd2f`, 416 caminhos reconstruídos e hashes iguais aos manifestos/payloads 40. Fontes 2026-12-28.3 confirmadas pelo responsável. Etapa 41 integralmente autorizada; gate de segurança anterior à ativação do transporte mantido. Versão de software 0.21.0, 0.22.0 planejada. Templates, fila, estação e fluxos financeiros preservados.

QZ Tray instalado 2.3.0+1 confirmado pelo responsável. Instância temporária iniciada com `security.wss.host=127.0.0.1` e `security.wss.httpsonly=true`; saída local mostra somente 127.0.0.1:8181 em escuta dentre as portas consultadas. Sem mudança permanente de configuração ou confiança. Prova independente `FoodManager_41.1_Prova_QZ_Local.cjs`: Node com `--use-system-ca`, localhost loopback, TLS autorizado 1.3, WSS local sem navegador, `getVersion` 2.3.0+1, zero comandos de impressão. Evidência local enviada na conversa; não comprova proteção contra replay. Não considerar conexão segura como antirreplay; nenhuma alteração de QZ ou emissão de assinatura nesta entrega. Restrição de rede deve ser restabelecida após reinício normal. Processo local dedicado com assinatura não exportada continua em avaliação; se não houver mitigação eficaz dentro do modelo de ameaças aprovado, não ativar e avaliar alternativa de transporte mediante aprovação.

`queueProcessor.js` 0.1.0: processador de conciliação serial, exclusivamente sintético alpha/lab; escopo congelado, identidade técnica/autorizador injetados pelo harness existente, sem direitos comerciais. Ciclo `recover` e `reconcile`, intervalos limitados 250–60000 ms, chamadas concorrentes do mesmo objeto compartilham ciclo, loop explícito e cancelável, falha encerra instância e impede reinício automático, recuperação por instância nova e política durável existente. Parada impede início de nova fase, não cancela escrita já em execução; autorização vigente do serviço continua necessária. Não expõe endpoint, não inicia no app, não reserva, não assina, não envia, não liquida; resultado sempre `dispatch: blocked`. Recuperação mantém envio expirado como uncertain, nunca reenvia. Concilia somente eventos outbox existentes da unidade sintética autorizada, nunca reconstrói intenção legada. A rotina não foi conectada a pedidos comerciais nem a transporte real; não declarar 41.2/41.3 concluídas. Em testes usa escopo sintético novo; não usar em unidades históricas ou produção. Não confundir idempotência do outbox/consumidor com antirreplay QZ ou exatamente uma impressão física.

Banco `foodmanager_test_alpha`; collections existentes `orders_v1` (outbox e confirmação), `print_jobs_v1` (tarefas, recuperação), sem novas collections, índices, migrações ou esquema. Preservados `print_fifo`, `print_lease`, `print_outbox_pending`. Nenhuma conexão MongoDB real nesta engenharia; testes HTTP/MongoDB existentes ampliados para conciliação concorrente, recuperação e política por evento, exclusivamente sintéticos. QA Node 22.16.0: `npm run test:printing:processor` 110/110 (8 novos + 102 regressões), `npm run check` aprovado; `npm run test:printing:mongodb` bloqueado neste ambiente por ERR_MODULE_NOT_FOUND (mongodb), pendente de execução no Windows. Colisão inicial de identificador no teste HTTP corrigida antes do empacotamento final; sintaxe reexecutada e aprovada. Novos testes incluem isolamento, política, concorrência, falha de escrita, revogação, produção bloqueada, parada, loop e recuperação. Nenhuma dependência nova, exclusão, renomeação ou acesso remoto. Aplicação local e commit pendentes; não fechar etapa 41 nem ativar impressão física automática. Próxima: validar QA MongoDB, finalizar proteção/decisão de transporte e conectar despacho serial autorizado. Adicionar evidências às Fontes no fechamento; informar collections em entregas com banco.


### Inventário da correção 40 — laboratório 0.1.1

- `CHANGELOG.md` — modificado; versão 1.0.52
- `FILE_REGISTRY.md` — modificado; versão 1.3.53
- `ROADMAP.md` — modificado; versão 1.0.52
- `backend/README.md` — modificado; versão 1.19.45
- `backend/integration/printingStationLab.js` — modificado; versão 0.1.1
- `backend/integration/printingStationPki.js` — novo; versão 0.1.0
- `backend/package.json` — modificado; versão 0.21.0 (check, dependências preservadas)
- `backend/tests/printingStation.test.js` — modificado; versão 0.1.1

Históricos excedentes preservados integralmente:
- `CHANGELOG.md`: @history 2026-12-28 | 1.0.45 | Matheus Rodrigues | FEAT | Isolated ESC/POS templates / Templates ESC/POS isolados
- `FILE_REGISTRY.md`: @history 2026-12-28 | 1.3.46 | Matheus Rodrigues | FEAT | Isolated ESC/POS templates / Templates ESC/POS isolados
- `ROADMAP.md`: @history 2026-12-28 | 1.0.45 | Matheus Rodrigues | FEAT | Isolated ESC/POS templates / Templates ESC/POS isolados
- `backend/README.md`: @history 2026-12-28 | 1.19.38 | Matheus Rodrigues | FEAT | Isolated ESC/POS templates / Templates ESC/POS isolados


## 40 — Correção de inicialização da estação QZ (28/12/2026) — candidata 0.1.1 do laboratório

Base: HEAD local `a485099054a49bb7f0dcf2efac44c3ed6452ab35`, etapa 40 inicial aplicada sem commit (9 caminhos), 415 caminhos conferidos com manifesto/payload 40. QA Windows anterior: 97/97 direcionados e 1/1 MongoDB sintético, sintaxe sem erro apresentado. Inicialização bloqueada com mensagem genérica; operador confirmou chave privada criptografada, que o laboratório 0.1.0 tentava carregar sem senha. Não afirmar que não existem outros bloqueios. Mantidos certificados, chave protegida, assinatura restrita, fila, templates e política de confiança.

`integration/printingStationPki.js`: lê apenas a PKI de laboratório indicada (folha, CA local `root-ca.crt` e chave). Verifica CA, assinatura da raiz, vínculo/assinatura da folha e datas; `certificateSigner` mantém RSA >=2048 e correspondência chave/folha. A verificação da CA local não comprova confiança no QZ/Windows. Solicita senha somente para PEM criptografado em terminal interativo, sem eco, histórico, argumento, variável de ambiente ou arquivo; permite cancelamento, entrada vazia recusada, prazo de 120 s. Limpa buffers de chave e senha em finally, sem prometer eliminação integral de cópias internas da memória gerenciada. Chave criptografada não é regravada nem exportada. Erros indicam fase (arquivos, cadeia, chave, biblioteca, registro/conexão MongoDB, fila sintética, HTTP local), sem mensagens brutas ou segredos. Nenhuma mudança de confiança, biblioteca QZ, arquivo de certificado, banco de produção, transporte, serviço de assinatura ou templates.

QA engenharia: Node 22.16.0; 102/102 direcionados (97 anteriores + 5 novos: senha correta e incorreta, limpeza de buffers, cancelamento, caminho não criptografado, entrada oculta e sessão não interativa), npm run check aprovado. Prova adicional com CA e folha temporárias geradas por OpenSSL fora do pacote: carga real de PKI criptografada, assinatura verificada, senha incorreta, validade e CA incompatível recusadas. Não houve teste em console Windows/QZ real desta revisão; não repetir integração MongoDB anterior de 1/1 apenas por mudança de carregamento/diagnóstico, preservado código de fila/identidade e teste real. Não somar testes repetidos. Aplique a correção sobre a candidata 40 já aplicada; preflight aceita apenas os 9 caminhos pendentes esperados, HEAD anterior, hashes e índice sem staged; backup dos arquivos substituídos e rollback. Depois `npm run test:printing:station`, `npm run check` e `npm run lab:qa:printing:station -- "<pasta PKI teste>" "<qz-tray.js local>"` em terminal interativo. Não enviar senha, chave, código de ativação ou token. Não reenviar se resultado incerto. Prova física, replay no transporte, gestão persistente de estações e commit continuam pendentes. FoodManager 0.21.0, 0.22.0 planejada.


### Inventário da candidata 40

- `CHANGELOG.md` — modificado; versão 1.0.51
- `FILE_REGISTRY.md` — modificado; versão 1.3.52
- `ROADMAP.md` — modificado; versão 1.0.51
- `backend/README.md` — modificado; versão 1.19.44
- `backend/integration/printingStation.test.js` — novo; versão 0.1.0
- `backend/integration/printingStationLab.js` — novo; versão 0.1.0
- `backend/package.json` — modificado; versão 0.21.0 (scripts, dependências preservadas)
- `backend/src/printing/stationService.js` — novo; versão 0.1.0
- `backend/tests/printingStation.test.js` — novo; versão 0.1.0

Históricos excedentes preservados integralmente:
- `CHANGELOG.md`: @history 2026-12-27 | 1.0.44 | Matheus Rodrigues | FIX | Operational orders correction / Correção operacional de Pedidos
- `FILE_REGISTRY.md`: @history 2026-12-27 | 1.3.45 | Matheus Rodrigues | FIX | Operational orders correction / Correção operacional de Pedidos
- `ROADMAP.md`: @history 2026-12-27 | 1.0.44 | Matheus Rodrigues | FIX | Operational orders correction / Correção operacional de Pedidos
- `backend/README.md`: @history 2026-12-27 | 1.19.37 | Matheus Rodrigues | FIX | Operational orders correction / Correção operacional de Pedidos


## 40 — Estação e assinatura QZ (28/12/2026) — candidata de laboratório

Base: HEAD local reportado `a485099054a49bb7f0dcf2efac44c3ed6452ab35`, 411 caminhos conferidos com manifesto e payload 39. Etapas 38–39 encerradas, versão 0.21.0, 0.22.0 planejada. Templates, fila e pedidos/pagamentos não alterados. Nenhuma nova dependência, permissão comercial, coleção, migração, alteração de produção ou acesso remoto.

`stationService.js`: identidade técnica de laboratório de sessão única, ativação aleatória de uso único, segredo de sessão em memória, expiração máxima 15 min, revogação, escopo sintético e ações explícitas; não concede direitos de operador. Serviço só autoriza uma tarefa reservada e iniciada por sessão; consulta estado e token da reserva no banco antes de emitir assinatura; valida JSON exato de `print` gerado no servidor, timestamp ±5 s, validade do ticket até 20 s e lease, destino exclusivo `ELGIN i9 FULL 2(USB)`, uma cópia, RAW/base64 dos bytes renderizados, sem assinatura de conteúdo arbitrário, consulta de impressora, arquivo, rede, configuração ou outros comandos. SHA-256 da mensagem JSON seguido de RSA-SHA512, validação de chave RSA >=2048, correspondência e validade do certificado X509. Chave privada somente no Node, fora do repositório e do navegador. Confiança/ cadeia na estação QZ ainda a verificar fisicamente; não alterar política de confiança global nem contornar TLS. Controle impede nova emissão da assinatura pela API; não promete impedir replay de assinatura já capturada no transporte QZ, que depende da janela e comportamento QZ e segurança da estação. A gestão persistente de credenciais/estações e certificados e prova de replay no transporte são pendências 40/63/65, antes de produção. Aceito é relato do transporte, não papel observado. Sem reenvio automático; falha após início deve ser incerta, sem repetição; recuperação após reinício pela fila existente, sem worker neste laboratório.

`integration/printingStationLab.js` inicia HTTP somente loopback, porta dinâmica, valida Host/Origin, CSP, limites de corpo e token, WSS QZ local 8181, biblioteca instalada indicada pelo operador; QZ 2.2+ sujeito à compatibilidade. Interface restrita com ativação e botão único, sem envio na inicialização. Gera somente uma tarefa fictícia de produção diretamente na fila em unidade aleatória alpha/lab, sem criar pedido comercial; renderer 0.1.4. Registro sintético retido para inspeção (sem exclusão automática); encerrar revoga sessão. Adaptador QZ usa hook documentado de hashing para reconstruir a mensagem exata e callback de assinatura padrão SHA512; configuração fixa fornece getPrinter/getOptions para evitar defaults variáveis. Compatibilidade com QZ real e validação física ainda pendentes; se aviso de certificado/erro, parar, não liberar exceção nem repetir tarefa. Não reutilizar PKI de produção. Nenhuma mudança nas etapas 38–39 ou integração automática (41). Estação de produção persistente, autorização efetiva no app, fila automática, configuração empresarial, e recuperação manual (42) permanecem gates futuros; não declarar etapa 40 concluída apenas com esta candidata.

QA de engenharia Node 22.16.0: 97/97 (9 novos + 88 regressões), npm run check aprovado; certificado temporário gerado fora do pacote, validação criptográfica, chave incompatível, expiração e início de validade conferidos. `npm run test:printing:station:mongodb` preparado, bloqueado aqui por ERR_MODULE_NOT_FOUND mongodb; executar Windows. Prova física não realizada. Scripts `npm run test:printing:station`, `npm run test:printing:station:mongodb`, `npm run check`; laboratório `npm run lab:qa:printing:station -- "<pasta PKI teste>" "<qz-tray.js local>"` somente após autorização de execução e conferência dos caminhos. Não enviar chave, código ou token no chat. Nenhum release, aplicação local, commit ou homologação desta candidata confirmado.


### Inventário da candidata 39

- `CHANGELOG.md` — modificado; versão 1.0.50
- `FILE_REGISTRY.md` — modificado; versão 1.3.51
- `ROADMAP.md` — modificado; versão 1.0.50
- `backend/README.md` — modificado; versão 1.19.43
- `backend/integration/lab27.js` — modificado; versão 0.19.8
- `backend/integration/orders.test.js` — modificado; versão 0.1.4
- `backend/package.json` — modificado; versão 0.21.0 (scripts, dependências preservadas)
- `backend/src/orders/model.js` — modificado; versão 0.1.5
- `backend/src/orders/repository.js` — modificado; versão 0.1.2
- `backend/src/payments/model.js` — modificado; versão 0.1.3
- `backend/src/printing/queueModel.js` — novo; versão 0.1.0
- `backend/src/printing/queueRepository.js` — novo; versão 0.1.0
- `backend/src/printing/queueService.js` — novo; versão 0.1.0
- `backend/tests/orders.test.js` — modificado; versão 0.1.5
- `backend/tests/printQueue.test.js` — novo; versão 0.1.0

Históricos excedentes preservados integralmente:
- `backend/integration/lab27.js`: * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
- `CHANGELOG.md`: @history 2026-12-27 | 1.0.43 | Matheus Rodrigues | FIX | Integrated QA correction / Correção do QA integrado
- `FILE_REGISTRY.md`: @history 2026-12-27 | 1.3.44 | Matheus Rodrigues | FIX | Integrated QA correction / Correção do QA integrado
- `ROADMAP.md`: @history 2026-12-27 | 1.0.43 | Matheus Rodrigues | FIX | Integrated QA correction / Correção do QA integrado
- `backend/README.md`: @history 2026-12-27 | 1.19.36 | Matheus Rodrigues | FIX | Integrated QA correction / Correção do QA integrado


## 39 — Fila persistente de impressão (28/12/2026) — candidata

Base autorizada: HEAD `c003eca424e9fe5823858abac3bc4f65de76531a` reportado limpo; 407 caminhos reconstruídos dos ZIPs Base_38 + Templates_ESCPOS + Cabecalhos_Ampliados e comparados byte a byte. Preflight obrigatório de Git e hashes no aplicador. Etapa 38 homologada (12/12 físico, 73/73 local) e commitada; renderer 0.1.4, fixtures e BIN inalterados. Versão de software 0.21.0, alvo 0.22.0 não lançado.

Regra aprovada: pedido novo gera produção e cliente; alteração e cancelamento geram apenas produção; vias cliente desses eventos e reimpressão são manuais/autorizadas, implementação da ação futura na 42. Nenhuma tarefa histórica sem `printOutbox` novo é criada. `printIntent` legado permanece compatível e não indica envio. Nenhuma alteração de preço, caixa, permissão, certificado, frontend ou transporte.

Persistência: `orders_v1.printOutbox` recebe snapshot do evento no mesmo insert/CAS do pedido. A confirmação mantém número atribuído na gravação; alterações guardam antes/depois, revisão e motivo. `print_jobs_v1` usa identidade composta por empresa/unidade/laboratório/pedido/evento/revisão/via e hash da carga; inserção idempotente, maioria e journal; remover intenção somente após todas as vias verificadas. `$push` de evento e `$pull` de conciliação independentes não ressuscitam intenção antiga. O evento integral fica no servidor; projeções da estação não revelam valores na produção nem código na via cliente. Quantidade de acréscimos no snapshot segue contrato do domínio (por unidade); adaptador/renderização de pedido real e configurações da empresa serão tratados na integração 41. Sem alteração dos templates.

Estados internos: `pending`, `reserved`, `sending`, `accepted`, `failed`, `uncertain`, `cancelled`. Reserva atômica de 30s, token por tentativa; FIFO entre tarefas já materializadas e elegíveis, sem garantia de ordem física entre estações. Expiração de reserva antes de envio retorna a pendente (máximo 10 reservas, depois falha); expiração após início do envio fica incerta. Aceite de transporte não prova papel impresso. Cancelar apenas pendente, motivo obrigatório. Não repetir automaticamente falha/incerteza; não prometer exatamente uma vez física. Histórico por tarefa. Sem rota HTTP, sem estação/assinatura, sem impressão automática; serviço interno requer verificador explícito (não concede direitos), somente alpha/unidade `lab_...` e banco `foodmanager_test_alpha`. Conciliação e recuperação invocadas explicitamente pelo harness Node de QA; ligar worker/disparo e adaptador ao fluxo operacional na 41 após estação 40. Resolver autorização real, identidade e revogação na 40, falhas manuais e confirmação de saída na 42, ordem de eventos em transporte e equipamento na 41/66. Sem migração comercial ou alteração de dados reais. Limites de lote: 25 pedidos, até 25 eventos por pedido por chamada, recuperação 50 por estado; reexecutar conciliação em ciclo futuro. Falhas não removem intenção não conciliada.

QA de engenharia Node 22.16.0: `npm run test:printing:queue` 88/88 (73 regressões + 15 novos), `npm run check` aprovado. Primeira falha no dublê de contrato ao passar `structuredClone` a map, corrigida; teste concorrente adicional corrigido para acionar hook de menu do serviço financeiro e reexecutado. `npm run test:printing:mongodb` preparado (dois cenários HTTP/Mongo reais ampliados), execução nesta réplica bloqueada por ERR_MODULE_NOT_FOUND mongodb; não confundir dublê com banco real. Windows deverá executar as três verificações; sem nova impressão física se o renderer permanecer inalterado. Candidata ainda não aplicada, homologada nem commitada. Node 22.16.0 usado na engenharia; manifests recomendam Node 24 ou 26. Sem novo release.


## 38 — Cabeçalhos ampliados e espaçamento (28/12/2026)

Evidência fotográfica da revisão 0.1.3: três vias de produção com modalidades reconhecíveis, duas sacolas e faixa Delivery, ainda pequenas e com pouco espaçamento conforme avaliação do responsável. Revisão 0.1.4 aprovada para implementação: raster único por modalidade, 552 × 160 pontos, margem externa branca de 16 pontos em cima e embaixo, padding interno de 16 pontos mínimo em cima e embaixo, rótulos ampliados (alvo visual 2x; fonte rasterizada condensada), sacolas de 96 × 96 pontos preservando desenho anterior e texto VIAGEM ampliado 2x em ambos os eixos. Delivery: faixa preta de 552 × 128 pontos incluindo padding, texto branco, sem alterar densidade ou calor do equipamento. Preservar 46 colunas, conteúdo, preços, CP850 para o corpo, corte e eventos. QA de engenharia Node.js 22.16.0: 73/73 (22 de impressão e 51 regressões), zero falhas; validação física da candidata ainda pendente. Uso somente em laboratório; não implementa transporte automático, fiscal ou fila. Versão global 0.21.0, alvo 0.22.0 ainda não lançado. HEAD confirmado anteriormente 5a0df40.



Históricos excedentes preservados integralmente (limite de sete no cabeçalho):
- `FILE_REGISTRY.md`: @history 2026-12-27 | 1.3.43 | Matheus Rodrigues | FEAT | Persistent payments integration candidate / Candidata de integração financeira persistente
- `FILE_REGISTRY.md`: @history 2026-12-27 | 1.3.42 | Matheus Rodrigues | FEAT | Financial backend candidate / Candidata backend financeiro
- `FILE_REGISTRY.md`: @history 2026-12-27 | 1.3.41 | Matheus Rodrigues | FEAT | Unified QA, modality defaults and item customization / QA unificado, modalidades padrão e personalização
- `FILE_REGISTRY.md`: @history 2026-12-27 | 1.3.40 | Matheus Rodrigues | FIX | Order status and editor visual fidelity / Fidelidade visual de situações e edição
- `CHANGELOG.md`: @history 2026-12-27 | 1.0.42 | Matheus Rodrigues | FEAT | Persistent payments integration candidate / Candidata de integração financeira persistente
- `CHANGELOG.md`: @history 2026-12-27 | 1.0.41 | Matheus Rodrigues | FEAT | Financial backend candidate / Candidata backend financeiro
- `CHANGELOG.md`: @history 2026-12-27 | 1.0.40 | Matheus Rodrigues | FEAT | Unified QA, modality defaults and item customization / QA unificado, modalidades padrão e personalização
- `CHANGELOG.md`: @history 2026-12-27 | 1.0.39 | Matheus Rodrigues | FIX | Order status and editor visual fidelity / Fidelidade visual de situações e edição
- `ROADMAP.md`: @history 2026-12-27 | 1.0.42 | Matheus Rodrigues | FEAT | Persistent payments integration candidate / Candidata de integração financeira persistente
- `ROADMAP.md`: @history 2026-12-27 | 1.0.41 | Matheus Rodrigues | FEAT | Financial backend candidate / Candidata backend financeiro
- `ROADMAP.md`: @history 2026-12-27 | 1.0.40 | Matheus Rodrigues | FEAT | Unified QA, modality defaults and item customization / QA unificado, modalidades padrão e personalização
- `ROADMAP.md`: @history 2026-12-27 | 1.0.39 | Matheus Rodrigues | FIX | Order status and editor visual fidelity / Fidelidade visual de situações e edição
- `backend/README.md`: @history 2026-12-27 | 1.19.35 | Matheus Rodrigues | FEAT | Persistent payments integration candidate / Candidata de integração financeira persistente
- `backend/README.md`: @history 2026-12-27 | 1.19.34 | Matheus Rodrigues | FEAT | Financial backend candidate / Candidata backend financeiro
- `backend/README.md`: @history 2026-12-27 | 1.19.33 | Matheus Rodrigues | DOCS | Integrated orders candidate / Candidata integrada de Pedidos
- `backend/README.md`: @history 2026-12-27 | 1.19.32 | Matheus Rodrigues | DOCS | Orders backend candidate / Candidata backend de Pedidos

## 38 — Cabeçalhos de modalidade e largura final (28/12/2026)

Responsável aprovou fisicamente as duas vias Salão com 46 colunas após ajuste manual; demais modelos não integralmente homologados. Viagem apresentou ícones pequenos/deslocados. Novo padrão aprovado: SALÃO em altura dupla; VIAGEM em raster monocromático único com duas sacolas laterais ampliadas e texto central alongado; DELIVERY em altura dupla e inversão com faixa de 46 células. Preservar 46 colunas, CP850, corte e conteúdo. Candidata escpos.js / printing.test.js 0.1.3; testes de largura e cabeçalho, validação física ainda pendente. Configuração de margens por interface adiada; emissão fiscal fora do escopo. Nenhuma dependência de fonte em execução, alteração de dados ou integração de transporte. HEAD anterior 5a0df40, software 0.21.0, alvo 0.22.0 não lançado.

## 38 — Recalibração de largura (28/12/2026)

Duas vias de Salão da candidata 0.1.1 impressas e fotografadas; funcionamento relatado, divisórias ainda curtas. Preferência pela fonte alongada mantida. Autorizada nova correção: 48 colunas em fonte A, espaçamento adicional explícito zero, largura nominal de 576 pontos (72 mm) conforme especificação i9 Full 2, sujeita à prova física. Mesma altura, negrito, corte, conteúdo e contratos. Valores alinhados à coluna 48. Preservar margens físicas não imprimíveis; verificar quebra de linha e alinhamento nas duas vias antes das outras dez. Sem alteração em transporte, dados, fiscal ou pagamentos. Versões escpos.js e printing.test.js 0.1.2; 407 caminhos, seis arquivos modificados, nenhum novo/excluído/renomeado. Software 0.21.0, alvo 0.22.0 não lançado. HEAD confirmado anteriormente 5a0df40; validação local, commit e homologação definitiva pendentes.


## 38 — Ajuste físico de tipografia e largura (28/12/2026)

Após duas impressões RAW de Salão, fonte alongada aprovada como preferência; divisórias curtas e negrito a reforçar. Candidata: 42 colunas (antes 32), altura preservada, comando ESC G de reforço adicional (efeito depende da impressora), alinhamento de preços na mesma largura. Margens físicas e ausência de quebra indevida a confirmar nas duas vias antes das outras dez. Nenhuma mudança financeira, fiscal ou de transporte. Versões escpos.js e printing.test.js 0.1.1. QA físico pendente; sem commit.

## 38 — Candidata de templates ESC/POS (28/12/2026)

Base recebida por ZIP Git com comentário `5a0df4006cce4e1793c4660241ffad991f13b388`, 403 arquivos, CRC íntegro. Aceite visual informado em 28/12; candidata de renderização ESC/POS **isolada e não fiscal**, sem transporte, autorização comercial, banco, fila, QZ, certificado, emissão fiscal ou integração com pedidos. Seis vias originais e seis variantes de alteração/cancelamento/reimpressão de laboratório; gatilhos, permissão e conteúdo de eventos definitivos ainda sujeitos a validação. CP850, fonte A, 32 colunas conservadoras, altura dupla nos itens de produção, negrito, alimentação antes/depois e corte parcial conforme PoC; ícone de sacola raster novo separado do rótulo e faixa invertida Delivery. Dados fictícios, marca obrigatória de teste. O layout de texto ESC/POS não é pixel a pixel igual ao HTML. A largura, alimentação, corte, contraste e ícones exigem prova física. Acréscimos no contrato normalizado são quantidades totais da linha; no domínio PDV são por unidade, portanto futuro adaptador deve multiplicar pela quantidade de itens e validar snapshots e centavos. O exemplo HTML de 1 acréscimo em 2 produtos não pode ser convertido diretamente de um lote homogêneo do PDV; preservar a separação real de lotes. Alterações exigem deltas fornecidos, não inferidos; não repetem produção completa. Reimpressão marcada e motivo obrigatório. Não substituir os BIN/PRN históricos. Versão global continua 0.21.0; 0.22.0 não lançada. Pendências: homologação física, integração/autorização e regras de eventos 39–42, consulta fiscal ao contador/proprietário e todos os gates comerciais.

Inventário incremental: 403 → 407 arquivos. Quatro novos (0.1.0) e quatro Markdown modificados, nenhum excluído/renomeado.

- `backend/src/printing/escpos.js` — 0.1.0
- `backend/integration/printingFixtures.js` — 0.1.0
- `backend/integration/generatePrintingSamples.js` — 0.1.0
- `backend/tests/printing.test.js` — 0.1.0

Históricos excedentes preservados:
- `CHANGELOG.md`: @history 2026-12-27 | 1.0.38 | Matheus Rodrigues | FEAT | Edit confirmed orders within Orders / Editar pedidos confirmados na Central de Pedidos
- `ROADMAP.md`: @history 2026-12-27 | 1.0.38 | Matheus Rodrigues | FEAT | Edit confirmed orders within Orders / Editar pedidos confirmados na Central de Pedidos
- `backend/README.md`: @history 2026-12-24 | 1.19.31 | Matheus Rodrigues | DOCS | Stable cart feedback R73 / Retorno estável do carrinho R73
- `FILE_REGISTRY.md`: @history 2026-12-27 | 1.3.39 | Matheus Rodrigues | FEAT | Edit confirmed orders within Orders / Editar pedidos confirmados na Central de Pedidos


## 37.5 — Correções operacionais após homologação (27/12/2026)

Base `e8cb99380e0ceeb952dbb81f943858fda8c38dd1` + candidata 37.5 + correção QA, sem commit da integração. Evidência manual informada por Matheus: 27/38 itens do roteiro original, rodadas 1–4 completas; cancelamento não respondeu, rodadas 5–6 pendentes. A correção anterior possibilitou abrir o laboratório conforme a homologação relatada; não foi fornecida a saída final das duas suítes automatizadas reexecutadas após aquela correção. Preservar evidências anteriores. Prévia HTML e lógica aprovadas, com inclusão direta e personalização opcional aprovadas e atalho nas ações do pedido solicitado.

Implementação candidata: mini catálogo independente com busca por nome/código, ordenação alfabética/código e disponibilidade real; PC adiciona pelo card, tablet pelo +, lápis abre personalização opcional. Mantém o catálogo aberto para inclusões sucessivas, perfil QA explícito independente de largura, rascunho e conferência no servidor antes de salvar. Atalho Adicionar produto e Cancelar pedido nas ações/detalhes abertos pelos três pontos; remoção de item permanece na edição. Diálogo de personalização compacto e margens de diálogos filhos não afetadas pelo CSS do editor. Cancelamento em diálogo independente sem `window.confirm`; justificativa e aviso do valor recebido a devolver, sem devolução automática. Confirmado o uso anterior de confirmação nativa como hipótese da falha manual, não causa reproduzida. Identificada também ausência do indicador de direito de cancelamento na projeção de lista; agora o servidor utiliza a mesma regra de direito por estágio e recebimento histórico. Sem nova permissão, alteração de regras financeiras, coleção, migração ou produção. Mantidas validação de revisão, idempotência, auditoria, histórico e operação de devolução separada.

QA nesta candidata: 218/218 testes direcionados (dois novos de projeção/direito), `npm run check` e sintaxe JSX aprovados. Layout de HTML representativo com CSS real testado no Chromium em seis resoluções, não é execução do React. HTTP/MongoDB e Playwright não iniciaram no ambiente de engenharia por falta de dependências; validar no Windows. Roteiro revisado: retomar cancelamento sem e com recebimento, devoluções, regressão focal de edição/mini catálogo PC/tablet; rodada 6 é conferência dos recebimentos, devoluções, persistência e Compass, sem fechar caixa. Fechamento permanece 48–50; aprovação final, commit, versão 0.22.0, homologação no tablet físico e consolidação das Fontes pendentes.

### Inventário da correção operacional 37.5

| Caminho | Versão anterior → nova |
|---|---|
| `CHANGELOG.md` | 1.0.43 → 1.0.44 |
| `FILE_REGISTRY.md` | 1.3.44 → 1.3.45 |
| `ROADMAP.md` | 1.0.43 → 1.0.44 |
| `backend/README.md` | 1.19.36 → 1.19.37 |
| `backend/integration/paymentsIntegratedUi.test.js` | 0.1.1 → 0.1.2 |
| `backend/src/orders/model.js` | 0.1.3 → 0.1.4 |
| `backend/src/payments/model.js` | 0.1.1 → 0.1.2 |
| `backend/tests/orders.test.js` | 0.1.3 → 0.1.4 |
| `frontend/src/features/cash/CashIntegrated.jsx` | 0.1.5 → 0.1.6 |
| `frontend/src/features/orders/OrdersCenter.jsx` | 0.1.8 → 0.1.9 |
| `frontend/src/features/orders/ordersApi.js` | 0.1.1 → 0.1.2 |
| `frontend/src/features/payments/IntegratedOrderEdit.jsx` | 0.1.0 → 0.1.1 |
| `frontend/src/features/payments/PaymentsIntegrated.jsx` | 0.1.0 → 0.1.1 |
| `frontend/src/features/payments/paymentsQa.css` | 0.1.3 → 0.1.4 |
| `frontend/src/features/pdv/PdvCartPresentation.jsx` | 0.1.0 → 0.1.1 |
| `frontend/tests/paymentsIntegrated.test.mjs` | 0.1.0 → 0.1.1 |

### Histórico de cabeçalhos arquivado

`frontend/src/features/orders/OrdersCenter.jsx`

- * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FIX | Distinct view hierarchy / Hierarquia distinta de visualizações
- * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | INIT | Orders UI / Interface de Pedidos

`CHANGELOG.md`

- @history 2026-12-27 | 1.0.37 | Matheus Rodrigues | DOCS | Payments UI lab / Frontend de Pagamentos no laboratório

`ROADMAP.md`

- @history 2026-12-27 | 1.0.37 | Matheus Rodrigues | DOCS | Payments UI lab / Frontend de Pagamentos no laboratório

`backend/README.md`

- @history 2026-12-24 | 1.19.30 | Matheus Rodrigues | DOCS | Integrated cart R72 / Carrinho integrado R72

`FILE_REGISTRY.md`

- @history 2026-12-27 | 1.3.38 | Matheus Rodrigues | DOCS | Payments UI lab / Frontend de Pagamentos no laboratório

## 37.5 — Correção do QA integrado (27/12/2026)

Base: `e8cb99380e0ceeb952dbb81f943858fda8c38dd1` + candidata 37.5 aplicada, ainda sem commit. Evidência local enviada pelo responsável: 216/216 testes direcionados, 2/2 HTTP/MongoDB, build Vite aprovado; Playwright 0/1 após recebimento, correção e recuperação, por projeção `inspectOrders` sem `receivedCents` e `ledger` (esperado 1400, recebido undefined). Laboratório falhou em “Abrir sessões autenticadas”; causa exata ainda não confirmada. Avisos de tamanho do bundle e outDir não impediram o build.

Correção restrita ao QA: incluir ambos os campos na inspeção já limitada à unidade sintética; preservar e reforçar as asserções do histórico persistido; localizar Pedidos no cabeçalho `.pdv-header` como na suíte que chegou à conferência financeira; distinguir fases de inicialização sem divulgar mensagens sensíveis; imprimir filtro exato da unidade sintética no Compass (`foodmanager_test_alpha`, `orders_v1`). Sem alteração do frontend comercial, APIs, regras financeiras, dependências ou produção. Reexecutar `npm run test:payments:mongodb` e `npm run test:payments:integrated:ui`, depois `npm run lab:qa:payments:integrated`. Homologação manual e commit ainda pendentes. Não alterar documentos via Compass. Encerrar com Ctrl+C limpa somente dados sintéticos da execução.

### Inventário da correção 37.5

| Caminho | Versão anterior → nova |
|---|---|
| `CHANGELOG.md` | 1.0.42 → 1.0.43 |
| `ROADMAP.md` | 1.0.42 → 1.0.43 |
| `FILE_REGISTRY.md` | 1.3.43 → 1.3.44 |
| `backend/README.md` | 1.19.35 → 1.19.36 |
| `backend/integration/lab27.js` | 0.19.6 → 0.19.7 |
| `backend/integration/ordersIntegratedLab.js` | 0.1.1 → 0.1.2 |
| `backend/integration/orders.test.js` | 0.1.2 → 0.1.3 |
| `backend/integration/paymentsIntegratedUi.test.js` | 0.1.0 → 0.1.1 |

### Histórico de cabeçalhos arquivado nesta correção

`backend/integration/lab27.js`

- @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas

`CHANGELOG.md`

- @history 2026-12-27 | 1.0.36 | Matheus Rodrigues | DOCS | Integrated orders candidate / Candidata integrada de Pedidos
- @history 2026-12-27 | 1.0.35 | Matheus Rodrigues | DOCS | Orders backend candidate / Candidata backend de Pedidos
- @history 2026-12-27 | 1.0.34 | Matheus Rodrigues | FIX | Orders filter UX / Usabilidade dos filtros de Pedidos
- @history 2026-12-27 | 1.0.33 | Matheus Rodrigues | FIX | Orders responsive fidelity / Fidelidade responsiva de Pedidos
- @history 2026-12-27 | 1.0.32 | Matheus Rodrigues | DOCS | Orders UI lab / Frontend de Pedidos no laboratório
- @history 2026-12-27 | 1.0.31 | Matheus Rodrigues | DOCS | Integrated cart QA R74 / QA integrado do carrinho R74
- @history 2026-12-24 | 1.0.30 | Matheus Rodrigues | DOCS | Stable cart feedback R73 / Retorno estável do carrinho R73

`ROADMAP.md`

- @history 2026-12-27 | 1.0.36 | Matheus Rodrigues | DOCS | Integrated orders candidate / Candidata integrada de Pedidos
- @history 2026-12-27 | 1.0.35 | Matheus Rodrigues | DOCS | Orders backend candidate / Candidata backend de Pedidos
- @history 2026-12-27 | 1.0.34 | Matheus Rodrigues | FIX | Orders filter UX / Usabilidade dos filtros de Pedidos
- @history 2026-12-27 | 1.0.33 | Matheus Rodrigues | FIX | Orders responsive fidelity / Fidelidade responsiva de Pedidos
- @history 2026-12-27 | 1.0.32 | Matheus Rodrigues | DOCS | Orders UI lab / Frontend de Pedidos no laboratório
- @history 2026-12-27 | 1.0.31 | Matheus Rodrigues | DOCS | Integrated cart QA R74 / QA integrado do carrinho R74
- @history 2026-12-24 | 1.0.30 | Matheus Rodrigues | DOCS | Stable cart feedback R73 / Retorno estável do carrinho R73

`FILE_REGISTRY.md`

- @history 2026-12-27 | 1.3.37 | Matheus Rodrigues | DOCS | Integrated orders candidate / Candidata integrada de Pedidos
- @history 2026-12-27 | 1.3.36 | Matheus Rodrigues | DOCS | Orders backend candidate / Candidata backend de Pedidos
- @history 2026-12-27 | 1.3.35 | Matheus Rodrigues | FIX | Orders filter UX / Usabilidade dos filtros de Pedidos
- @history 2026-12-27 | 1.3.34 | Matheus Rodrigues | FIX | Orders responsive fidelity / Fidelidade responsiva de Pedidos
- @history 2026-12-27 | 1.3.33 | Matheus Rodrigues | DOCS | Orders UI lab / Frontend de Pedidos no laboratório
- @history 2026-12-27 | 1.3.32 | Matheus Rodrigues | DOCS | Integrated cart QA R74 / QA integrado do carrinho R74
- @history 2026-12-24 | 1.3.31 | Matheus Rodrigues | DOCS | Stable cart feedback R73 / Retorno estável do carrinho R73

`backend/README.md`

- @history 2026-12-24 | 1.19.29 | Matheus Rodrigues | DOCS | HTTP QA stabilization R70 / Estabilização QA HTTP R70
- @history 2026-12-24 | 1.19.28 | Matheus Rodrigues | DOCS | Authoritative volatile cart R69 / Carrinho temporário autoritativo R69
- @history 2026-12-24 | 1.19.27 | Matheus Rodrigues | DOCS | Focused QA and integrated locator correction / QA direcionado e correção do seletor integrado

## 37.5 — Integração financeira persistente (candidata)

**27/12/2026 — FoodManager 0.21.0.** Implementação autorizada por Matheus Rodrigues. Base confirmada pelo responsável: `e8cb99380e0ceeb952dbb81f943858fda8c38dd1`, árvore limpa, referências locais alinhadas; 37.4 aprovada em Windows com 95/95 testes direcionados e 2/2 HTTP/MongoDB. Reconstrução por pacotes: 398 caminhos conferidos contra hashes da entrega anterior; correspondência com o repositório local deve ser confirmada pelo preflight, sem consulta remota.

- Integração do laboratório persistente: confirmação normal ou confirmação e abertura do recebimento do mesmo pedido, leitura e operações financeiras autorizadas no servidor, métodos e terminais cadastrados, saldo parcial/misto, troco, correção, desconto/cortesia, cancelamento, devolução registrada e histórico. Pedidos e Caixa utilizam o mesmo backend sintético. Sem ativação em produção nem cobrança real. A confirmação e o recebimento são operações distintas: se o recebimento falhar, o pedido confirmado permanece recuperável.
- Edição: prévia autoritativa sem mutação via `POST /api/v1/orders/:id/financial/preview`; corpo da operação `edit`, resposta `revision`, `menuRevision`, `subtotalCents`, `totalCents`, `balanceCents`; gravação aceita `expectedMenuRevision` opcional para compatibilidade, cliente integrado exige a revisão da prévia. Confere novamente o catálogo antes da gravação. Um lote existente personalizado por operação; salvar e reabrir para outras personalizações. Preços históricos, pagamentos e justificativas preservados. Cancelamento com devolução pendente segue ativo; regularizado integra Histórico.
- Recuperação: identificador e corpo exato de operação mantidos em memória até confirmação; consultar o recibo durável do próprio ator, reenvio explícito da mesma operação quando necessário, nunca repetir automaticamente. Se o navegador for encerrado, conferir histórico e saldo antes de nova operação; não persistir dados financeiros no navegador. Sincronização por consulta periódica; falhas ou revisões divergentes bloqueiam mutação até reconfirmação.
- Preferências: PC inicialmente Salão/Viagem, tablet Delivery; filtros combináveis, indicadores e alertas conforme seleção, restauração do padrão. Identificação por contexto explícito do laboratório simulado ou acesso ao gateway HTTPS, não resolução. Configuração definitiva por dispositivo autorizado adiada. Delivery ainda não confirma sem a etapa de taxa/endereço; para QA cruzado, habilitar Salão/Viagem no tablet.
- Caixa: prévia autorizada, atualização manual, limite de 1.000 pedidos, sem fechamento ou conciliação bancária. Proteção concorrente do fechamento permanece obrigatória; desconto do gerente sem limite configurado continua bloqueado. Impressão somente intenções persistentes; nenhuma impressão física nesta etapa.
- QA de engenharia: `npm run test:payments:integrated` 216/216, Node 22.16.0, testes de domínio com dublês, validação de contratos, regressões e gateway; `npm run check` e análise sintática JSX aprovadas. Falha inicial de teste de extração de efeito do Caixa corrigida pela organização do componente. `test:payments:mongodb` e `test:payments:integrated:ui` tentados, interrompidos antes dos cenários por dependências ausentes (`mongodb`, `playwright`). Build React e testes de navegador/HTTP nesta candidata ainda não executados com sucesso. Nenhum aceite local, commit ou homologação 37.5 inferidos.
- Próximo passo: aplicar, executar QA automatizado, laboratório manual em duas sessões, validar critérios e registrar evidências, commit; depois consolidar versão 0.22.0 e iniciar Impressão. Preservar pendências de 36.3 e validação em tablet físico com certificado confiável. Meta 100% do escopo principal; melhorias complementares podem ser adiadas. Apresentação 04/01/2027, não implantação.


### Inventário incremental 37.5

| Caminho | Versão / situação |
|---|---|
| `CHANGELOG.md` | 1.0.42 — modificado |
| `FILE_REGISTRY.md` | 1.3.43 — modificado |
| `ROADMAP.md` | 1.0.42 — modificado |
| `backend/README.md` | 1.19.35 — modificado |
| `backend/integration/orders.test.js` | 0.1.2 — modificado |
| `backend/integration/ordersGateway.js` | 0.1.1 — modificado |
| `backend/integration/ordersGateway.test.js` | 0.1.1 — modificado |
| `backend/integration/ordersIntegratedLab.js` | 0.1.1 — modificado |
| `backend/integration/ordersIntegratedUi.test.js` | 0.1.1 — modificado |
| `backend/integration/paymentsIntegratedUi.test.js` | 0.1.0 — novo |
| `backend/package.json` | 0.21.0 (scripts) — modificado |
| `backend/src/orders/model.js` | 0.1.3 — modificado |
| `backend/src/orders/routes.js` | 0.1.3 — modificado |
| `backend/src/payments/model.js` | 0.1.1 — modificado |
| `backend/src/payments/service.js` | 0.1.1 — modificado |
| `backend/src/pdv/model.js` | 0.1.1 — modificado |
| `backend/tests/orders.test.js` | 0.1.3 — modificado |
| `frontend/src/features/cash/CashIntegrated.jsx` | 0.1.5 — modificado |
| `frontend/src/features/cash/CashPresentation.jsx` | 0.2.1 — modificado |
| `frontend/src/features/orders/OrdersCenter.jsx` | 0.1.8 — modificado |
| `frontend/src/features/orders/ordersApi.js` | 0.1.1 — modificado |
| `frontend/src/features/orders/useOrdersIntegration.js` | 0.1.1 — modificado |
| `frontend/src/features/payments/IntegratedOrderEdit.jsx` | 0.1.0 — novo |
| `frontend/src/features/payments/PaymentsIntegrated.jsx` | 0.1.0 — novo |
| `frontend/src/features/payments/paymentsApi.js` | 0.1.0 — novo |
| `frontend/src/features/pdv/PdvIntegrated.jsx` | 0.2.3 — modificado |
| `frontend/src/features/pdv/cartApi.js` | 0.1.1 — modificado |
| `frontend/src/features/pdv/previewModel.js` | 0.1.5 — modificado |
| `frontend/src/features/products/productDisplay.js` | 0.2.1 — modificado |
| `frontend/tests/paymentsIntegrated.test.mjs` | 0.1.0 — novo |

## 37.4 — Backend financeiro

**27/12/2026 — 37.4 — candidata de backend financeiro, FoodManager 0.21.0.** Autorização expressa de Matheus Rodrigues. Base relatada: `a0e7aad0543db5ebf5a04e878a445c0b35ea0a86`, árvore limpa, referências remotas locais alinhadas (sem consulta remota). Reconstrução dos 395 caminhos por pacotes e hashes; reconstituição das duas correções locais de seletores Playwright. Preflight local obrigatório. A 37.3 foi aplicada, aprovada visualmente e commitada pelo responsável: 19 testes de modelo + 1 React/Playwright, build 609 ms; erros de localização de Maquininha e Produto corrigidos antes do aceite.

- Operações financeiras atômicas no documento `orders_v1`, com CAS da revisão, histórico e recibo idempotente no mesmo write; auditoria persistente recuperável. Valores em centavos calculados no servidor. Correção acrescenta evento sem substituir recebimento original. Devolução apenas registra operação externa já realizada e confirmada; não faz Pix nem estorno em adquirente. Modalidades e maquininhas vêm dos catálogos reais da unidade, sem defaults fictícios.
- Recepção: regra 54 substituída parcialmente conforme aprovação de 27/12/2026; corrigir classificação com caixa aberto, motivo, mesmo valor, registro anterior preservado. Direitos Pix e misto independentes. Proprietário e gestor mantêm direitos exclusivos de estorno, cortesia, descontos sem teto adicional e cancelamentos de pedidos pagos/prontos; gerente sem limite de desconto configurado continua bloqueado. Sem concessão implícita de direitos críticos.
- Edição usa comandos do carrinho em cópia isolada dos lotes do pedido; não altera rascunhos, conserva preços históricos e recebe novos preços do catálogo. Acréscimos e personalização de parte das unidades suportados no domínio; interface de divisão de unidades fica pendente. Motivo, estados financeiros e histórico preservados. Intenções de alteração/cancelamento não imprimem fisicamente. Cancelado com devolução pendente continua ativo; cancelado regularizado tem saldo zero e deve ser exibido como regularizado na futura integração, não como venda paga.
- Caixa: prévia de recebimentos por meio/equipamento, líquida de devoluções, com um pedido contado uma vez. Limite preventivo de 1.000 pedidos por consulta desta prévia; falhar sem total parcial acima do limite. Não é snapshot de fechamento, nem liquidação bancária. Fechamento concorrente com confirmação/recebimento, ajustes pós-fechamento e conciliação são requisitos futuros obrigatórios. Nenhuma integração financeira real nem operação comercial foi habilitada.
- QA de engenharia: Node 22.16.0 (projeto suporta 24/26), `npm run test:payments` 95/95, sendo 14 cenários novos e 81 regressões, com dublê de contrato Mongo nos testes de Pedidos. `npm run test:payments:mongodb` preparado para duas suítes/cenários HTTP, mas execução local interrompida antes dos casos por ausência de `mongodb`. Validação no Windows obrigatória antes de commit. Sem build React novo: frontend intacto. Sem alteração de versão ou dependências. Não implica homologação em produção.
- Próximos passos: aplicar, executar QA, confirmar commit 37.4; autorizar 37.5 para adaptar React, sincronização, rótulos financeiros, configuração de métodos e terminais, comunicação, recuperação de confirmação e integração Caixa. Registrar evidências da 36.3 ainda pendentes e validar tablet HTTPS. Meta: 100% do escopo principal, melhorias complementares podem ser adiadas; demonstração 04/01/2027 não equivale a produção.

| Caminho | Anterior | Nova versão | Situação |
|---|---|---|---|
| `backend/integration/orders.test.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `backend/src/auth/permissions.js` | 0.23.1 | 0.23.2 | Modificado · Matheus Rodrigues |
| `backend/src/cash/routes.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `backend/src/catalogs/jobRights.js` | 0.21.1 | 0.21.2 | Modificado · Matheus Rodrigues |
| `backend/src/core/audit/sanitizer.js` | 0.24.1 | 0.24.2 | Modificado · Matheus Rodrigues |
| `backend/src/orders/model.js` | 0.1.1 | 0.1.2 | Modificado · Matheus Rodrigues |
| `backend/src/orders/repository.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `backend/src/orders/routes.js` | 0.1.1 | 0.1.2 | Modificado · Matheus Rodrigues |
| `backend/tests/orders.test.js` | 0.1.1 | 0.1.2 | Modificado · Matheus Rodrigues |
| `backend/src/payments/model.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/src/payments/service.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/src/payments/summary.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/package.json` | 0.21.0 | 0.21.0 | Modificado · Matheus Rodrigues |


## 37.3 — Consolidação do laboratório visual e edição de itens

**27/12/2026 · FoodManager 0.21.0.** Matheus Rodrigues aprovou preferências iniciais por dispositivo e a edição completa dentro de Pedidos. O laboratório visual abre o PDV diretamente, com Central de Pedidos e Pagamentos disponíveis, sem fragmento obrigatório na URL. Os cenários legados são reservados às regressões automatizadas; o laboratório persistente 36.3 não é modificado. Computador: Salão e Viagem selecionados; tablet: Delivery. Seleção múltipla reversível, contadores e avisos simulados conforme seleção, restauração do padrão do perfil e preservação ao redimensionar. Preferência de visualização, não permissão; o cadastro administrativo definitivo de dispositivos foi adiado. No laboratório, o perfil é explícito na entrada do PC/tablet e no controle simulado, sem inferência por largura/IP.

Editor mantém duas colunas quando há espaço, cabeçalho e ações fixos, conteúdo central rolável. Reutiliza a personalização do PDV para alterar acréscimos, retiradas e observações de itens existentes e novos; nesta candidata personaliza todas as unidades da linha (divisão de uma linha existente em subgrupos fica pendente). Quantidade, snapshots, recebimentos e rascunhos protegidos; alterações locais exigem motivo e não executam cobrança, impressão ou devolução real. Backend financeiro e integração permanecem pendentes.

**Evidências:** 110 testes de modelo/regressão aprovados; sintaxe JSX e JS dos arquivos técnicos conferida; Chromium com HTML representativo e CSS real em oito resoluções, sem overflow horizontal nos cenários, 20 combinações de cores. Suíte React/Playwright não iniciou por dependência ausente; build, aceite no Windows e tablet, commit e integração pendentes. Preservar pendências de QA da etapa 36.3.

| Caminho | Alteração |
|---|---|
| `backend/integration/ordersUi.test.js` | QA unificado / filtros / edição ou teste |
| `backend/integration/paymentsUi.test.js` | QA unificado / filtros / edição ou teste |
| `backend/integration/pdvPreviewUi.test.js` | QA unificado / filtros / edição ou teste |
| `backend/integration/pdvTabletUi.test.js` | QA unificado / filtros / edição ou teste |
| `frontend/src/features/orders/OrdersCenter.jsx` | QA unificado / filtros / edição ou teste |
| `frontend/src/features/orders/OrdersQaEdit.jsx` | QA unificado / filtros / edição ou teste |
| `frontend/src/features/orders/ordersQaModel.js` | QA unificado / filtros / edição ou teste |
| `frontend/src/features/orders/ordersView.js` | QA unificado / filtros / edição ou teste |
| `frontend/src/features/payments/paymentsQa.css` | QA unificado / filtros / edição ou teste |
| `frontend/src/features/payments/paymentsQaModel.js` | QA unificado / filtros / edição ou teste |
| `frontend/src/features/pdv/PdvPresentation.jsx` | QA unificado / filtros / edição ou teste |
| `frontend/src/features/pdv/PdvPreview.jsx` | QA unificado / filtros / edição ou teste |
| `frontend/src/features/pdv/previewModel.js` | QA unificado / filtros / edição ou teste |
| `frontend/src/pdvTablet.jsx` | QA unificado / filtros / edição ou teste |
| `frontend/tests/paymentsQa.test.mjs` | QA unificado / filtros / edição ou teste |



## 37.3 — Ajuste visual de situações e editor de pedidos

**27/12/2026 · FoodManager 0.21.0.** Autorização de Matheus Rodrigues para alinhar os detalhes de Pedidos e o editor à prévia aprovada. Candidata incremental sobre os 395 caminhos da 37.3 com edição já aplicada e ainda sem commit, HEAD `58ce538b8777e51cf4d8b7fbe045c4c631d410d5`. Não altera modelo, API, permissões, valores, persistência nem grade, filtros ou regras de atendimento. Nos detalhes, situação operacional com texto e cor próprios, independente do pagamento; pagamento parcial em âmbar e devolução pendente em vermelho, inclusive com estilos gerais de botão. No editor financeiro do laboratório `#pagamentos`, cabeçalho contextual, itens e resumo em duas colunas quando há espaço (acima de 720 px), uma coluna em largura menor, controles de quantidade/remover e rodapé, saldo e justificativa destacados. A simulação continua sem movimentação financeira; edição de pedidos persistentes segue bloqueada até a integração. Personalização de novos itens e demais pendências anteriores permanecem abertas.

**Evidências da candidata:** 103/103 testes de modelo/regressão direcionados (Pagamentos, Pedidos, integração de Pedidos, PDV, carrinho e tablet); análise sintática de dois JSX e do teste de navegador; Chromium com estrutura HTML representativa e CSS real da candidata: 20 combinações de cores independentes e 8 resoluções de editor, sem transbordamento horizontal nos cenários. Teste React/Playwright não iniciou por dependência ausente. Build React, aceite no Windows e tablet e commit pendentes. A suíte de Pagamentos passa a verificar cores computadas e colunas do modal. Aplicação com preflight e backup; preservar evidências locais e pendências da etapa 36.3.

| Caminho | Versão | Alteração |
|---|---|---|
| `frontend/src/features/orders/OrdersCenter.jsx` | 0.1.6 | Situações independentes e detalhes |
| `frontend/src/features/orders/orders.css` | 0.1.3 | Cores dos indicadores |
| `frontend/src/features/orders/OrdersQaEdit.jsx` | 0.1.3 | Hierarquia do editor |
| `frontend/src/features/payments/paymentsQa.css` | 0.1.2 | Modal responsivo |
| `backend/integration/paymentsUi.test.js` | 0.1.2 | Verificação de cores e colunas |



## 37.3 — Complemento visual: edição de pedidos na Central de Pedidos

**27/12/2026 · FoodManager 0.21.0.** Matheus Rodrigues aprovou a substituição do fluxo de edição de pedido confirmado que navegava ao PDV pela janela própria dentro de Pedidos, conforme prévia `FoodManager_37_Pedidos_Previa_Edicao.html`. O PDV permanece responsável pelos rascunhos. A candidata parte dos 395 caminhos da etapa 37.3 aplicada e ainda sem commit (HEAD `58ce538b8777e51cf4d8b7fbe045c4c631d410d5`); preflight exige exclusivamente as alterações anteriores esperadas, verificando os hashes e backup. Sem acesso remoto.

No laboratório `#pagamentos`, a janela permite alterar quantidades, remover linhas, pesquisar e acrescentar produtos simples disponíveis, editar observação geral e justificar. Preserva identificador, numeração, situação, instante de confirmação, preços históricos e personalizações existentes, pagamentos, rascunhos, filtros e visualização. Recalcula subtotal, desconto existente, total, saldo a receber ou devolução pendente; não executa recebimento, devolução ou impressão. Alteração vazia, item indisponível (nova inclusão ou aumento), desconto incompatível, motivo ausente e operações não autorizadas são bloqueados. Preço não é editável; novos itens usam catálogo atual. Auditoria em memória inclui linhas e observação antes/depois. O modo antigo `#pedidos` também edita sem navegar ao PDV, mantendo seu escopo de quantidade. Personalização de novos itens (acréscimos/retiradas/observações individuais) continua pendente; as existentes são preservadas. Nenhuma API comercial ou persistência foi alterada; permissões e concorrência reais serão implementadas na etapa 37.4/37.5.

**Evidências:** 94/94 testes de modelo e regressão (15 do modelo de pagamentos, incluindo 3 novos; 79 demais); análise sintática dos quatro JSX modificados e dos testes JS. Teste Playwright iniciado, bloqueado por dependência ausente nesta cópia; QA de navegador, build React, aceite local e commit pendentes. Testes direcionados de navegador de Pagamentos e Pedidos incluem edição sem sair da central e regressões de layout. Persistem pendências 36.3 (evidências de QA automatizado e tablet integrado), limite de desconto do gerente e demais restrições registradas. A aprovação do HTML não substitui aceite React. Próximo: aplicar, conferir a edição no computador/tablet, executar QA e commit único do frontend 37.3.

| Caminho | Versão | Alteração |
|---|---|---|
| `frontend/src/features/orders/OrdersQaEdit.jsx` | 0.1.2 | Editor em diálogo próprio |
| `frontend/src/features/orders/OrdersCenter.jsx` | 0.1.5 | Navegação local de edição |
| `frontend/src/features/pdv/PdvPreview.jsx` | 0.1.18 | Mantém Central ativa |
| `frontend/src/features/payments/paymentsQaModel.js` | 0.1.1 | Resolução de itens e auditoria |
| `frontend/src/features/payments/PaymentsQaPanel.jsx` | 0.1.1 | Histórico detalhado |
| `frontend/src/features/payments/paymentsQa.css` | 0.1.1 | Layout responsivo da edição |
| `frontend/tests/paymentsQa.test.mjs` | 0.1.1 | Três novos cenários |
| `backend/integration/ordersUi.test.js` | 0.1.3 | Regressão da navegação |
| `backend/integration/paymentsUi.test.js` | 0.1.1 | Edição e responsividade |



## 37.3 — Pagamentos · frontend em laboratório (entrega candidata)

**27/12/2026 · FoodManager 0.21.0.** Autorização explícita de Matheus Rodrigues após aprovação das duas rodadas funcionais (16/16) e prévia HTML completa. HEAD local informado `58ce538b8777e51cf4d8b7fbe045c4c631d410d5`, árvore limpa; 36.3 commitado e laboratório integrado aceito pelo usuário; resultados finais das suítes 36.3 e tablet integrado HTTPS ainda não recebidos. Reconstrução dos 390 caminhos conferida com os hashes das entregas anteriores; aplicação local depende do preflight. Sem consulta remota.

**Decisões aprovadas 37.1:** (01) Confirmar pedido / Confirmar e receber; (02) pagamento antes ou depois do preparo; (03) receber pelo indicador; (04) painel compartilhado; (05) integral, parcial e misto; (06) cálculo simples de troco presencial, substituindo o adiamento de FM-04.05 somente quanto ao troco; divisão entre pessoas continua adiada; (07) conferência manual Pix; (08) identificação da maquininha. (09) edição auditada de pedidos confirmados; (10) diferenças depois do pagamento; (11) cancelamento por situação e perfil com motivo; (12) correção de classificação distinta de devolução efetiva; (13) descontos e cortesias autorizados, sem sobrescrita arbitrária de preço; (14) direitos financeiros por função; (15) Caixa e Financeiro sem duplicidade; (16) concorrência, idempotência e recuperação de falhas. Em 27/12, Matheus aprovou também a inclusão da recepção na ação 54 da Matriz: caixa aberto, motivo e histórico, sem alterar valor ou duplicar recebimento. Estorno/devolução continuam restritos a proprietário e gestor. Após aprovação do caixa, correção permanece restrita a proprietário/gestor. Fiado permanece bloqueado.

**Escopo entregue nesta candidata:** modo explícito `#pagamentos` no laboratório PDV autenticado e no laboratório estático tablet; mesmo carrinho e central, painel de recebimento, correção, desconto/cortesia, cancelamento e devolução simulados. Saldos em centavos, vínculos e auditoria em memória, permissões do cenário, motivos e conferências. Pagamento antecipado e posterior, cartão/terminal fictício, cálculo de troco e pagamento misto por registros sucessivos. A edição no QA altera quantidades dos itens existentes, não implementa catálogo completo de alterações. A operação financeira é isolada; a integração persistente 36.3, API, MongoDB, Caixa comercial e suas permissões não são modificados. Não utilizar dados reais. Os controles em memória não constituem autorização de servidor, nem persistência, segurança financeira real ou teste de concorrência real. A restauração de operações incertas é trabalho da integração financeira; o novo QA bloqueia mutações financeiras em cenários incertos/conflitantes. Sem execução de impressão, débito, transferência ou estorno real.

**Restrições provisórias:** gerente sem desconto até teto definido; correção de recebimento com devolução vinculada bloqueada; devolução em recebimento original e saldo devedor correspondente; Delivery apenas exemplo visual sem integração de taxa. A distinção entre autorização de cartão e liquidação permanece para a integração financeira. Preservar as pendências de fechamento concorrente, impressão e homologação.

**Evidências:** Node 22.16.0, 81/81 testes de modelo e regressões (12 novos, 69 anteriores); análise sintática dos cinco JSX pelo parser TypeScript e do teste JS. A suíte Playwright de recebimento e responsividade não iniciou nesta cópia (dependência Playwright ausente). Build React e QA de navegador no Windows, aceite da versão React no computador/tablet, aplicação e commit pendentes. Versão do produto permanece 0.21.0; 0.22.0 prevista após integração e validação. Próximo: validar frontend 37.3, commit exclusivo, planejar/autorizar backend 37.4, integrar 37.5 e consolidar as Fontes do projeto preservando histórico e evidências.

### Arquivos incrementais

| Caminho | Responsabilidade | Estado |
|---|---|---|
| `frontend/src/features/payments/paymentsQaModel.js` | Redutor financeiro fictício | Novo |
| `frontend/src/features/payments/PaymentsQaPanel.jsx` | Painel de recebimento e exceções | Novo |
| `frontend/src/features/payments/paymentsQa.css` | Estilos exclusivos | Novo |
| `frontend/src/features/pdv/PdvPreview.jsx` | Entrada QA e integração visual | Modificado |
| `frontend/src/pdvTablet.jsx` | Entrada estática QA | Modificado |
| `frontend/src/features/orders/OrdersCenter.jsx` | Indicador e ações condicionais | Modificado |
| `frontend/src/features/orders/OrdersQaEdit.jsx` | Edição e validação visual | Modificado |
| `frontend/src/features/orders/ordersView.js` | Indicador distingue devolução pendente | Modificado |
| `frontend/tests/paymentsQa.test.mjs` | Testes do modelo | Novo |
| `backend/integration/paymentsUi.test.js` | Teste React via Playwright | Novo |
| `CHANGELOG.md` | Histórico | Modificado |
| `ROADMAP.md` | Planejamento | Modificado |
| `FILE_REGISTRY.md` | Registro de arquivos | Modificado |



## 36.3 — Integração persistente PDV/Pedidos · entrega candidata

**27/12/2026 · FoodManager 0.21.0.** Autorização de Matheus Rodrigues após aceite 36.2: testes locais 14/14 e HTTP/MongoDB 1/1, HEAD confirmado por relatório Git `9aef5ddf5d5927865bbf8284624eed52146c216c`, árvore limpa e referências remotas locais alinhadas (sem consulta remota). Base reconstruída de 382 caminhos, confrontada com inventário e payload anteriores; equivalência no Windows depende do preflight do aplicador. A interface aprovada 36.1 e seu CSS permanecem preservados; não há alteração de dependências ou versão do produto.

**Candidata 36.3:** confirmação a partir de rascunho persistente temporário, preservação de outros rascunhos, observação geral opcional no pedido (contrato anterior aceito), valor autoritativo no servidor, consulta paginada completa e atualização por polling de 3 segundos enquanto navegador visível e conectado, sem consultas concorrentes, atualização imediata após confirmação/ação local. Conservar identidade da confirmação enquanto incerta; consultar recibo pelo UUID do rascunho, sem repetição automática de gravação. Ações operacionais por revisão e direitos recebidos da API; pagamento, edição de pedido confirmado, cancelamento, Delivery e impressão física bloqueados. Indicadores, relógio com referência do servidor, filtro, rolagem, layouts e preferência local de visualização/ordenação mantidos. Falhas e revogação não autorizam exibir dados não confirmados nem operar. WebSocket adiado; REST permanece autoridade.

**QA isolado:** build específico `qa-orders-integrated`; backend limita a empresa/unidade sintética e banco de testes; duas sessões Playwright em contextos independentes (proprietário/recepção) compartilham os mesmos pedidos. Dados persistem durante a execução do laboratório, inclusive reinício HTTP na suíte; encerramento normal limpa somente os dados sintéticos desta execução. O laboratório estático anterior continua separado. Tablet físico depende de certificado TLS confiável com SAN do IP privado e chave correspondente, ambos fora do repositório. Ponte HTTPS opcional limitada a dois IPs privados da mesma sub-rede, rotas mínimas, autenticação e autorização de navegador; servidor original continua loopback. Não aceitar alertas de certificado, desabilitar firewall ou publicar portas na internet. Sem venda real ou autorização de produção.

**Evidências de engenharia:** 50/50 testes direcionados (16 novos; 34 regressões) no Node 22.16.0 disponível nesta cópia, `npm run check` aprovado. Versão de execução suportada pelo projeto continua Node 24/26. Suíte React/Playwright/HTTP/MongoDB preparada, tentativa bloqueada por ausência de Playwright instalado; build React e integração de dois navegadores ainda pendentes no Windows. Validação tablet físico depende do TLS e aceite local; não afirmar homologação. Aplicação, commit e validação local pendentes.

**Próximo:** aplicar 36.3, QA direcionado e teste de duas sessões; validar tablet físico após configurar TLS; commit específico da integração, consolidação das Fontes, depois etapa 37 mediante aprovação. Pendências prévias: barreira concorrente durável com fechamento futuro, pagamentos/estornos/cancelamentos, alterações após confirmação, impressão física, Delivery, histórico de expedientes anteriores e homologação/produção.

### Arquivos incrementais

| Caminho | Anterior | Nova versão | Estado |
|---|---|---|---|
| `CHANGELOG.md` | 1.0.35 | 1.0.36 | Modificado · Matheus Rodrigues |
| `FILE_REGISTRY.md` | 1.3.36 | 1.3.37 | Modificado · Matheus Rodrigues |
| `ROADMAP.md` | 1.0.35 | 1.0.36 | Modificado · Matheus Rodrigues |
| `backend/README.md` | 1.19.32 | 1.19.33 | Modificado · Matheus Rodrigues |
| `backend/integration/ordersGateway.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/integration/ordersGateway.test.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/integration/ordersIntegratedLab.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/integration/ordersIntegratedUi.test.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/package.json` | 0.21.0 (JSON) | 0.21.0 (JSON) | Modificado · Matheus Rodrigues |
| `backend/src/orders/model.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `backend/src/orders/routes.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `backend/src/orders/service.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `backend/tests/orders.test.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `frontend/src/features/cash/CashIntegrated.jsx` | 0.1.3 | 0.1.4 | Modificado · Matheus Rodrigues |
| `frontend/src/features/orders/OrdersCenter.jsx` | 0.1.2 | 0.1.3 | Modificado · Matheus Rodrigues |
| `frontend/src/features/orders/ordersApi.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/orders/ordersSync.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/orders/useOrdersIntegration.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/pdv/PdvIntegrated.jsx` | 0.2.1 | 0.2.2 | Modificado · Matheus Rodrigues |
| `frontend/src/features/pdv/cartController.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `frontend/tests/ordersIntegrated.test.mjs` | — | 0.1.0 | Novo · Matheus Rodrigues |

Sem exclusões, renomeações ou movimentações.


Histórico anterior do cabeçalho preservado:

```text
@history 2026-12-24 | 1.3.30 | Matheus Rodrigues | DOCS | Integrated cart R72 / Carrinho integrado R72
```

## 36.2 — Backend de Pedidos · entrega candidata

**27/12/2026 · FoodManager 0.21.0.** Matheus Rodrigues autorizou a implementação da etapa 36.2 após o aceite visual e os testes finais da 36.1 (7/7 modelo, 1/1 React/Playwright, build temporário em 657 ms; zero falhas). O relatório Git confirma `8236dc4c03b28b2c6beef8658a3527a02beb74ae`, árvore limpa, referências locais main/origin/main/origin/HEAD alinhadas; não houve consulta remota. Base reconstruída de `fb75c84ea7e0f356ef7fdcb88c5c9b096d4ac73c` e os três pacotes 36.1, 376/376 caminhos confrontados com os hashes anteriores. Equivalência com os bytes locais depende do preflight. Nenhuma mudança no React aprovado, dependências, lockfiles ou versão do software. Novo backend restrito a unidade sintética `lab_...`, empresa de QA alpha e banco `foodmanager_test_alpha`; nunca habilitar venda comercial em 36.2. Os controles da interface continuam simulados até 36.3.

**Implementação:** API autenticada e coleção `orders_v1`; pedido usa UUID permanente do rascunho e número diário por empresa/unidade/escopo de teste/data operacional do Caixa. Índices únicos de número e operação de confirmação; disputa de número resolvida por nova leitura após chave duplicada, sem contador separado e sem repetir gravação incerta. Confirmação reaproveita o workspace existente, valida revisão, disponibilidade, modo, permissões e Caixa aberto; preserva centavos, produtos, adicionais, observações e lotes de preço. Nenhum total vindo do cliente. Consome apenas o rascunho escolhido após confirmação durável. Repetir a mesma identidade e corpo recupera o registro; resposta incerta exige consulta pelo UUID e repetição da mesma operação, nunca nova venda para resolver a dúvida. Sem exclusão de pedidos confirmados. Tamanho de documento inicial limitado a 256 KiB em JSON; consulta paginada de 50 por número no expediente atual. Duas intenções duráveis independentes de impressão (cozinha/cliente) na mesma inserção, `pendingIntegration`, sem emissão física/fiscal, fila executora ou reimpressão. Auditoria existente stage/publish com fila recuperável e histórico de ator/dispositivo/instante/revisão. Transições `awaiting → preparing → ready → completed` (direto de awaiting a ready permitido), CAS por revisão e recibo persistido com histórico; atendimento concluído e não pago continua ativo; situação financeira independente, sem receber valores. Salão/Viagem permitidos em QA; Delivery bloqueado até taxa/endereço completos na etapa 43. Alterações de itens confirmados, cancelamento/estorno e pagamento pertencem à 37. Histórico de expedientes anteriores e reversão de status não liberados nesta candidata.

**Permissões:** IDs 48, 72 e 73 da matriz; configurar por função, sem migração ou concessão automática a contas gerenciadas. `order.financial` é direito técnico separado para leitura de valores individuais do pedido, sem inventar ID da matriz ou conceder acesso aos totais do Caixa; proprietários/gestores/gerentes/recepção nos perfis de referência. Atendente sem esse direito vê dados operacionais e situação financeira, não preços individuais/total. Iniciar preparo usa a autorização de marcar pronto; concluir atendimento exige direito próprio e permissão da modalidade. Essas granularidades técnicas são candidatas à revisão na integração; não concedem recebimentos. Auth, empresa/unidade, sessão e dispositivo verificados no servidor. O Caixa atual não possui fechamento concorrente; revalidar seu estado/revisão e o cardápio imediatamente antes da gravação não equivale a transação entre coleções. Antes de 48–50 e de qualquer uso comercial, exigir barreira concorrente durável entre fechamento, confirmação e pagamento; preservar histórico, recuperação e autorização. Validação de preços segue snapshots do 35; sem alterar preço de pedido confirmado.

**QA de engenharia em Node 22.16.0:** 14/14 novos testes com dublê de contrato Mongo (unicidade, CAS, resposta perdida, data/escopo, 51 pedidos, preservação de outros rascunhos, permissões, proteção financeira e intenções); 106/106 regressões direcionadas de Carrinho, Caixa, Autorizações, Catálogos, Auditoria e criação de contas, total 120/120. `npm run check` aprovado. Durante desenvolvimento corrigidos relógio incoerente do dublê e retorno de histórico da transição; bateria final sem falhas. Suíte HTTP/MongoDB nova escrita com dois dispositivos/sessões, reinício do HTTP, consulta de recibo, inspeção de pedidos/intenção/auditoria e limpeza exclusiva da unidade sintética. Tentativa de execução local bloqueada na carga por `ERR_MODULE_NOT_FOUND` do pacote `mongodb`; não há resultado de integração real. Build React não repetido (sem mudança frontend), lint de frontend não aplicável a esta entrega. Testar com Node 24/26 e MongoDB de QA no Windows antes de comitar: `npm run test:orders` e `npm run test:orders:mongodb` em backend. Sem homologação comercial. Aplicação, testes locais e commit pendentes.

**Próximo:** após QA local e commit independente `feat(pedidos): implementa persistencia e controle operacional`, 36.3 para ligar a Central aprovada ao carrinho e à API, preservar rascunhos e preferências, recuperar confirmações incertas e testar comunicação real PC/tablet no mesmo servidor de testes (o laboratório visual atual usa memória independente e não comprova isso). A política HTTP atual é loopback/mesma origem; planejar acesso autenticado e delimitado do tablet sem relaxar proteção ou expor dados reais. Etapa 37 Pagamentos/correções; 0.22.0 após consolidação 36/37. Preservar roadmap 38–71, adiamentos e pendências anteriores. Apresentação 04/01/2027 permanece meta, risco alto, sem autorização de implantação. Consolidar Fontes do ChatGPT no fechamento da etapa 36.




### Inventário incremental 36.2

| Caminho | Versão anterior | Nova versão | Situação |
|---|---|---|---|
| `CHANGELOG.md` | 1.0.34 | 1.0.35 | Modificado · Matheus Rodrigues |
| `FILE_REGISTRY.md` | 1.3.35 | 1.3.36 | Modificado · Matheus Rodrigues |
| `ROADMAP.md` | 1.0.34 | 1.0.35 | Modificado · Matheus Rodrigues |
| `backend/README.md` | 1.19.31 | 1.19.32 | Modificado · Matheus Rodrigues |
| `backend/integration/lab27.js` | 0.19.5 | 0.19.6 | Modificado · Matheus Rodrigues |
| `backend/integration/orders.test.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/package.json` | 0.21.0 (JSON) | 0.21.0 (JSON) | Modificado · Matheus Rodrigues |
| `backend/src/auth/permissions.js` | 0.23.0 | 0.23.1 | Modificado · Matheus Rodrigues |
| `backend/src/catalogs/jobRights.js` | 0.21.0 | 0.21.1 | Modificado · Matheus Rodrigues |
| `backend/src/core/audit/repository.js` | 0.16.0 | 0.16.1 | Modificado · Matheus Rodrigues |
| `backend/src/core/audit/sanitizer.js` | 0.24.0 | 0.24.1 | Modificado · Matheus Rodrigues |
| `backend/src/orders/model.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/src/orders/repository.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/src/orders/routes.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/src/orders/service.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/src/pdv/routes.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `backend/src/pdv/service.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `backend/tests/orders.test.js` | — | 0.1.0 | Novo · Matheus Rodrigues |

JSON `backend/package.json` sem comentários por formato; scripts de QA e check, sem mudança de dependência, versão ou lockfile. Sem exclusões, renomeações ou movimentações.

### Históricos excedentes preservados integralmente

`backend/src/auth/permissions.js`

```text
@history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
```

`backend/src/catalogs/jobRights.js`

```text
@history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
```

`backend/src/core/audit/sanitizer.js`

```text
@history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
```

`backend/src/core/audit/repository.js`

```text
@history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
```

`backend/integration/lab27.js`

```text
@history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Effective job permissions / Permissões efetivas da função
```

`CHANGELOG.md`

```text
@history 2026-12-24 | 1.0.28 | Matheus Rodrigues | DOCS | HTTP QA stabilization R70 / Estabilização QA HTTP R70
```

`ROADMAP.md`

```text
@history 2026-12-24 | 1.0.28 | Matheus Rodrigues | DOCS | HTTP QA stabilization R70 / Estabilização QA HTTP R70
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.25 | Matheus Rodrigues | DOCS | Stable accessible notes selectors and fullscreen completion / Seletores acessíveis de observações e conclusão da tela cheia
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.24 | Matheus Rodrigues | DOCS | Stable accessible notes selectors and fullscreen completion / Seletores acessíveis de observações e conclusão da tela cheia
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.24 | Matheus Rodrigues | DOCS | Stable accessible notes selectors and fullscreen completion / Seletores acessíveis de observações e conclusão da tela cheia
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.24 | Matheus Rodrigues | DOCS | Scoped catalog selectors and exact delegation assertions / Seletores de catálogo com escopo e verificação exata da delegação
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.24 | Matheus Rodrigues | DOCS | Scoped catalog selectors and exact delegation assertions / Seletores de catálogo com escopo e verificação exata da delegação
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.23 | Matheus Rodrigues | DOCS | Scoped catalog selectors and exact delegation assertions / Seletores de catálogo com escopo e verificação exata da delegação
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.23 | Matheus Rodrigues | DOCS | Scoped catalog selectors and exact delegation assertions / Seletores de catálogo com escopo e verificação exata da delegação
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.8 | Matheus Rodrigues | STYLE | Compact drafts, collapsible groups and tablet contrast / Rascunhos compactos, grupos recolhíveis e contraste do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.7 | Matheus Rodrigues | STYLE | Grouped tablet catalog and contextual filters / Catálogo agrupado e filtros contextuais do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.23 | Matheus Rodrigues | DOCS | Checkout preview refinements and collapsible extras / Refinamentos do recebimento e acréscimos recolhíveis
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.23 | Matheus Rodrigues | DOCS | Checkout preview refinements and collapsible extras / Refinamentos do recebimento e acréscimos recolhíveis
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.22 | Matheus Rodrigues | DOCS | Checkout preview refinements and collapsible extras / Refinamentos do recebimento e acréscimos recolhíveis
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.22 | Matheus Rodrigues | DOCS | Checkout preview refinements and collapsible extras / Refinamentos do recebimento e acréscimos recolhíveis
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.22 | Matheus Rodrigues | DOCS | Shared desktop catalog and compact side cart / Catálogo compartilhado e carrinho lateral compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.22 | Matheus Rodrigues | DOCS | Shared desktop catalog and compact side cart / Catálogo compartilhado e carrinho lateral compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.21 | Matheus Rodrigues | DOCS | Shared desktop catalog and compact side cart / Catálogo compartilhado e carrinho lateral compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.21 | Matheus Rodrigues | DOCS | Shared desktop catalog and compact side cart / Catálogo compartilhado e carrinho lateral compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.21 | Matheus Rodrigues | DOCS | Native fullscreen with internal fallback / Tela cheia nativa com alternativa interna
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.21 | Matheus Rodrigues | DOCS | Native fullscreen with internal fallback / Tela cheia nativa com alternativa interna
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.20 | Matheus Rodrigues | DOCS | Native fullscreen with internal fallback / Tela cheia nativa com alternativa interna
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.20 | Matheus Rodrigues | DOCS | Native fullscreen with internal fallback / Tela cheia nativa com alternativa interna
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.20 | Matheus Rodrigues | DOCS | Stable contextual filter and split-screen alignment / Filtro contextual estável e alinhamento em tela dividida
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.20 | Matheus Rodrigues | DOCS | Stable contextual filter and split-screen alignment / Filtro contextual estável e alinhamento em tela dividida
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.19 | Matheus Rodrigues | DOCS | Stable contextual filter and split-screen alignment / Filtro contextual estável e alinhamento em tela dividida
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.19 | Matheus Rodrigues | DOCS | Stable contextual filter and split-screen alignment / Filtro contextual estável e alinhamento em tela dividida
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.19 | Matheus Rodrigues | DOCS | Compact responsive toolbar and interaction contrast / Barra compacta responsiva e contraste de interação
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.19 | Matheus Rodrigues | DOCS | Compact responsive toolbar and interaction contrast / Barra compacta responsiva e contraste de interação
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.18 | Matheus Rodrigues | DOCS | Compact responsive toolbar and interaction contrast / Barra compacta responsiva e contraste de interação
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.18 | Matheus Rodrigues | DOCS | Compact responsive toolbar and interaction contrast / Barra compacta responsiva e contraste de interação
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.4 | Matheus Rodrigues | TEST | Tablet catalog scrolling and compact search / Rolagem do catálogo e pesquisa compacta
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.6 | Matheus Rodrigues | STYLE | Tablet catalog scrolling and compact search / Rolagem do catálogo e pesquisa compacta
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.8 | Matheus Rodrigues | FEAT | Grouped tablet catalog and contextual filters / Catálogo agrupado e filtros contextuais do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.4 | Matheus Rodrigues | TEST | Tablet catalog scrolling and compact search / Rolagem do catálogo e pesquisa compacta
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.18 | Matheus Rodrigues | DOCS | Compact drafts, collapsible groups and tablet contrast / Rascunhos compactos, grupos recolhíveis e contraste do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.18 | Matheus Rodrigues | DOCS | Compact drafts, collapsible groups and tablet contrast / Rascunhos compactos, grupos recolhíveis e contraste do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.17 | Matheus Rodrigues | DOCS | Compact drafts, collapsible groups and tablet contrast / Rascunhos compactos, grupos recolhíveis e contraste do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.17 | Matheus Rodrigues | DOCS | Compact drafts, collapsible groups and tablet contrast / Rascunhos compactos, grupos recolhíveis e contraste do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.3 | Matheus Rodrigues | TEST | Full viewport sheet and compact cart / Tela integral e carrinho compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.17 | Matheus Rodrigues | DOCS | Grouped tablet catalog and contextual filters / Catálogo agrupado e filtros contextuais do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.17 | Matheus Rodrigues | DOCS | Grouped tablet catalog and contextual filters / Catálogo agrupado e filtros contextuais do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.16 | Matheus Rodrigues | DOCS | Grouped tablet catalog and contextual filters / Catálogo agrupado e filtros contextuais do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.16 | Matheus Rodrigues | DOCS | Grouped tablet catalog and contextual filters / Catálogo agrupado e filtros contextuais do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.5 | Matheus Rodrigues | STYLE | Full viewport sheet and compact cart / Tela integral e carrinho compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.7 | Matheus Rodrigues | FIX | Tablet catalog scrolling and compact search / Rolagem do catálogo e pesquisa compacta
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.16 | Matheus Rodrigues | DOCS | Tablet catalog scrolling and compact search / Rolagem do catálogo e pesquisa compacta
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.16 | Matheus Rodrigues | DOCS | Tablet catalog scrolling and compact search / Rolagem do catálogo e pesquisa compacta
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.15 | Matheus Rodrigues | DOCS | Tablet catalog scrolling and compact search / Rolagem do catálogo e pesquisa compacta
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.15 | Matheus Rodrigues | DOCS | Tablet catalog scrolling and compact search / Rolagem do catálogo e pesquisa compacta
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.3 | Matheus Rodrigues | TEST | Full viewport sheet and compact cart / Tela integral e carrinho compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.4 | Matheus Rodrigues | STYLE | Compact delivery tabs and tablet cards / Abas compactas do Delivery e cards do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.6 | Matheus Rodrigues | FIX | Full viewport sheet and compact cart / Tela integral e carrinho compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.15 | Matheus Rodrigues | DOCS | Full viewport sheet and compact cart / Tela integral e carrinho compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.15 | Matheus Rodrigues | DOCS | Full viewport sheet and compact cart / Tela integral e carrinho compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.14 | Matheus Rodrigues | DOCS | Full viewport sheet and compact cart / Tela integral e carrinho compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.14 | Matheus Rodrigues | DOCS | Full viewport sheet and compact cart / Tela integral e carrinho compacto
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.2 | Matheus Rodrigues | TEST | Compact delivery tabs and tablet cards / Abas compactas do Delivery e cards do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.2 | Matheus Rodrigues | TEST | Compact delivery tabs and tablet cards / Abas compactas do Delivery e cards do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.5 | Matheus Rodrigues | STYLE | Compact delivery tabs and tablet cards / Abas compactas do Delivery e cards do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.14 | Matheus Rodrigues | DOCS | Compact delivery tabs and tablet cards / Abas compactas do Delivery e cards do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.14 | Matheus Rodrigues | DOCS | Compact delivery tabs and tablet cards / Abas compactas do Delivery e cards do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.13 | Matheus Rodrigues | DOCS | Compact delivery tabs and tablet cards / Abas compactas do Delivery e cards do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.13 | Matheus Rodrigues | DOCS | Compact delivery tabs and tablet cards / Abas compactas do Delivery e cards do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.1 | Matheus Rodrigues | TEST | Tablet order sheet and touch controls / Tela sobreposta e controles por toque no tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.1 | Matheus Rodrigues | TEST | Tablet order sheet and touch controls / Tela sobreposta e controles por toque no tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.3 | Matheus Rodrigues | STYLE | Tablet order sheet and touch controls / Tela sobreposta e controles por toque no tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.4 | Matheus Rodrigues | STYLE | Tablet order sheet and touch controls / Tela sobreposta e controles por toque no tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.13 | Matheus Rodrigues | DOCS | Tablet order sheet and touch controls / Tela sobreposta e controles por toque no tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.13 | Matheus Rodrigues | DOCS | Tablet order sheet and touch controls / Tela sobreposta e controles por toque no tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.12 | Matheus Rodrigues | DOCS | Tablet order sheet and touch controls / Tela sobreposta e controles por toque no tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.12 | Matheus Rodrigues | DOCS | Tablet order sheet and touch controls / Tela sobreposta e controles por toque no tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Standalone tablet browser QA / QA de navegador da prévia independente
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Tablet preview defaults and isolation tests / Testes de padrões e isolamento da prévia tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.2 | Matheus Rodrigues | STYLE | PDV product card readability / Legibilidade dos cards do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.3 | Matheus Rodrigues | TEST | Isolated tablet visual lab / Laboratório visual isolado do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.12 | Matheus Rodrigues | DOCS | Isolated tablet visual lab / Laboratório visual isolado do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.12 | Matheus Rodrigues | DOCS | Isolated tablet visual lab / Laboratório visual isolado do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.11 | Matheus Rodrigues | DOCS | Isolated tablet visual lab / Laboratório visual isolado do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.11 | Matheus Rodrigues | DOCS | Isolated tablet visual lab / Laboratório visual isolado do tablet
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.1 | Matheus Rodrigues | STYLE | PDV attendance mode / Modo atendimento do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.2 | Matheus Rodrigues | STYLE | PDV product card readability / Legibilidade dos cards do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.11 | Matheus Rodrigues | DOCS | PDV product card readability / Legibilidade dos cards do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.11 | Matheus Rodrigues | DOCS | PDV product card readability / Legibilidade dos cards do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.10 | Matheus Rodrigues | DOCS | PDV product card readability / Legibilidade dos cards do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.10 | Matheus Rodrigues | DOCS | PDV product card readability / Legibilidade dos cards do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | PDV visual layout / Layout visual do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 0.1.1 | Matheus Rodrigues | STYLE | PDV attendance mode / Modo atendimento do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.19.10 | Matheus Rodrigues | DOCS | PDV attendance mode / Modo atendimento do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.10 | Matheus Rodrigues | DOCS | PDV attendance mode / Modo atendimento do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.9 | Matheus Rodrigues | DOCS | PDV attendance mode / Modo atendimento do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.0.9 | Matheus Rodrigues | DOCS | PDV attendance mode / Modo atendimento do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | Interactive PDV preview / Prévia interativa do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.19.9 | Matheus Rodrigues | DOCS | Isolated PDV preview / Prévia isolada do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.3.9 | Matheus Rodrigues | DOCS | Isolated PDV preview / Prévia isolada do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.8 | Matheus Rodrigues | DOCS | Isolated PDV preview / Prévia isolada do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.8 | Matheus Rodrigues | DOCS | Isolated PDV preview / Prévia isolada do PDV
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.19.8 | Matheus Rodrigues | DOCS | Release 0.21.0 candidate and cash QA records / Candidata 0.21.0 e registros de QA do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.3.8 | Matheus Rodrigues | DOCS | Release 0.21.0 candidate and cash QA records / Candidata 0.21.0 e registros de QA do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.7 | Matheus Rodrigues | DOCS | Release 0.21.0 candidate and cash QA records / Candidata 0.21.0 e registros de QA do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.7 | Matheus Rodrigues | DOCS | Release 0.21.0 candidate and cash QA records / Candidata 0.21.0 e registros de QA do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.19.7 | Matheus Rodrigues | DOCS | Contingency test and acceptance instructions / Instruções de testes de contingência e aceite
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.3.7 | Matheus Rodrigues | DOCS | Cash QA inventory / Inventário de QA do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.6 | Matheus Rodrigues | DOCS | Cash integrated QA candidate / Candidata de QA integrado do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.6 | Matheus Rodrigues | DOCS | Cash integrated QA candidate / Candidata de QA integrado do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.19.6 | Matheus Rodrigues | DOCS | Combined lab and recovery instructions / Instruções de laboratório conjunto e recuperação
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.3.6 | Matheus Rodrigues | DOCS | Cash and menu restoration inventory / Inventário de restauração Caixa e Cardápio
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.5 | Matheus Rodrigues | DOCS | Cash and menu integration candidate / Candidata de integração Caixa e Cardápio
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.5 | Matheus Rodrigues | DOCS | Cash and menu integration candidate / Candidata de integração Caixa e Cardápio
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.19.5 | Matheus Rodrigues | DOCS | Integrated cash QA commands / Comandos de QA integrado do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.3.5 | Matheus Rodrigues | DOCS | Cash lint correction inventory / Inventário da correção de lint do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.4 | Matheus Rodrigues | DOCS | Integrated cash candidate / Candidata de Caixa integrado
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.4 | Matheus Rodrigues | DOCS | Cash integration and job rights / Integração de Caixa e direitos por função
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.19.4 | Matheus Rodrigues | DOCS | Cash QA commands / Comandos de QA do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.3.4 | Matheus Rodrigues | DOCS | Integrated cash inventory / Inventário de Caixa integrado
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.3 | Matheus Rodrigues | DOCS | Cash visual QA stage / Etapa de QA visual do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.0.3 | Matheus Rodrigues | DOCS | Cash preview candidate / Candidata da prévia do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-22 | 1.19.3 | Matheus Rodrigues | DOCS | Release candidate and confirmed module acceptance / Candidata de versão e aceite confirmado do módulo
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.3.3 | Matheus Rodrigues | DOCS | Cash test locator correction / Correção dos seletores do teste de Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-22 | 1.0.2 | Matheus Rodrigues | DOCS | Release candidate and confirmed module acceptance / Candidata de versão e aceite confirmado do módulo
```

`FILE_REGISTRY.md`

```text
@history 2026-12-22 | 1.0.2 | Matheus Rodrigues | DOCS | Release candidate and confirmed module acceptance / Candidata de versão e aceite confirmado do módulo
```

`FILE_REGISTRY.md`

```text
@history 2026-12-22 | 1.19.2 | Matheus Rodrigues | DOCS | Header history reconciliation / Conciliação do histórico do cabeçalho
```

`FILE_REGISTRY.md`

```text
@history 2026-12-23 | 1.3.2 | Matheus Rodrigues | DOCS | Cash preview inventory / Inventário da prévia do Caixa
```

`FILE_REGISTRY.md`

```text
@history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
```

`FILE_REGISTRY.md`

```text
@history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
```

`FILE_REGISTRY.md`

```text
@history 2026-12-22 | 1.3.1 | Matheus Rodrigues | DOCS | Release candidate and confirmed module acceptance / Candidata de versão e aceite confirmado do módulo
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.5.0 | ERP Company | DOCS | Job functions / Retirada da central de parâmetros
```

`FILE_REGISTRY.md`

```text
@history 2026-12-21 | 1.19.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
```

`FILE_REGISTRY.md`

```text
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
```

`FILE_REGISTRY.md`

```text
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
```

`FILE_REGISTRY.md`

```text
@history 2026-12-22 | 1.3.0 | Matheus Rodrigues | DOCS | Menu delivery inventory and confirmed price commit / Inventário do cardápio e commit de preços confirmado
```

`FILE_REGISTRY.md`

```text
@history 2026-12-19 | 1.18.0 | ERP Company | DOCS | Sticky profile / Navegação fixa do perfil
```

`FILE_REGISTRY.md`

```text
@history 2026-12-22 | 1.2.0 | Matheus Rodrigues | DOCS | Price delivery inventory and confirmed R21 commit / Inventário da entrega de preços e commit R21 confirmado
```

`FILE_REGISTRY.md`

```text
@history 2026-12-19 | 1.17.0 | ERP Company | DOCS | Managed account consolidation / Consolidação de contas gerenciadas
```

`FILE_REGISTRY.md`

```text
@history 2026-12-22 | 1.1.1 | Matheus Rodrigues | DOCS | Current inventory and archived history / Inventário vigente e histórico arquivado
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.16.0 | ERP Company | DOCS | Job permissions / Permissões por função
```

`FILE_REGISTRY.md`

```text
@history 2026-12-22 | 1.1.0 | Matheus Rodrigues | DOCS | Extra integration file inventory / Inventário de arquivos da integração de acréscimos
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.15.0 | ERP Company | DOCS | Job functions / Retirada da central de parâmetros
```

`FILE_REGISTRY.md`

```text
@history 2026-12-21 | 1.0.5 | Matheus Rodrigues | FEAT | Product integration / Integração de produtos
```

`FILE_REGISTRY.md`

```text
@history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
```

`FILE_REGISTRY.md`

```text
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.0.0 | ERP Company | DOCS | Replace generic template / Substituição do modelo do Vite pelo guia do FoodManager
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.1.0 | ERP Company | DOCS | People directory / Cadastro de pessoas, segurança e testes do 30.1
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.1.1 | ERP Company | DOCS | Shared release version / Versão comum dos pacotes no 30.1.1
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.2.0 | ERP Company | DOCS | Team assignments / Vínculos e funções por unidade
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.3.0 | ERP Company | DOCS | Parameter API / API de parâmetros
```

`FILE_REGISTRY.md`

```text
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega
```

`FILE_REGISTRY.md`

```text
@history 2026-12-16 | 1.1.0 | ERP Company | DOCS | MongoDB test foundation / Fundação de teste MongoDB
```

`FILE_REGISTRY.md`

```text
@history 2026-12-16 | 1.2.0 | ERP Company | DOCS | HTTP contracts / Contratos HTTP
```

`FILE_REGISTRY.md`

```text
@history 2026-12-16 | 1.3.0 | ERP Company | DOCS | Local sessions / Sessões locais
```

`FILE_REGISTRY.md`

```text
@history 2026-12-16 | 1.4.0 | ERP Company | DOCS | Password lifecycle / Ciclo de senhas
```

`FILE_REGISTRY.md`

```text
@history 2026-12-17 | 1.5.0 | ERP Company | DOCS | Permission decisions / Decisões de acesso
```

`FILE_REGISTRY.md`

```text
@history 2026-12-17 | 1.6.0 | ERP Company | DOCS | Browser access / Acesso por navegador
```

`FILE_REGISTRY.md`

```text
@history 2026-12-17 | 1.7.0 | ERP Company | DOCS | Persistent audit / Auditoria persistente
```

`FILE_REGISTRY.md`

```text
@history 2026-12-17 | 1.7.1 | ERP Company | DOCS | Internal MFA / MFA interno
```

`FILE_REGISTRY.md`

```text
@history 2026-12-17 | 1.7.2 | ERP Company | DOCS | Single-use grants / Autorizações de uso único
```

`FILE_REGISTRY.md`

```text
@history 2026-12-17 | 1.8.0 | ERP Company | DOCS | Local web login / Acesso web local
```

`FILE_REGISTRY.md`

```text
@history 2026-12-17 | 1.8.1 | ERP Company | DOCS | Login retest / Reteste de acesso
```

`FILE_REGISTRY.md`

```text
@history 2026-12-17 | 1.9.0 | ERP Company | DOCS | Scoped navigation / Navegação por acesso
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.10.0 | ERP Company | DOCS | Integrated guide through 29.2 / Guia integrado até o 29.2
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.11.0 | ERP Company | DOCS | People directory / Cadastro de pessoas, segurança e testes do 30.1
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.11.1 | ERP Company | DOCS | Shared release version / Versão comum dos pacotes no 30.1.1
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.12.0 | ERP Company | DOCS | Team assignments / Vínculos e funções por unidade
```

`FILE_REGISTRY.md`

```text
@history 2026-12-18 | 1.13.0 | ERP Company | DOCS | Parameter API / API de parâmetros
```

`FILE_REGISTRY.md`

```text
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
```

`FILE_REGISTRY.md`

```text
@history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
```

`FILE_REGISTRY.md`

```text
@history 2026-12-24 | 1.3.29 | Matheus Rodrigues | DOCS | HTTP QA stabilization R70 / Estabilização QA HTTP R70
```

`backend/README.md`

```text
@history 2026-12-24 | 1.19.25 | Matheus Rodrigues | DOCS | Stable accessible notes selectors and fullscreen completion / Seletores acessíveis de observações e conclusão da tela cheia
```

## 36.1 — Central de Pedidos (frontend React em laboratório)

**27/12/2026 · FoodManager 0.21.0 · candidata autorizada.** Base `fb75c84ea7e0f356ef7fdcb88c5c9b096d4ac73c`, 369 caminhos, árvore limpa e commit do carrinho confirmados pelo responsável. Prévia visual responsiva aprovada. Implementação de frontend isolada do fluxo comercial: componente React reutilizável, adaptador exclusivamente fictício, integração com o mesmo estado da prévia do PDV, navegação e tela cheia nativa compartilhadas. A rota comercial e os bloqueios da versão anterior permanecem inalterados. Sem novas dependências, API comercial, alterações no MongoDB, pagamento real, impressão ou produção. Não confundir este commit visual com a conclusão da etapa 36.

Grade estável, Lista e Compacto, indicadores compactos, filtros combináveis e removíveis, pesquisa, ordenação, relógio, destaque de chegada, alerta sonoro opcional, detalhes sobrepostos, ações rápidas, histórico e retorno ao PDV. Em largura estreita, ocultar nomes de produtos na Lista e preservar informações no painel. A simulação de edição limita-se às quantidades de itens existentes em pedido não pago com justificativa; carrinho anterior preservado. Pagamento usa apenas o simulador existente. Preferências da central permanecem em memória da montagem; persistência individual, sincronização entre dispositivos, edição completa e validação comercial dependem de integração futura. Quadro Trello adiado. Nenhuma nova numeração de revisão intermediária.

**QA de engenharia:** Node 22.16.0, 58/58 testes direcionados (7 novos, 51 regressões PDV/tablet), sintaxe JS e transpile JSX conferidos; sem dependências React/Vite/Playwright locais para build/lint e teste browser. Suite browser preparada, não executada aqui. Usar Node 24/26 e lockfiles existentes no Windows. Na pasta backend: `node --test ../frontend/tests/ordersQa.test.mjs` e `node --test integration/ordersUi.test.js` (build tablet temporário + browser; sem MongoDB). Laboratório autenticado existente `npm run lab:qa:pdv`, acrescentar `#pedidos` à URL `/vendas` e recarregar. Laboratório tablet: `npm run lab:qa:pdv:tablet -- --host IP_PC --tablet IP_TABLET`, acessar endereço impresso acrescido de `#pedidos`. Apenas rede privada autorizada, dados fictícios, sem compartilhamento de estado entre dispositivos. Fechar laboratório após uso; não desativar firewall nem expor serviço. Build/lint local e teste físico pendentes. Após aprovação local, commit `feat(pdv): adiciona central de pedidos no laboratorio visual`.

**Complemento da mesma etapa 36.1 — fidelidade visual ao HTML aprovado (27/12/2026).** Build da primeira candidata no Windows aprovado (2.116 módulos, 6,05 s; aviso não impeditivo de tamanho de chunk). Laboratório do tablet acessado pelo responsável. A comparação física mostrou Cards e Compacto reduzidos a uma coluna e Lista empilhada, com densidade inferior à prévia aprovada. Causa encontrada: breakpoints de largura útil diferentes do HTML e hierarquia visual pouco distinta. Candidata corrigida: Cards e Compacto com duas colunas a partir de 470 px úteis, três no tablet horizontal quando há espaço, quatro/cinco em telas largas; Lista com duas áreas a partir de mais de 420 px, nomes dos produtos apenas acima de 900 px úteis. Cards mostram quantidade/total e detalhes por botão de reticências com nome acessível; Compacto esconde valores e nomes de cliente conforme HTML de referência; Lista mantém cliente informado e ações. Controles compactados, ações de toque preservadas, singular/plural corrigido. Os avisos e controles QA permanecem. Sem mudança em regras, PDV comercial, APIs, banco ou dependências. Nenhum commit novo confirmado.

QA desta correção: 7/7 testes do modelo de pedidos e análise de sintaxe JSX/JS/CSS aprovados; Chromium com fixture HTML que reproduz a estrutura dos cards e usa os estilos reais da candidata, 21/21 combinações (7 larguras × 3 modos, 50 pedidos) sem compressão, com colunas esperadas, ocultação responsiva dos produtos e acesso ao último pedido. Esse teste isolado não é execução do componente React. A suíte `backend/integration/ordersUi.test.js` agora exige quantidade de colunas, distinção de altura e campos, e divisão da Lista nas larguras intermediárias; execução React/Playwright local e nova validação no tablet físico pendentes. Não fechar 36.1 até validar. Aplicador de correção aceita a árvore esperada após a primeira entrega, sem commit intermediário; backup fora do projeto, verifica HEAD, inventário e hashes e recusa outras alterações. Aplicação, teste local e commit permanecem sob controle do responsável.

**Complemento da etapa 36.1 — indicadores e filtros (27/12/2026).** Responsável aprovou a aparência dos modos Cards e Compacto após teste físico; identificou etiqueta Indicador redundante e painel de opções parcialmente cortado. Preservar as grades, campos e ações dos três modos. Seleção do indicador permanece visível no botão superior; Ativos retorna ao total de ativos respeitando filtros manuais. Repetir indicador mantém seleção. Etiquetas e Limpar filtros exclusivos dos filtros adicionais (modalidade, situação, pagamento), sem limpar indicador ou pesquisa. Painel independente da barra, altura limitada e rolagem própria quando necessária; em janelas muito baixas fechar painel para navegar pelos resultados. Sem mudança comercial ou de dependências. QA: 7/7 testes do modelo e 7/7 larguras do painel em Chromium com fixture HTML representativa e CSS real; sintaxe conferida. Execução React completa, aplicação local e commit pendentes. Suíte de navegador ampliada para conferir ausência da etiqueta, combinação e limpeza seletiva, alcance da última opção.
Próximo: 36.2 backend autoritativo de pedidos (numeração por data operacional, persistência, idempotência, permissões e intenção durável de impressão); 36.3 integração; 37 pagamentos. Versão 0.22.0 prevista, apresentação 04/01/2027, risco alto. Acompanhar pendências anteriores de homologação. Não há autorização de produção.



### Inventário incremental 36.1 (candidata)

| Caminho | Anterior | Atual | Situação |
|---|---|---|---|
| `frontend/src/features/orders/ordersView.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/orders/ordersQaModel.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/orders/OrdersCenter.jsx` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/orders/OrdersQaEdit.jsx` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/orders/orders.css` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/pdv/PdvPreview.jsx` | 0.1.15 | 0.1.16 | Modificado · Matheus Rodrigues |
| `frontend/src/pdvTablet.jsx` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `frontend/tests/ordersQa.test.mjs` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `backend/integration/ordersUi.test.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `CHANGELOG.md` | 1.0.31 | 1.0.32 | Modificado · Matheus Rodrigues |
| `ROADMAP.md` | 1.0.31 | 1.0.32 | Modificado · Matheus Rodrigues |
| `FILE_REGISTRY.md` | 1.3.32 | 1.3.33 | Modificado · Matheus Rodrigues |

Históricos retirados dos cabeçalhos por limite de sete, preservados integralmente:
- `CHANGELOG.md`: `@history 2026-12-24 | 1.0.25 | Matheus Rodrigues | DOCS | Read-only PDV integration and QA / Integração do PDV em leitura e QA`
- `ROADMAP.md`: `@history 2026-12-24 | 1.0.25 | Matheus Rodrigues | DOCS | Read-only PDV integration and QA / Integração do PDV em leitura e QA`
- `FILE_REGISTRY.md`: `@history 2026-12-24 | 1.3.26 | Matheus Rodrigues | DOCS | Read-only PDV integration and QA / Integração do PDV em leitura e QA`
- `frontend/src/features/pdv/PdvPreview.jsx`: `* @history 2026-12-24 | 0.1.9 | Matheus Rodrigues | FEAT | Compact drafts, collapsible groups and tablet contrast / Rascunhos compactos, grupos recolhíveis e contraste do tablet`


### Complemento da candidata 36.1 — fidelidade visual

| Caminho | Candidata anterior | Candidata corrigida | Situação |
|---|---|---|---|
| `frontend/src/features/orders/OrdersCenter.jsx` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `frontend/src/features/orders/orders.css` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `backend/integration/ordersUi.test.js` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `CHANGELOG.md` | 1.0.32 | 1.0.33 | Modificado · Matheus Rodrigues |
| `ROADMAP.md` | 1.0.32 | 1.0.33 | Modificado · Matheus Rodrigues |
| `FILE_REGISTRY.md` | 1.3.33 | 1.3.34 | Modificado · Matheus Rodrigues |

Históricos preservados dos cabeçalhos:
- `CHANGELOG.md`: `@history 2026-12-24 | 1.0.26 | Matheus Rodrigues | DOCS | Focused QA and integrated locator correction / QA direcionado e correção do seletor integrado`
- `ROADMAP.md`: `@history 2026-12-24 | 1.0.26 | Matheus Rodrigues | DOCS | Focused QA and integrated locator correction / QA direcionado e correção do seletor integrado`
- `FILE_REGISTRY.md`: `@history 2026-12-24 | 1.3.27 | Matheus Rodrigues | DOCS | Focused QA and integrated locator correction / QA direcionado e correção do seletor integrado`


### Complemento da candidata 36.1 — indicadores e filtros

| Caminho | Candidata anterior | Candidata corrigida | Situação |
|---|---|---|---|
| `frontend/src/features/orders/OrdersCenter.jsx` | 0.1.1 | 0.1.2 | Modificado · Matheus Rodrigues |
| `frontend/src/features/orders/orders.css` | 0.1.1 | 0.1.2 | Modificado · Matheus Rodrigues |
| `backend/integration/ordersUi.test.js` | 0.1.1 | 0.1.2 | Modificado · Matheus Rodrigues |
| `CHANGELOG.md` | 1.0.33 | 1.0.34 | Modificado · Matheus Rodrigues |
| `ROADMAP.md` | 1.0.33 | 1.0.34 | Modificado · Matheus Rodrigues |
| `FILE_REGISTRY.md` | 1.3.34 | 1.3.35 | Modificado · Matheus Rodrigues |

Históricos preservados dos cabeçalhos:
- `CHANGELOG.md`: `@history 2026-12-24 | 1.0.27 | Matheus Rodrigues | DOCS | Authoritative volatile cart R69 / Carrinho temporário autoritativo R69`
- `ROADMAP.md`: `@history 2026-12-24 | 1.0.27 | Matheus Rodrigues | DOCS | Authoritative volatile cart R69 / Carrinho temporário autoritativo R69`
- `FILE_REGISTRY.md`: `@history 2026-12-24 | 1.3.28 | Matheus Rodrigues | DOCS | Authoritative volatile cart R69 / Carrinho temporário autoritativo R69`


## Atualização R74 — Correção e validação local do carrinho (35.2)

**27/12/2026 · 0.21.0.** R74 autorizada, aplicada no Windows e validada localmente. Este registro substitui apenas as pendências de aplicação e teste da R73/R74; os registros anteriores permanecem históricos. HEAD confirmado antes da aplicação: `6c2128e3e0964793bce433c8ae6bf7cc76ea97df` (35.1, motor de cálculos). Preflight R74 aprovado (HEAD, inventário de 365 caminhos, status, trechos e sintaxe). Correção exclusiva de `backend/integration/pdvIntegratedUi.test.js` (0.2.1 → 0.2.2): interceptação de uma chamada, aguardar a conclusão de fetch/fulfill antes de remover o handler, propagar erros e verificar uma interceptação. Preservadas as asserções de geometria, indicador, valores, rascunhos, recuperação, autorização e bloqueio comercial. A falha anterior `route.fulfill: Route is already handled!` não se reproduziu nesta execução; não inferir garantia contra toda condição de corrida. Nenhuma mudança funcional, dependência, schema ou versão global na R74.

**QA local R74:** `npm run test:pdv:integrated:mongodb` no backend (inclui build frontend): Vite 8.4.1, 2.106 módulos, build aprovado em 7,30 s; 1/1 teste integrado aprovado (31.316,6242 ms; duração total Node 36.916,4088 ms), zero falhas, cancelamentos, skips ou todo. Bundle principal 765,90 kB (gzip 216,23 kB), aviso acima de 500 kB não impeditivo. Não somar ao QA R72 de 98/98 nem a outras revisões. Preservar avisos de hooks R72, falha anterior e logs originais. Nenhuma nova execução funcional nesta atualização documental.

**Continuidade:** 35.1 commitada; 35.2 aplicada, aceite visual relatado e QA integrado aprovado. Atualização documental candidata, segundo commit e fechamento técnico ainda pendentes. Conferir 17 caminhos previstos (13 modificados, quatro novos), índice e diff antes do commit; não incluir aplicadores, ZIPs ou backups. Nenhuma confirmação de homologação integral D01–D12/B01–B13, tablet físico integrado, capacidade de memória/cluster, cliente ou produção. Preservar R37 documental e demais pendências. Próximo: finalizar commit da etapa 35, planejar/autorizar 36 — Pedidos (confirmação, persistência e número oficial); 37 — Pagamentos; release 0.22.0; etapas 38–71 mantidas. Meta 04/01/2027 com risco alto; não liberar venda, pagamento ou impressão por antecipação.

---

### Inventário vigente R74 — somente caminhos desta correção e atualização documental

| Caminho | Anterior | Atual | Situação |
|---|---|---|---|
| `backend/integration/pdvIntegratedUi.test.js` | 0.2.1 | 0.2.2 | Modificado, aplicado e QA aprovado · Matheus Rodrigues |
| `CHANGELOG.md` | 1.0.30 | 1.0.31 | Atualização documental candidata · Matheus Rodrigues |
| `ROADMAP.md` | 1.0.30 | 1.0.31 | Atualização documental candidata · Matheus Rodrigues |
| `FILE_REGISTRY.md` | 1.3.31 | 1.3.32 | Atualização documental candidata · Matheus Rodrigues |

Hashes SHA-256 do teste informados pelo aplicador local: anterior `19325e458aecb2a30009c4fec3e2facace1636810c599a6a33ec9ccff6f3262d`; novo `5fa2c97d3ad69794e34964b2d6b1b5362d30d8ae449038535769f7c7f8eb5460`. Não são hashes de um objeto Git confirmado. Nenhum novo caminho nesta correção: 365 versionados e quatro novos já previstos na R72 (369 esperados após commit 2/2). `backend/README.md` permanece na versão registrada R73, 1.19.31; não fornecido para esta atualização, sem presumir revisão independente do seu conteúdo. Aplicador e ZIP externos ao repositório.

---

## Atualização R73 — Retorno visual estável do carrinho (35.2)

**24/12/2026 · 0.21.0.** R72 aplicada e aprovada visualmente com ressalva de deslocamento durante confirmação. QA Windows R72: 95/95 direcionados, 1/1 PDV integrado, 2/2 Caixa/sessão, total 98/98 execuções; build aprovado, lint zero erros e dois avisos de dependências dos hooks `restore` e `lock` em AuthContext (pendentes de avaliação separada). Preservar log original. R73 expressamente autorizada para ajuste visual e QA direcionado.

**Escopo:** comandos normais em trânsito não exibem faixa de confirmação. Indicador discreto após 600 ms, com espaço reservado no status do catálogo e cabeçalho do painel estreito. Sem animação de dimensões. Avisos reais, resultado incerto, consulta explícita e descarte permanecem acessíveis, inclusive no painel aberto. Não alterar controlador, API, autenticação, permissões, bloqueio de comandos, preços, dados, dependências ou backend funcional. Valores só mudam mediante resposta confirmada. A desabilitação transitória de controles permanece. Teste browser retém uma requisição real para conferir geometria, indicador e bloqueio; regressão de recuperação por GET preservada. Tablet físico e homologação complementar pendentes.

**QA local direcionado:** após aplicar, na pasta backend: `npm run --prefix ../frontend lint`; `npm run --prefix ../frontend build`; `node --test integration/pdvIntegratedUi.test.js`. Usar laboratório fictício; para inspeção visual após build, `node integration/labQa.js --cash-integrated`. Não repetir motor/autenticação ou suítes não afetadas sem motivo. A candidata R73 e o QA local não equivalem a homologação comercial. Segundo commit da etapa 35 após aceite; última base Git confirmada `6c2128e3e0964793bce433c8ae6bf7cc76ea97df`. Etapa 36 depois; pagamentos 37. R37 e demais pendências preservadas.

---

### Inventário vigente R73 (somente caminhos alterados nesta revisão)

| Caminho | Anterior | Atual | Situação |
|---|---|---|---|
| `frontend/src/features/pdv/PdvIntegrated.jsx` | 0.2.0 | 0.2.1 | Modificado · Matheus Rodrigues |
| `frontend/src/features/pdv/pdv.css` | 0.1.14 | 0.1.15 | Modificado · Matheus Rodrigues |
| `backend/integration/pdvIntegratedUi.test.js` | 0.2.0 | 0.2.1 | Modificado · Matheus Rodrigues |
| `CHANGELOG.md` | 1.0.29 | 1.0.30 | Modificado · Matheus Rodrigues |
| `ROADMAP.md` | 1.0.29 | 1.0.30 | Modificado · Matheus Rodrigues |
| `FILE_REGISTRY.md` | 1.3.30 | 1.3.31 | Modificado · Matheus Rodrigues |
| `backend/README.md` | 1.19.30 | 1.19.31 | Modificado · Matheus Rodrigues |

## Atualização R72 — Carrinho integrado (candidata 35.2)

**24/12/2026 · 0.21.0.** R69/R70 aplicadas e QA local 91/91, commit 1/2 `6c2128e3e0964793bce433c8ae6bf7cc76ea97df` confirmado; fechamento R71, correção exclusivamente EOF de FILE_REGISTRY, 365/365 hashes na candidata consolidada. Matheus autorizou avançar diretamente no carrinho e dispensou o verificador isolado repetitivo. Candidata R71 conferida integralmente; HEAD/árvore limpa, inventário e hashes locais continuam obrigatórios no próprio aplicador, antes de gravar, com backup. Não houve conferência local R72 ainda, nem acesso remoto.

**Escopo R72:** controlador do carrinho temporário, transporte same-origin e validação da projeção recebida; comandos/recibos do servidor existente, sem enviar preço ou total, sem replay automático. Novo pedido explícito cria rascunho; inclusão, personalização parcial, acréscimos, ajuste de quantidade, remoção, limpeza, descarte, múltiplos rascunhos, modalidades autorizadas, contatos e observação geral na RAM da UI. Subtotal e snapshots devolvidos pelo servidor; taxa Delivery pendente. Catálogo, painel estreito, tela cheia e prévias QA preservados. AuthGate mantém apenas a memória temporária da mesma sessão durante suspensão; a tela de autenticação existente continua fechada quando offline, os dados não são exibidos novamente antes de GET autorizado do workspace. Logout/recusa/expiração/troca de escopo limpam ou bloqueiam a apresentação; recarga não recupera, referências abandonadas expiram no servidor. Limites e arquitetura R68/R71 preservados. Não alterar backend funcional, permissões, schema, dependências, lockfiles, versão global ou outros módulos. Confirmação, pedidos oficiais, pagamentos, impressão e produção seguem bloqueados.

**QA de engenharia:** 81/81 execuções direcionadas disponíveis (10 novos contratos/controlador, 66 regressões PDV/Caixa/tablet, 5 regras de acesso), sintaxe JS/JSX conferida. A tentativa incluindo auth-api teve 81 aprovadas e uma falha de importação por ausência de React; lint e Vite indisponíveis, integração browser bloqueada por ausência de Playwright Node; Node 22.16.0 fora da faixa aprovada. Não equivale a QA completo. No Windows, laboratório sintético: `npm run test:pdv:cart:ui:qa` na pasta backend, um build e regressões direcionadas de autenticação/Caixa; não repetir 91/91 backend inalterado ou 893/893 anteriores indiscriminadamente. Depois do QA, laboratório visual `npm run lab:qa:cash:integrated` (comando existente, recompila por padrão) ou `node integration/labQa.js --cash-integrated` se build acabado de validar e sem alterações. Homologação manual/Tablet físico, D01–D12, B01–B13, memória/cluster, R37 e demais pendências preservadas. Commit 2/2 só após aprovação: `feat(pdv): integra carrinho e personalizacao ao atendimento`. Etapa 36 pedidos, 37 pagamentos, release 0.22.0, etapas 38–71. Prazo 04/01/2027 risco alto.


### Inventário vigente da R72 (substitui apenas a situação dos caminhos abaixo)

| Caminho | Versão anterior | Nova versão | Situação |
|---|---|---|---|
| `CHANGELOG.md` | 1.0.28 | 1.0.29 | Modificado · Matheus Rodrigues |
| `FILE_REGISTRY.md` | 1.3.29 | 1.3.30 | Modificado · Matheus Rodrigues |
| `ROADMAP.md` | 1.0.28 | 1.0.29 | Modificado · Matheus Rodrigues |
| `backend/README.md` | 1.19.29 | 1.19.30 | Modificado · Matheus Rodrigues |
| `backend/integration/pdvIntegratedUi.test.js` | 0.1.1 | 0.2.0 | Modificado · Matheus Rodrigues |
| `backend/package.json` | 0.21.0 | 0.21.0 | Modificado · Matheus Rodrigues |
| `frontend/src/App.jsx` | 1.2.1 | 1.2.2 | Modificado · Matheus Rodrigues |
| `frontend/src/features/auth/context/AuthContext.jsx` | 1.3.2 | 1.3.3 | Modificado · Matheus Rodrigues |
| `frontend/src/features/cash/CashIntegrated.jsx` | 0.1.2 | 0.1.3 | Modificado · Matheus Rodrigues |
| `frontend/src/features/pdv/PdvCartPresentation.jsx` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/pdv/PdvCatalog.jsx` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |
| `frontend/src/features/pdv/PdvIntegrated.jsx` | 0.1.0 | 0.2.0 | Modificado · Matheus Rodrigues |
| `frontend/src/features/pdv/cartApi.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/pdv/cartController.js` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/src/features/pdv/pdv.css` | 0.1.13 | 0.1.14 | Modificado · Matheus Rodrigues |
| `frontend/tests/pdvCart.test.mjs` | — | 0.1.0 | Novo · Matheus Rodrigues |
| `frontend/tests/pdvIntegrated.test.mjs` | 0.1.0 | 0.1.1 | Modificado · Matheus Rodrigues |

---

## Atualização R70 — Estabilização do QA HTTP/MongoDB (35.1)

**24/12/2026 · 0.21.0.** R69 aplicada no Windows com preflight 359/359, 14 entradas conferidas, backup externo, oito modificados/seis novos. QA local: motor e regressões 83/83 (4,29 s), autenticação 7/7 (5,85 s), integração 0/1 (11,44 s), `fetch failed`/`ECONNRESET` sem identificação da requisição; 90/91 execuções. Preservar evidências originais e não tratar causa como confirmada no Windows. Matheus autorizou R70 exclusivamente para corrigir o teste e registros, sem código funcional.

**Correção:** `backend/integration/pdvCart.test.js` 0.1.0 → 0.1.1: cliente HTTP nativo de teste com `agent:false`, `Connection: close`, timeout por requisição, cookies isolados em RAM e origem loopback verificada. Sem redirecionamento ou repetição automática. Diagnóstico por sequência, método e rota sanitizada, sem corpos, cookies, credenciais ou valores da query. Todas as asserções comerciais preservadas, incluindo reinício do servidor na mesma porta, perda de rascunhos, persistência do catálogo, concorrência e revogação. Nenhum arquivo em src, frontend, schema, dependência, versão global ou lockfile alterado.

**Validação de engenharia R70:** cinco testes isolados do cliente HTTP aprovados (incluindo dez reinícios na mesma porta, sem repetição automática, cookies isolados, concorrência e erros sanitizados); sintaxe aprovada. A tentativa HTTP/MongoDB não iniciou o cenário por ausência do pacote `mongodb` neste ambiente Node 22.16.0. Não equivale a QA real.

**Validação e próximo passo:** verificar a base R69 completa (365 caminhos/hashes) antes de aplicar R70, inclusive `backend/src/auth/routes.js` omitido na listagem resumida recebida. Não presumir ausência nem sobrescrever divergência. Executar somente `npm run test:pdv:cart:mongodb` no laboratório Windows, sem build/frontend/navegador. Reutilizar 90 resultados aprovados da R69 se a base e as dependências estiverem preservadas. Não realizar commit antes do resultado e conferência Git. Commit 1/2 previsto `feat(pdv): valida carrinho e calcula valores no servidor`; 35.2 após autorização/gate. D10 e homologação complementar pendentes; sem venda/pagamento/produção. R37 e prazo de risco alto preservados.

---

## Atualização R69 — Motor de cálculos do PDV (candidata 35.1)

**24/12/2026 · 0.21.0.** R67 incluída nas Fontes, R68 aprovado com dois commits, limites e memória temporária. Gate Windows confirmado: HEAD `387f9fee31ff8c386b3c11a25c050692489a51d2`, árvore limpa, 359/359 caminhos, conteúdos HEAD, índice e hashes (142 exatos, 217 LF/CRLF), zero divergência. R65/R66 e 34.2 fechadas tecnicamente; QA consolidado anterior 893/893, não reexecutado integralmente. R69 candidata de backend; aplicação, QA local e commit pendentes.

**Escopo:** `/api/v1/pdv/workspaces` com rascunhos em RAM por sessão, dispositivo, operador, empresa/unidade/lab e expediente. Direitos 41–43 e 148/152 simultâneos, vetos, revisões de Caixa/Cardápio antes de publicação; sem exigir detalhes 81 ou ampliar permissões. Centavos inteiros, snapshots de inclusão, personalização parcial, extras somente em preparados, bloqueio de indisponíveis, subtotal separado da taxa futura, comandos/recibos deduplicados em RAM. Limites R68 e defensivos adicionais: 128 registros globais incluindo fechados até expiração, 512 recibos por workspace (último reservado para encerramento), 32 operações simultâneas por aplicação, 64 MiB estimados de estado retido (não RSS), dois workspaces ativos por sessão. Contenção retorna 409, sem fila ilimitada. Recibo indica revisão aplicada e projeção atual revalidada. Logout limpa RAM; revogação/expiração bloqueiam; estado abandonado expira. Reinício não recupera. Sem frontend, pedido, confirmação, venda, pagamento, taxa implícita, impressão, migração, dependência ou versão global alterados. Sem acesso remoto ou produção.

**QA engenharia:** `npm run test:pdv:cart` 83/83 (19 novos e 64 regressões de autorização/Caixa/Produtos), `npm run check` aprovado. Node 22.16.0 fora da faixa aprovada 24/26. `test:pdv:cart:auth` bloqueado na importação Express; `test:pdv:cart:mongodb` bloqueado na importação MongoDB. Não comprovam HTTP/MongoDB reais. No Windows, laboratório sintético, `npm run test:pdv:cart:qa`, sem build do frontend. Falha interrompe a sequência; não fazer commit antes de QA e conferência. D10 (interface) na 35.2; homologação integral D01–D12 e demais critérios pendentes. Próximo: aplicação, QA e commit `feat(pdv): valida carrinho e calcula valores no servidor`, gate e implementação 35.2 mediante autorização; 36, 37, release 0.22.0, 38–71. Meta 04/01/2027, risco alto. R37 e pendências anteriores preservadas.

---

**Inventário R69:**

| Caminho | Versão | Responsabilidade |
|---|---|---|
| `backend/src/pdv/model.js` | 0.1.0 | Motor de preços e projeção |
| `backend/src/pdv/workspaceStore.js` | 0.1.0 | Memória e limites |
| `backend/src/pdv/service.js` | 0.1.0 | Autorização e revalidação |
| `backend/src/pdv/routes.js` | 0.1.0 | Contratos HTTP |
| `backend/tests/pdvCart.test.js` | 0.1.0 | Testes motor/contexto |
| `backend/integration/pdvCart.test.js` | 0.1.0 | Integração HTTP/MongoDB |
| `backend/src/auth/service.js` | 0.21.1 | Contexto interno PDV |
| `backend/src/auth/routes.js` | 0.20.1 | Montagem e logout |
| `backend/integration/lab27.js` | 0.19.5 | Modo HTTP sem bundle |
| `backend/package.json` | 0.21.0 | JSON sem comentários; scripts QA |
| `CHANGELOG.md` | 1.0.27 | Histórico |
| `ROADMAP.md` | 1.0.27 | Planejamento |
| `FILE_REGISTRY.md` | 1.3.28 | Inventário |
| `backend/README.md` | 1.19.28 | Contrato |

## Atualização R66 — Correção direcionada do QA

**24/12/2026 — R66 (candidata de correção de QA, 0.21.0).** R65 aplicada e avaliação visual inicial positiva. Logs Windows R65: frontend 444/444; backend 354/354; PDV integrado 0/1; tablet direcionado 54/54; tablet navegador 1/1; prévia autenticada 3/3; Caixa integrado 7/7; MongoDB 26/26; Produtos/Cardápio 3/3. Total 892/893 execuções (há sobreposição); ESLint e builds aprovados. Sintaxe local R65 não confirmável pelo início truncado do log backend. Falha em `pdvIntegratedUi.test.js:37`: timeout ao localizar Carne QA. O seletor interno `has` incluía a região ancestral do catálogo, embora seja relativo a cada artigo. Corrigido para seletor relativo, mantendo identificação exata, unicidade, preços (normalização apenas de espaços), disponibilidade, ausência de botões comerciais, permissões, atualização, responsividade e reconexão. Acrescentada confirmação de recuperação do produto persistido após 403 e offline. Nenhum código funcional, permissão, banco, dependência ou layout alterado.

**QA direcionado:** Matheus autorizou R66 e priorização de testes conforme impacto: reutilizar resultados aprovados apenas quando a implementação e as verificações relacionadas permanecem válidas; manter cobertura crítica, reservar regressão ampla para releases e mudanças transversais. Reexecutar somente `npm run test:pdv:integrated:mongodb` no backend, em laboratório. R65 892/893 continua sendo o último resultado local até a reexecução. Não inferir aceite integral B01–B13, commit ou produção. HEAD anterior `c43e158`; R65/R66 sem commit confirmado. Pendências R63/R64, inclusive R37 documental, preservadas. Próximo: validar R66, conferir Git, homologar critérios de aceite restantes, consolidar etapa 34.2; etapa 35, 36, 37 e release 0.22.0; demais etapas 38–71 preservadas.

**QA de engenharia R66:** base R65 359/359 hashes e ZIP conferidos; `node --check` do teste alterado aprovado; frontend `node --test tests/pdvIntegrated.test.mjs tests/cashIntegrated.test.mjs` 15/15; reprodução em Chromium via Playwright Python com HTML isolado aprovou seletor antigo (0), corrigido (1), nome exato, espaços no preço, mudança de estado, retirada e remontagem do card. Não equivale a React/MongoDB reais. Tentativa do teste Node bloqueada por `ERR_MODULE_NOT_FOUND` do Playwright; Node 22.16.0 fora da faixa aprovada. Aplicador PowerShell não executado neste ambiente. Sem nova execução de suítes não afetadas.

---


## Atualização R65 — PDV integrado somente leitura (candidata)

**24/12/2026 · candidata 0.21.0.** R63 adicionada às Fontes; R64 aprovado e implementação R65 autorizada após gate local. HEAD confirmado `c43e1581252e7c99be7881dc1d108d850b6e0f13`, árvore limpa, 352/352 caminhos e hashes equivalentes (132 exatos, 220 LF/CRLF), nenhuma divergência. Base de engenharia conferida novamente com manifesto R62. QA anterior 34.1: 880/880 execuções consolidadas R60–R62, não é QA da integração R65.

**Escopo:** rota `/vendas` preservada, único controlador de Caixa existente; projeção operacional GET `/api/v1/products/menu` após Caixa aberto, verificação de sessão/empresa/unidade/operador, sem autoridade implícita. Catálogo compartilhado, filtros e agrupamento pelo tipo declarado, preço em centavos, disponibilidade real, extras em leitura; modo atendimento e painel responsivo. Nenhuma inclusão de item, pedido, número oficial, recebimento, impressão, nova API, nova permissão, backend comercial, schema, dependência ou versão global alterados. Preservar recuperação idempotente do Caixa/Cardápio já existente, que pode gravar marcadores em consultas; leituras não constituem transação conjunta. Prévia QA continua isolada.

**QA de engenharia:** Node 22.16.0 (fora da faixa local aprovada 24/26); 54/54 testes tablet/prévia, 15/15 contratos da integração/Caixa (9 novos e 6 existentes), `npm run check` aprovado, parser TypeScript de 9 JSX sem erros de sintaxe. Frontend 374 aprovados e 3 arquivos de teste não carregados por React ausente; backend 258 aprovados e 4 arquivos não carregados por Express/MongoDB ausentes. Totais locais não equivalem às suítes Windows completas. Lint e build bloqueados por executáveis ausentes; novo teste Playwright/MongoDB bloqueado na importação. Nenhum E2E ou build completo R65 comprovado. Primeira regressão direcionada anterior 45/57, ajustada para novos caminhos de componentes; 57/57 em segunda execução. Preservar logs, incluindo falha do comando auxiliar de parser por exitCode booleano corrigida na nova execução. Aplicador PowerShell não executado aqui. B01–B13 aguardam homologação integral. Commit, produção e aplicação local não realizados.

**Continuidade:** rodar `npm run test:pdv:integrated:mongodb` em backend e demais regressões, depois `npm run lab:qa:cash:integrated` para conferir catálogo persistido sintético. Sem commit até aceite. Etapa 35 (cálculos autoritativos), 36 (pedidos), 37 (pagamentos), release 0.22.0, 38–71 preservadas. Meta 04/01/2027, risco alto. R37 documental e demais pendências R63 permanecem. Não reabrir revisão geral de layout agora.

---


## Atualização R62 — estabilização dos testes de navegador 34.1

**24/12/2026 · candidata 0.21.0.** R61 aplicada: check aprovado, MongoDB 26/26 (incluindo 30.3.4), tablet UI 0/1 (timeout em Observações do pedido após reabrir carrinho), PDV autenticado 2/3 (header não visível imediatamente após sair da tela cheia); builds normal e QA aprovados. Consolidado histórico R60/R61 878/880 execuções, não testes únicos. R62 expressamente autorizada para testes e diagnóstico, sem alteração funcional.

**Correções:** reproduzido no Chromium isolado que o label exato envolvendo textarea deixa de corresponder quando seu defaultValue vira texto filho; seletor por papel textbox e nome acessível exato mantém correspondência. Aguardar aba pressionada e região correspondente, comparar todos os cinco campos preenchidos e observações antes/depois da remontagem, após troca de rascunho e mudança de largura/modalidade; verificar novo rascunho vazio. Autenticado verifica também observação após alternar abas e Salão. Tela cheia aguarda botão habilitado e aria-pressed esperado, restauração do cabeçalho e saída nativa efetiva; preserva asserções de menu, Lab, geometria e testes nativos. Diagnóstico estrutural em caso de falha, sem conteúdo do cliente. Sem alteração de produção, interface, permissões, APIs, banco ou dependências.

**QA R62:** 352/352 hashes R61 conferidos; npm run check exit 0; test:pdv:tablet 54/54; Chromium via Python com HTML isolado confirmou seletor antigo falhando, novo papel/nome preservando valor após três remontagens simuladas, entrada/saída nativa e fallback usando controlador real. Primeira execução do fixture falhou no segundo cenário por reutilização de contexto JS; corrigida criando nova página, log original preservado. Não comprova React nem E2E completo. Dois arquivos de navegador bloqueados na importação por ausência de Playwright Node (MongoDB também não configurado); Node 22.16.0 fora da faixa aprovada. Aplicador Windows não executado. Reexecutar check e ambas suítes de navegador no Lab; Git completo e commit pendentes. Preservar logs R60/R61, evidências R62 e recuperação documental R37. 34.2 somente após QA e autorização.

---


## Atualização R61 — correção do QA consolidado 34.1

**24/12/2026 · candidata 0.21.0.** R60 aplicada e aceite visual geral informado pelo responsável. QA local R60 (Node v26.13.1 informado no frontend): 877/880 execuções aprovadas, incluindo frontend 435/435, backend 354/354, PDV direcionado 54/54, tablet navegador 0/1, PDV autenticado 2/3, MongoDB 25/26, Caixa integrado 7/7; ESLint e builds normais/QA aprovados; início de check backend não disponível. Aviso Vite de bundle principal 751,93 kB não impeditivo. Git parcial: 11 modificados e 9 novos; saída diff/check e HEAD truncada. R61 expressamente autorizada, somente testes e documentação. Seletores de categorias limitados à faixa Categorias; cabeçalhos por heading, sem seleção arbitrária por índice. Verificações existentes preservadas; checagem de unicidade e aria-pressed adicionada. Expectativa de catálogo verifica os 12 identificadores editáveis e o conjunto completo, incluindo direitos 77/78/81 aprovados na etapa 33.2. Sem alteração de permissões, aplicação, API, banco, dependências ou outros módulos.

**QA R61:** 352/352 hashes de R60 conferidos; npm run check exit 0; test:pdv:tablet 54/54; verificação direta de jobOptions e IDs 77/78/81, recusa individual simulada e manageJobs falso; Chromium com HTML isolado confirmou distinção dos três nomes duplicados (não React). Tentativa de executar os três arquivos de integração bloqueada na importação por ausência de Playwright Node e MongoDB; não se declara resolução das três falhas no Windows. Node 22.16.0 local fora da faixa aprovada. Aplicador Windows não executado. Preservar logs originais R60 e evidências R61. Reexecutar check, tablet UI, PDV UI MongoDB, MongoDB completo; manter QA e commit bloqueados até aprovação e Git completo. Sem implantação. Recuperação documental R37 continua pendente. Próxima etapa 34.2 após fechamento.

---


## Atualização R60 — refinamentos de fechamento da prévia PDV

**24/12/2026 · candidata 0.21.0.** R59 aplicada e avaliação visual positiva no computador pelo responsável, com correções solicitadas; R60 autorizada expressamente. Botão Voltar aos produtos oculto no carrinho lateral mediante consulta ao contêiner externo nomeado do PDV, preservado quando o catálogo está encoberto. Acréscimos por unidade inicialmente recolhidos na personalização (details/summary nativo, acessível por toque e teclado); contador de selecionados, valores, quantidades, snapshots, disponibilidade e regras existentes preservados. Pagamento fictício inicia com saldo restante efetivamente preenchido, aceita edição parcial e atualiza para o saldo após registro; apagar deliberadamente o campo bloqueia o registro até informar valor válido. Não altera cálculo de troco, conferência Pix/maquininha, direitos ou transições do modelo. Pedidos em andamento exibe mensagem adequada para filtro sem resultados, inclusive quando há pedidos em outra modalidade. Módulo Pedidos segue não operacional; etapa 36 terá base única compartilhada com PDV e etapa 37 pagamentos reais. Nenhuma operação comercial real, API, banco, dependência, permissão, tema global ou outro módulo alterado.

**QA:** 352/352 hashes da base R59 conferidos; 54/54 testes direcionados (incluindo quatro novos contratos/modelo); frontend 365 aprovados e três falhas de carregamento React; check backend exit 0; parser/transpilação JSX TypeScript e tinycss2 sem erros de nível superior, sintaxe dos testes alterados aprovada. Chromium headless/Playwright Python, HTML isolado com CSS real: sete larguras para visibilidade do botão incluindo fronteira externa de 800/801 px CSS, dois cenários de abertura/recolhimento de acréscimos, três cenários de botão visível no portal tablet (12 verificações). Não comprova renderização React completa. E2E autenticado atualizado para testar campo preenchido, saldo parcial, edição vazia, acréscimos recolhidos e filtro vazio; ainda bloqueado por dependências. Lint/build exit 127 por ausência ESLint/Vite; QA navegador autenticado bloqueado no build, tablet UI bloqueado por ausência Playwright Node. Node 22.16.0 fora da faixa 24/26 aprovada. Aplicador Windows não executado. Sem commit ou implantação. Pendências: aplicação e aceite R60, regressão tablet/computador, QA consolidado 34.1, recuperação R37, commit R49–R60, etapa 34.2 após aceite.

---


## Atualização R59 — harmonização do PDV no computador

**24/12/2026 · candidata 0.21.0.** R58 aplicada e funcionamento da tela cheia confirmado pelo responsável; capturas do desktop mostram a prévia anterior, conforme decisão de preservar o PC durante o refinamento do tablet. R59 autorizada expressamente para compartilhar as melhorias visuais e de navegação, preservando carrinho lateral, atalhos e funcionalidades. Catálogo, busca, filtros contextuais, ordenação padrão por categoria, expansão/recolhimento, rolagem, retorno ao topo, rascunhos compactos, paleta e abas Delivery agora são compartilhados. Modo Salão com nome opcional, viagem e observações. Carrinho lateral desktop compacto, com adaptação à largura interna do painel (400 px CSS para layout em linha no intervalo estreito; abaixo disso, quebra de linha); confirmar/receber lado a lado quando couber. Clique no corpo do card continua adicionando no desktop; lápis e F2 preservados. Tablet mantém botão + e painel inferior; tela cheia nativa reutiliza controlador R58 em ambos, com alternativa interna quando recusada. Não altera modelo, dependências, APIs comerciais, banco, pagamento, tema global ou demais módulos. Prévia continua QA isolado, sem transações reais.

**QA:** base R58 352/352 hashes conferidos; 50/50 testes direcionados; frontend 361 aprovações e três falhas de carregamento React; check backend exit 0; parser JSX e tinycss2 sem erros de nível superior; lint/build exit 127 por ausência ESLint/Vite; QA autenticado desktop bloqueado no build, Playwright tablet bloqueado por pacote ausente. Chromium/Playwright Python com DOM HTML ilustrativo e CSS real: quatro resoluções (1024×768, 1280×800, 1366×768, 1920×1080) sem overflow horizontal no catálogo e carrinho, painéis lado a lado, rodapé dentro do carrinho, cores conforme especificadas e controles dentro dos itens. Não comprova integração React ou homologação física. Teste E2E desktop atualizado para agrupamento e campos Delivery, ainda não executado. Node 22.16.0, fora da faixa aprovada 24/26. Aplicador Windows não executado. Sem commit ou implantação. Pendências: homologação visual desktop, regressão tablet, QA completo, recuperação R37 e commit R49–R59. Próxima etapa técnica 34.2 após fechamento de 34.1.

---


## Atualização R58 — tela cheia nativa do PDV

**24/12/2026 · candidata 0.21.0.** R57 aprovada visualmente pelo responsável nas capturas 107–108.jpg; usuário autorizou expressamente a R58. Modo atendimento interno preservado; botão solicita Fullscreen API nativa apenas na variante tablet/celular, diretamente no clique, com alvo document.documentElement para manter aviso QA, diálogos e portais no body visíveis. Se indisponível ou recusada, mantém modo interno e informa a limitação. Saída externa sincroniza o estado interno; recusa de saída mantém o modo e permite nova tentativa. Bloqueio durante transição e limpeza na desmontagem; não encerra tela cheia de outro elemento. Shell usa 100dvh, dimensões reais da janela e safe-area em tela cheia; ResizeObserver e regras responsivas existentes preservados. O Android pode recusar ou abandonar fullscreen em tela dividida; não há garantia de ocultar barras do sistema ou manter duas janelas nessa condição. Nenhum controle sobre aplicativos externos. Não altera PWA, layout desktop, modelo, carrinho, filtros, rascunhos, pagamento, dependências, servidor, APIs, banco ou tema global. Refinamento de demais telas adiado por decisão do usuário; fluxo comercial de pagamento continua nas etapas previstas.

**QA:** 351/351 hashes da base R57; 49/49 testes direcionados (seis novos), check backend exit 0, parser JSX e tinycss2 sem erros de nível superior. Frontend 360 aprovações e três falhas de carregamento React; lint/build exit 127 (ESLint/Vite ausentes); Playwright Node exit 1 (pacote ausente). Chromium/Playwright Python: primeira tentativa HTTP local bloqueada pelo ambiente, log preservado; fixture offline com código real do controlador e CSS do shell, quatro cenários aprovados: fullscreen nativo em 300/600/800 px CSS, diálogo modal visível no elemento fullscreen, saída externa e pelo botão, retorno sem perder campos ilustrativos; fallback desabilitado e redimensionamento. Não é execução da aplicação React nem teste físico de Chrome Android em tela dividida. Aplicador Windows não executado. Sem commit ou implantação. Pendências: homologação física R58, QA completo da aplicação, revisão desktop, R37 documental e commit R49–R58. Próxima etapa técnica 34.2 após fechamento de 34.1.

---


## Atualização R57 — tela dividida e alinhamento dos filtros

**24/12/2026 · candidata 0.21.0.** R56 aplicada, conforme capturas 100–102.jpg; usuário autorizou ajustes de responsividade para uso em metade da tela do tablet e alinhamento dos filtros contextuais. Pagamento reservado para avaliação posterior; layout do computador preservado. Tablet: espaço fixo de 122 px CSS e altura de 44 px no seletor contextual, rótulo Recheio/Marca dentro do próprio seletor e nome acessível; slot reservado quando não há filtro aplicável, sem controle vazio visível. Em largura de até 480 px, categorias horizontalmente roláveis, Ordenar e Expandir/Recolher fixos à direita na primeira linha, filtro contextual em segunda linha apenas quando aplicável (não reservar uma linha vazia no filtro Todos). Gutter de rolagem estável quando suportado evita deslocamento por barra de rolagem. Cabeçalho do pedido alinha ações à direita; cabeçalho do PDV estreito usa duas colunas e duas linhas, sem esconder funções. Modelo, regras, preços, carrinho, pagamento, servidor, APIs, banco, dependências e tema global preservados.

**QA:** 351/351 hashes da base R56 conferidos; 43/43 testes direcionados (modelo, HTTP e contratos estáticos), backend check exit 0, parser JSX e tinycss2 sem erros de nível superior. Frontend 354 aprovados e três falhas de carregamento React; ESLint e build exit 127 por dependências ausentes; Playwright Node exit 1 por pacote ausente. Chromium/Playwright Python em fixture HTML isolada: 24 combinações de seis resoluções e quatro categorias, mais cinco verificações do carrinho, inclusive 300 px CSS; posições e tamanhos de Ordenar, expansão e categorias estáveis em cada largura, alvos de 44 px, sem overflow horizontal geral, ações do pedido alinhadas à direita. Não comprova integração React, teclado real, tablet físico nem regressão desktop. Aplicador Windows não executado. Sem commit ou implantação. Pendências: revisão visual do pagamento, homologação do tablet e celular, revisão computador, QA consolidado, R37 documental e commit R49–R57. Próxima etapa técnica 34.2 após fechamento 34.1.

---


## Atualização R56 — barra compacta e contraste de interação

**24/12/2026 · candidata 0.21.0.** R55 aplicada conforme capturas 85–86.jpg; contraste geral aceito, com falha de legibilidade do cabeçalho em interação e espaço desperdiçado nos controles. Escopo R56 expressamente autorizado. Substitui início expandido da R55 por categorias principais recolhidas; subdivisões inicialmente abertas. Controle único de expansão na barra de filtros: quando todos os grupos estão abertos, recolhe todos; caso contrário, expande todos. Fora da busca, alcance global do catálogo, como R55; durante a busca, alcance dos resultados. Oculto nas ordenações planas e sem resultados. Selecionar categoria ou filtro contextual revela os grupos correspondentes sem redefinir as demais escolhas. Busca temporária e restauração de estado preservadas. Ordenar abre seletor nativo, com nome acessível; texto visível acima de 480 px da área PDV, somente ícone até 480 px. Categorias têm rolagem horizontal quando necessário; filtro contextual ocupa segunda linha apenas em largura estreita. Alvos de toque de 44 px. Cabeçalho principal verde #086B59 com texto branco em hover/active/focus; subgrupo verde claro #DCECE4 e texto #20332E; foco visível preservado. Paleta R55, rascunhos, carrinho, modelo, regras, APIs, banco, dependências, servidor e ramo desktop preservados. Sem modo celular comercial novo; responsividade da prévia tablet em largura de celular.

**QA:** 351/351 hashes brutos da base R55, 41/41 direcionados (modelo, HTTP, contratos estáticos), check backend exit 0, parser JSX TypeScript e tinycss2 sem erros de nível superior. Frontend 352 aprovações e três falhas de carregamento React; build/ESLint exit 127 por dependências ausentes; Playwright Node exit 1 por pacote ausente. Chromium/Playwright Python em fixture HTML isolada: 20 combinações em cinco resoluções, filtros Todos/Salgados/Bebidas e estados inicial/reaberto; dimensões, ausência de overflow do catálogo e contraste computado em hover, pressionamento e foco. Não comprova eventos React ou homologação física. Aplicador Windows não executado. Sem commit ou implantação. R37 documental, QA autenticado, revisão PC e commit consolidado pendentes. Próximo passo: aplicar e homologar R56, depois concluir QA e revisão PC.

---


## Atualização R55 — rascunhos, categorias recolhíveis e contraste do tablet

**24/12/2026 · candidata 0.21.0.** R54 aplicada conforme capturas 79–80.jpg e agrupamento aprovado visualmente; sem homologação integral ou commit confirmado. Responsável autorizou expressamente R55. Supera a decisão R52 de mover rascunhos para a tela sobreposta: barra exclusivamente no catálogo, inclusive com painel modal aberto (fundo inerte); número, modalidade, quantidade de unidades; nome do cliente permanece no título e nome acessível. Novo pedido fora da rolagem horizontal. Rascunhos e dados mantidos no modelo atual. Categorias e subdivisões abertas inicialmente, títulos acionáveis com setas e aria-expanded, controles Expandir tudo e Recolher tudo. Fora da pesquisa, controles globais afetam o catálogo ativo completo, inclusive grupos filtrados; durante a pesquisa, estado temporário separado e resultados abertos a cada mudança do texto; ao limpar, restaura estado normal. Alternar cards/lista, adicionar ou abrir carrinho não redefine as seções. Sem persistência nova. Ordenações planas preservadas. Paleta local tablet: catálogo #E2E6E5, cards #FFFFFF, borda #AAB7B2, verde #013E34, terracota #D1623A com texto #171717 nos filtros, verde suave #DDF2EB, grafite #20332E. Novo pedido com terracota escurecido, descarte vermelho. Indisponíveis permanecem visualmente distintos. Tema global, layout do computador, regras comerciais, APIs, banco, dependências, servidor e DanceManager preservados no escopo. Não implica regressão desktop homologada.

**QA:** base R54 351/351 hashes brutos; 38/38 testes direcionados (modelo, HTTP e contratos estáticos), check backend exit 0, parser TypeScript JSX e tinycss2 sem erros de nível superior. Frontend 349 aprovados, três falhas de carregamento por React ausente; build/ESLint exit 127 por Vite/ESLint ausentes e Playwright Node bloqueado. Chromium em fixture HTML isolada com CSS real e dados agrupados R54: 10 combinações de cinco resoluções e dois modos, cores computadas, controles de expansão >=44 px, rascunhos e Novo pedido sem sobreposição, 52 produtos. Não comprova eventos React nem homologação física. Aplicador Windows não executado. R37 documental, QA autenticado, revisão PC e commit R49–R55 pendentes. Próximo passo: aplicar e homologar R55.

---


## Atualização R54 — catálogo agrupado no tablet

**24/12/2026 · candidata 0.21.0.** R53 aplicada conforme capturas físicas 71–74.jpg, sem aceite integral ou commit confirmado. Responsável aprovou explicitamente a R54 com agrupamento em cards e lista, Por categoria como padrão do tablet, filtro contextual ao lado da ordenação. Categorias principais preservam os nomes cadastrados (Salgados, Doces, Bebidas); sequência inicial nessa ordem, categorias adicionais em ordem alfabética. Subgrupos usam recheio principal cadastrado ou marca de bebida, ordenados pelo menor código ativo do catálogo completo para manter sequência estável ao filtrar (Carne, Frango etc.); produtos em cada grupo em ordem alfabética com desempate por código. Ausência de classificação tem seção própria; categorias sem resultados não aparecem. Agrupamento posterior à pesquisa e filtros existentes, sem duplicar catálogo, renumerar, alterar preços ou inferir recheios. Indisponíveis ativos continuam visíveis e bloqueados; inativos omitidos. Alfabética e Código continuam opções planas. Cabeçalhos compactos e controles contextuais na mesma linha quando houver espaço, com quebra responsiva. Mantidos rolagem e seta R53, carrinho R52 e layout/ordenação do computador. Sem nova regra comercial, API, banco, servidor, dependência ou persistência. Sequência e nomes comerciais definitivos ainda dependem do cardápio oficial.

**QA:** 351/351 hashes R53 conferidos; 35/35 direcionados e check backend aprovados, parsing JSX/CSS sem erros; frontend 346 aprovados, três falhas de carregamento por React ausente. Chromium com dados do agrupador real e HTML isolado/CSS real: 20 combinações de cinco resoluções, modos e filtros, sem rolagem horizontal; 52 produtos ativos no catálogo completo. Não comprova React nem interação física. Build, ESLint e Playwright da aplicação bloqueados por dependências ausentes. Aplicador Windows não executado. QA final, validação física, revisão PC e commit R49–R54 pendentes; manter R37 como pendência documental. Próxima etapa 34.2 após fechamento autorizado.

---


## Atualização R53 — catálogo dinâmico no tablet

**24/12/2026 · candidata 0.21.0.** Após captura física do catálogo R52 (58.jpg), responsável autorizou R53 para otimizar espaço e rolagem. Mantido escopo exclusivo do laboratório tablet; computador preservado por decisão técnica para avaliação posterior. Pesquisa fixa ao lado de Produtos em larguras suficientes; em telas estreitas quebra para outra linha. Categorias com rolagem horizontal, ordenação compacta à direita, filtros contextuais e grade/lista na mesma rolagem vertical, sem fixar categorias. Seta com toque de 44 px após 160 px de rolagem, ao lado da barra do carrinho em região estreita e no cabeçalho em região larga, sem sobrepor cards. Retorno suave (instantâneo com preferência de movimento reduzido). Alterar pesquisa, categoria, detalhe, ordenação ou visualização retorna ao início; mudar o pedido não altera filtros nem força rolagem. Preservadas regras de catálogo e R52, sem mudança de API, banco, servidor, dependências ou versão global. Não equivale a aprovação integral da R52.

**QA:** 351/351 hashes R52 conferidos; 31/31 testes direcionados e check backend aprovados; parsing JSX/CSS sem erros. Frontend: 342 aprovados, três falhas de carregamento por React ausente. Chromium com HTML isolado e CSS real: cinco resoluções, categorias saem da área visível, cabeçalho permanece, seta não encobre cards e retorna ao início. Não comprova React ou interação física. Build, ESLint e Playwright da aplicação bloqueados por dependências ausentes. Aplicador Windows não executado. QA final, validação física e commit R49–R53 pendentes; manter R37 como pendência documental. Próxima etapa 34.2 após fechamento autorizado.

---


## Atualização R52 — tela sobreposta integral e carrinho compacto

**24/12/2026 · candidata 0.21.0.** R51 aplicada e demonstrada em duas capturas físicas pelo responsável. Falha: escurecimento e altura limitados a `pdv-columns`, sem alcançar cabeçalho e rascunhos. QA isolado R51 não detectou a limitação. Após discussão e aprovação explícita, R52 substitui essa sobreposição por portal React no body com semântica modal nativa e visual bottom sheet, exclusivo da entrada tablet em região de até 800 CSS px. Altura inicial de 80dvh e expandida de 100dvh; backdrop de 58% em toda a viewport do aplicativo, bloqueio nativo do fundo e retorno por botão, gesto ou Escape. Barras do rascunho e Novo pedido movidas para dentro do painel enquanto aberto; barra verde redundante oculta. Rascunhos continuam no mesmo reducer. Itens compactos em quatro colunas quando viewport superior a 480 CSS px, com fallback em múltiplas linhas em larguras menores e mínimo de toque de 44 px. Personalizações, preço unitário, total, indisponibilidade e observações permanecem. Abas Itens/Informações e Salão R51 preservados. Em altura muito baixa, rolagem do painel permite alcançar controles; teclado Android e rotação real ainda exigem validação. Computador e tablet largo mantêm layout lateral e lógica existente. Nenhuma regra comercial, API, banco, servidor ou dependência alterada.

**QA:** 351/351 hashes da R51 conferidos, 29/29 testes direcionados e check backend aprovados; parsing JSX/CSS aprovado; frontend 340 aprovações, três erros por React ausente. Chromium com estrutura HTML isolada e CSS real: cinco tamanhos estreitos × duas subseções, mais cenário largo; cobertura da viewport, backdrop real verificado por pixel e hit-test, expansão/recolhimento nativos e geometria. Em 600×1024, painel 819 px, linhas simples 55 px. Não comprova React, eventos, teclado Android, homologação ou regressão PC completa. Build, lint e teste de navegador da aplicação bloqueados por dependências ausentes neste ambiente. Aplicador Windows não executado. R49–R52 sem commit confirmado, QA físico e autenticado pendentes; preservar pendência R37. Próxima etapa 34.2 somente após fechamento autorizado. Versão global mantida.

---


## Atualização R51 — refinamento do PDV no tablet

**24/12/2026 · candidata 0.21.0.** R50 aplicada e demonstrada em capturas físicas pelo responsável, sem aceite integral ou commit confirmado. Autorização explícita R51 após prévias: duas subseções horizontais compactas (Itens e Informações) abaixo de Salão/Delivery, maior margem vertical, botão + suave e ocupando a área abaixo do lápis, tela sobreposta mais alta com fundo escurecido, Salão simples e ações de limpeza/descarte próximas. Substitui o layout simultâneo em colunas de R50 na entrada visual tablet; não altera regras nem layout de PC.

Delivery abre em Itens; Informações reúne Cliente, Entrega e Observações, mantendo valores do rascunho e sinalizando dados obrigatórios pendentes. Salão/Viagem não exibem abas, nome opcional no topo do conteúdo, viagem abaixo, observações após itens. Subtotal e confirmação preservados. Abas juntas ocupam aproximadamente metade da largura disponível, mínimo ajustado para toque de 44 px, margem vertical de 16 px (12 em largura muito pequena). Tela ocupa 80dvh, limitada à região disponível, com expansão e recolhimento existentes; máscara escura sobre catálogo impede toque acidental enquanto painel aberto. Em altura muito baixa, rodapé participa da rolagem para manter acesso. Em largura maior mantém carrinho lateral. Entrada PC mantém comportamento anterior. Sem alteração de servidor, APIs, modelo, dependências, dados reais ou permissões.

**QA:** 351/351 hashes da R50 conferidos, 27/27 testes direcionados, sintaxe backend e parsing JSX/CSS aprovados; regressão frontend 338 aprovados e três erros de carregamento React ausente; Chromium isolado: cinco resoluções e duas subseções (10 combinações), 260 inspeções dos cards. Build, lint e Playwright da aplicação indisponíveis neste ambiente; aplicação Windows, QA físico e commit R49/R50/R51 pendentes. Preservar demais pendências, inclusive R37 e homologação autenticada. Versão global mantida.

---


## Atualização R50 — usabilidade do PDV no tablet

**24/12/2026 · candidata 0.21.0.** R49 executada no Galaxy Tab A11 por relato e capturas do responsável; HTTP 200 no PC e conexão física confirmada após regra temporária e restrita de firewall na interface Wi-Fi com perfil Public. Remover a regra ao finalizar. Não registrar endereços privados, identificadores pessoais ou segredos nas Fontes. Não há commit R49 confirmado. HEAD informado continua `d6ab32e4f13a3202c647ae44d431cfe8f410fe80`. O catálogo foi bem recebido; o responsável solicitou botão + separado do lápis no tablet, melhoria da barra superior de rascunhos e visualização de itens e dados do cliente em uma segunda tela sobreposta, subindo de baixo para cima. Autorização explícita R50 após prévias visuais.

R50 restringe o novo comportamento à entrada visual do tablet (`initialDevice=tablet`), com card passivo, + e lápis separados, inclusive lista, e botão Novo pedido fora da rolagem dos rascunhos. Em largura útil até 800 px, o pedido sobe sobre o catálogo preservado, altura inicial 84% da região, expansão para 100%, recolhimento por botão ou gesto na alça. Não é janela modal: a área acima continua interativa; nenhum dado é apagado ao recolher. Campos de cliente/entrega e itens em regiões de rolagem próprias, lado a lado a partir de 540 px úteis; abaixo disso, empilhados. Seções de cliente/entrega e observações recolhíveis, modalidade e subtotal/ações preservados. Em largura maior mantém carrinho lateral; computador mantém inclusão por clique. Sem alteração da central de pedidos confirmados, regras, modelo, servidor estático, autenticação, API, banco, dependências ou lockfiles. Sem implementar taxa de entrega. Animação respeita preferência de movimento reduzido. Nenhuma sincronização ou venda real.

**QA:** base R49 reconstruída 351/351 hashes conferidos. Teste direcionado 25/25, sintaxe backend e parsing JSX/CSS aprovados. Regressão frontend 336 aprovações e três falhas de carregamento por React ausente (mesmas da R49). Chromium em estrutura HTML isolada, CSS real: cinco resoluções, dez combinações de painel, 52 cards por resolução (260 inspeções de preço e controles). Teste de navegador React preparado, não executado por dependências ausentes; build e lint indisponíveis neste ambiente. Node 22.16.0 fora da faixa aprovada. Preflight local, aplicação, QA real, nova homologação física e commit R49/R50 pendentes. Preservar logs e ressalvas R43–R49, R37 ausente, sem autorizar 34.2 ou implantação.

---


## Atualização R49 — laboratório visual do PDV para tablet

**24/12/2026 · candidata 0.21.0.** R48 confirmou HEAD `d6ab32e4f13a3202c647ae44d431cfe8f410fe80`, retorno visual positivo e árvore limpa; QA final autenticado ainda sem logs locais. Matheus confirmou PC e tablet na mesma rede Wi-Fi privada e Chrome instalado, autorizando exclusivamente laboratório visual em rede. Tablet Samsung Galaxy Tab A11 SM-X133, Android 17/One UI 9.0 conforme captura. Sem registrar série, MAC ou endereços da rede real. Candidata R47 reconstruída: 343/343 hashes brutos do manifesto conferidos; equivalência com commit local depende do preflight.

R49 adiciona entrada e build separados `qa-pdv-tablet`, reutilizando a simulação R47, iniciando em Delivery (inclusive após reiniciar prévia), com operador fictício e aviso permanente de dados fictícios. Sem login, autenticação, sincronização, persistência comercial ou banco. Sem modificar rotas, políticas HTTP, Lab autenticado ou dependências/lockfiles. HTTP somente para essa demonstração sem credenciais; HTTPS confiável e sessão própria serão necessários para integração futura. Servidor Node separado, IPv4 privado explícito pertencente à interface local, tablet na mesma sub-rede, porta 8085 por padrão, origem de conexão permitida apenas do PC e tablet, Host exato, sem confiar em cabeçalhos de proxy. GET/HEAD somente, mapa de HTML e JS/CSS do build temporário, sem API, diretório do projeto, arquivos públicos, sourcemaps, cache ou conexões iniciadas pelo JS (CSP). Controle por IP não é autenticação nem proteção criptográfica; rede privada confiável e dados fictícios obrigatórios. Não desativar firewall, não expor Tailscale/roteador, não transmitir dados reais. Servidor encerra com Ctrl+C e tenta limpar pasta temporária; remover eventual regra de firewall manual. Cenário offline é simulado; não comprova perda/reconexão de sessão real.

**QA da candidata:** 23/23 testes direcionados (18 existentes + 5 novos, incluindo HTTP loopback real, origens distintas e encerramento); check aprovado. Frontend 334 aprovações, três falhas de carregamento conhecidas por React ausente. Node 22.16.0 fora da faixa do projeto; lint, build normal e teste de navegador bloqueados por dependências ausentes. Não homologado no Windows/tablet. Manter logs originais. A aplicação, aceite físico, QA final autenticado 34.1 e commit da R49 pendem. Nenhuma alteração em produção ou 34.2 autorizada. Preservar todas as pendências R43/R48/R37. Meta 04/01/2027, risco alto.

---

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

# Inventário de arquivos e responsabilidades

**ERP Company · FoodManager | Versão documental 1.3.10 | 24/12/2026**

**Estado histórico — R27:** Produtos, Acréscimos, Preços e Cardápio: 31.1–32.2 commitados; aceite funcional do Cardápio e atualização das Fontes R26 confirmados pelo responsável em 22/12/2026. QA local da base 0.19.1: 814/814 execuções aprovadas, com sobreposição; frontend 364, backend 336, MongoDB 26, QA rápido 76, fixtures Lab 6, MongoDB Produtos 3 e navegador integrado 3. Lint, build e Lab aprovados; aviso de bundle 750,94 kB não bloqueante. Não somar resultados de outras revisões. 32.3 autorizado: versão do produto 0.20.0 preparada nesta entrega candidata a QA. Frontend e backend devem ser aplicados juntos. A versão 0.19.1 continua sendo a última confirmada no Git até a aplicação, validação e novo commit. Base informada `a4708b67d2aa92ac66a59085a0a4edb72e546104`; reconstrução ZIP 6bba665 + R21 + 32.1 + 32.2, hashes dos manifestos conferidos e 321 caminhos coincidentes com a cópia de trabalho. Preflight obrigatório; não equivale a conferir HEAD integral do PC. Sem consulta remota, mudança de lógica, dependências, schema, migração ou implantação.

**Estado histórico R31:** base 0.20.0, fb04f9c; 33.1 candidata a QA. Seis novos caminhos e nove alterados; inventário de 327 arquivos. Metadados legados preservados; campos de versão dos JSON não mudam.

**Estado histórico R35:** base 0.20.0, `6e395a7`; 327 caminhos conferidos localmente sem divergências. Candidata de integração 33.2: 8 novos caminhos, 17 modificados, nenhum excluído; 335 caminhos. Aceite/QA integrado/commit pendentes.

**Estado histórico R36:** R35 aplicada e QA local 753/753 execuções sobrepostas; lint bloqueado por consulta inicial síncrona no efeito do Caixa. Correção autorizada: adiar consulta e cancelar temporizador na limpeza; teste direcionado e inventário. Três modificados, 335 caminhos mantidos; aplicação, lint/build e QA local da correção, aceite integrado e commit pendentes.

**R38 — 23/12/2026.** Base comercial 0.20.0, HEAD `1f7d3d42a6b4157df27a3381570f310c9fb2097d`, 335/335 caminhos e zero divergências no relatório local; ZIP Git archive recebido e CRC/comentário conferidos. Etapa 33.3 previamente autorizada. Candidata de integração: abertura persistida dispara restauração somente de produtos/acréscimos ativos `next` cujo bloqueio antecede o instante real de abertura; revisão única de catálogo, marcador por expediente (inclusive vazio), trilha de auditoria por item e recuperação por consulta autenticada, sem novo endpoint ou concessão de direitos. Sessões antigas sem marcador não são reprocessadas. Lab de Caixa passa a semear 53 produtos e 4 acréscimos fictícios, com um produto e um acréscimo em `next`. Sem mudanças de versão global, dependência, coleção, índice, migração ou dados comerciais. Aplicação, QA real MongoDB/Chromium, lint/build, aceite e commit pendentes; 33.4 QA integrado e 33.5 consolidação 0.21.0 permanecem. Preservar 34–71, R29 e pendências anteriores; meta 04/01/2027, risco alto. R37 foi informado na conversa mas o ZIP documental R37 não foi recuperado neste chat; nenhum registro intermediário de QA inventado.

**R40 — 23/12/2026.** 33.3 fechada tecnicamente em `ce0551df6e448d37703db85bd38099fca9380cc5`, main e árvore limpa conforme relato local R39; QA local R38 833/833 execuções sobrepostas, 17/17 hashes positivos por relato, sintaxe/lint/build e Lab aprovados no escopo registrado. Aceite manual agrupado pendente. Matheus autorizou 33.4. Base de desenvolvimento reconstruída do ZIP integral 1f7d3d4 e incremental R38 com CRC e hashes 335+17 conferidos; equivalência integral ao novo HEAD depende de preflight local. Candidata QA 33.4: três novos cenários integrados e extensão do cenário existente de permissões, um teste de unidade do decorador de falhas, recriação HTTP e recuperação explícita da auditoria em laboratório isolado, sem alteração em `src/` comercial, frontend, versão global, dependência, lockfile, coleção, índice ou produção. 93/93 execuções direcionadas (23 Caixa, 34 Produtos, 30 UI/fixtures, 6 Lab), sintaxe aprovada em Node 22.16.0; não somar aos QA anteriores. Vite/Playwright indisponíveis nesta cópia, testes MongoDB/navegador, medição BSON, aplicação, checklist manual e commit ainda pendentes. Medir catálogos sintéticos sem gravar lotes grandes; nenhuma prova de capacidade de produção. 33.5 0.21.0 somente após homologação e autorização. Manter roadmap 34–71, R29, Equipe/28.2, demais adiamentos e prazo 04/01/2027 de risco alto. R37 externo ainda não recuperado.

## 1. Inventário vigente — 359 arquivos (candidata R66)

Lista completa dos caminhos existentes no ZIP do commit informado, incluindo documentação e recursos históricos. Os campos foram extraídos dos cabeçalhos, quando existentes, e manifestos; não constituem comprovação independente de autoria, data de criação ou commit individual. A coluna de cobertura indica localização por caminho completo ou relativo explícito no inventário anterior (não ausência absoluta de menção). 197 caminhos sem correspondência explícita foram incluídos na lista; nenhum arquivo gerado/terceiro foi editado. Arquivos sem informação permanecem sem metadados inventados. Nos arquivos alterados, versões e datas refletem a entrega R27; nos demais, a base reconstruída 6bba665 + R21 + 32.1 + 32.2. Os quatro manifestos/lockfiles JSON foram versionados pelo npm, sem alterar dependências; não inserir comentários nesses formatos. Os 321 caminhos permanecem no inventário. A versão dos manifests é a versão do pacote, não a versão individual.

| Caminho | Responsabilidade observada/declarada | Versão | Autor original | Criação | Modificação / responsável | Camada; estado; escopo; ERP | Cobertura anterior |
|---|---|---|---|---|---|---|---|
| `.gitignore` | Regras de exclusão do Git | — | — | — | — / — | — | Incluído nesta conferência |
| `ARCHITECTURE.md` | Arquitetura técnica e integração futura | 1.0.1 | ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain) | 2026-12-15 | 2026-12-15 / ERP Company (elaboração assistida) | Documentation; Development; Documentação do produto / Product documentation; Adaptable | Incluído nesta conferência |
| `CHANGELOG.md` | Histórico de entregas e decisões | 1.0.26 | ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain) | 2026-12-15 | 2026-12-24 / Matheus Rodrigues | Documentation; Development; Documentação do produto / Product documentation; Adaptable | Ajuste R66 |
| `CODING_STANDARDS.md` | Padrões de código e documentação | 1.0.1 | ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain) | 2026-12-15 | 2026-12-22 / Matheus Rodrigues | Documentation; Development; Documentação do produto / Product documentation; Adaptable | Já localizado |
| `CONTRIBUTING.md` | Manual de desenvolvimento e manutenção | 1.0.0 | ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain) | 2026-12-15 | 2026-12-15 / ERP Company (elaboração assistida) | Documentation; Development; Documentação do produto / Product documentation; Adaptable | Incluído nesta conferência |
| `FILE_REGISTRY.md` | Inventário de arquivos e responsabilidades | 1.3.27 | ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain) | 2026-12-15 | 2026-12-24 / Matheus Rodrigues | Documentation; Development; Documentação do produto / Product documentation; Adaptable | Ajuste R66 |
| `FoodManager.code-workspace` | Configuração de workspace | — | — | — | — / — | — | Incluído nesta conferência |
| `README.md` | FoodManager — guia de entrada | 1.0.3 | ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain) | 2026-12-15 | 2026-12-23 / Matheus Rodrigues | Documentation; Development; Documentação do produto / Product documentation; Adaptable | Candidata R42 |
| `ROADMAP.md` | Roadmap permanente — FoodManager | 1.0.26 | ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain) | 2026-12-15 | 2026-12-24 / Matheus Rodrigues | Documentation; Development; Documentação do produto / Product documentation; Adaptable | Ajuste R66 |
| `backend/.env.example` | Modelo de ambiente | — | — | — | — / — | — | Já localizado |
| `backend/.gitignore` | Regras de exclusão do Git | — | — | — | — / — | — | Já localizado |
| `backend/README.md` | Backend local e teste de bancos isolados | 1.19.27 | ERP Company (elaboração assistida) | 2026-12-15 | 2026-12-24 / Matheus Rodrigues | Documentation; Development; MVP; Adaptable | Ajuste R66 |
| `backend/integration/accountCreation.test.js` | Criação de contas, primeiro acesso e limpeza isolada. | 0.19.0-rc.1 | Matheus Rodrigues | 2026-12-18 | 2026-12-21 / ERP Company (elaboração assistida) | Tests; Development; Test; Specific | Incluído nesta conferência |
| `backend/integration/audit.test.js` | Testes de auditoria. | 0.8.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `backend/integration/auth.test.js` | Verificação multiempresa com MongoDB. | 0.8.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/integration/catalogs.test.js` | Categorias e funções por unidade | 0.18.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-24 / Matheus Rodrigues | Tests; Development; MVP; Specific | Ajuste R61 |
| `backend/integration/devices.test.js` | Testes do ciclo de dispositivos. | 0.8.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `backend/integration/grants.test.js` | Testes de autorização no MongoDB. | 0.8.2 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `backend/integration/lab27.js` | Laboratório de acesso isolado | 0.19.4 | Matheus Rodrigues | 2026-12-17 | 2026-12-23 / Matheus Rodrigues | Tests; Development; Test; Specific | Atualizado R40 |
| `backend/integration/labQa.js` | Laboratório interativo com navegador isolado | 0.24.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-23 / Matheus Rodrigues | Tests; Development; Test; Specific | Candidata R45 |
| `backend/integration/mongodb.test.js` | Teste real de autorização no banco; somente dados sintéticos. | 0.2.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/integration/pdvPreviewUi.test.js` | Verificação de navegador e laboratório isolado | 0.1.6 | Matheus Rodrigues | 2026-12-23 | 2026-12-24 / Matheus Rodrigues | Tests; Development; Test; Specific | Ajuste R62 |
| `backend/integration/people.test.js` | Cadastro e consulta de pessoas | 0.19.1 | Matheus Rodrigues | 2026-12-18 | 2026-12-21 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `backend/integration/products.test.js` | Integração de produtos HTTP e MongoDB isolado | 0.4.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | Tests; Development; Test; Specific | Já localizado |
| `backend/integration/productsUi.test.js` | Integração de navegador e MongoDB real | 0.4.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | Test; Development; Test; Specific | Já localizado |
| `backend/integration/professionalAbsence.test.js` | Cenário de ausências com MongoDB e HTTP isolados | 0.19.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Tests; Development; Test; Specific | Incluído nesta conferência |
| `backend/integration/qaHistory.test.js` | Teste rápido isolado de histórico sem navegador | 0.19.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Tests; Development; Test; Specific | Incluído nesta conferência |
| `backend/integration/qaLabFixtures.js` | Dados do laboratório interativo pelas APIs autorizadas | 0.19.2 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Tests; Development; Test; Specific | Já localizado |
| `backend/integration/qaProductFixtures.js` | Exemplos persistentes de produtos isolados | 0.4.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-23 / Matheus Rodrigues | Test; Development; Test; Specific | Atualizado R38 |
| `backend/integration/settings.test.js` | Preferências do estabelecimento e consulta de CEP | 0.12.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `backend/integration/technical.test.js` | Testes da identidade técnica. | 0.8.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `backend/integration/web27.test.js` | Integração do login web | 0.12.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Tests; Development; Test; Specific | Incluído nesta conferência |
| `backend/package-lock.json` | Lockfile gerado pelo npm, não editar manualmente | 0.21.0 | — | — | 2026-12-23 / Matheus Rodrigues | — | Candidata R42 |
| `backend/package.json` | Manifesto de dependências e scripts | 0.21.0 | — | — | 2026-12-24 / Matheus Rodrigues | — | Scripts R65; sem mudança de versão/dependências |
| `backend/src/app.js` | Compõe a aplicação Express sem abrir uma porta. | 0.12.1 | Matheus Rodrigues | 2026-12-15 | 2026-12-22 / Matheus Rodrigues | Application; Development; MVP; Specific | Já localizado |
| `backend/src/auth/authorization.js` | Decisões por escopo. | 0.17.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-23 / Matheus Rodrigues | Domain; Development; MVP; Specific | Já localizado |
| `backend/src/auth/deviceRepository.js` | Registros de dispositivos por escopo. | 0.7.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Infrastructure; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/auth/deviceRoutes.js` | Rotas de dispositivos. | 0.7.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | HTTP; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/auth/devices.js` | Políticas de dispositivos. | 0.8.2 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/auth/managedAccount.js` | Autorização de contas gerenciadas | 0.18.0-rc.2 | ERP Company (elaboração assistida) | 2026-12-19 | 2026-12-19 / ERP Company (elaboração assistida) | Domain; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/src/auth/password.js` | Derivação e verificação de senhas. | 0.5.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Security; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/src/auth/permissions.js` | Catálogo de permissões. | 0.23.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-23 / Matheus Rodrigues | Domain; Development; MVP; Specific | Já localizado |
| `backend/src/auth/repository.js` | Persistência atômica e criação de contas. | 0.7.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-18 / Matheus Rodrigues | Infrastructure; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/src/auth/routes.js` | Acesso local e middleware de sessão. | 0.20.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-23 / Matheus Rodrigues | HTTP; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/src/auth/service.js` | Ciclo das sessões e janela móvel de tentativas. | 0.21.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-23 / Matheus Rodrigues | Application; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/src/catalogs/jobRights.js` | Conjuntos de permissões por função | 0.21.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-23 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/catalogs/model.js` | Categorias e funções por unidade | 0.17.0-rc.3 | Matheus Rodrigues | 2026-12-17 | 2026-12-18 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/catalogs/paymentRoutes.js` | Meios de pagamento e maquininhas | 0.14.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-18 / Matheus Rodrigues | HTTP; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/catalogs/payments.js` | Meios de pagamento e maquininhas | 0.14.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-18 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/catalogs/repository.js` | Categorias e funções por unidade | 0.23.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-23 / Matheus Rodrigues | Data; Development; MVP; Specific | Atualizado R38 |
| `backend/src/catalogs/routes.js` | Categorias e funções por unidade | 0.19.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-21 / Matheus Rodrigues | HTTP; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/config/environment.js` | Valida a configuração local de execução. | 0.8.1 | Matheus Rodrigues | 2026-12-15 | 2026-12-17 / Matheus Rodrigues | Infrastructure; Development; MVP; Adaptable | Já localizado |
| `backend/src/core/audit/repository.js` | Persistência da auditoria. | 0.16.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-23 / Matheus Rodrigues | Infrastructure; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/core/audit/sanitizer.js` | Projeção segura de eventos. | 0.24.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-23 / Matheus Rodrigues | Domain; Development; MVP; Specific | Atualizado R38 |
| `backend/src/core/audit/service.js` | Entrega de eventos. | 0.8.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Application; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/core/database/connections.js` | Ciclo de conexão isolado por empresa registrada. | 0.2.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Infrastructure; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/src/core/http/contract.js` | Validar contratos de entrada. | 0.3.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Infrastructure; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/src/core/http/policy.js` | Aplicar política HTTP local. | 0.3.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Infrastructure; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/src/core/http/problem.js` | Retorna Problem Details sem expor informações internas. | 0.3.0 | Matheus Rodrigues | 2026-12-15 | 2026-12-16 / Matheus Rodrigues | Infrastructure; Development; MVP; Reusable | Já localizado |
| `backend/src/core/technical/grantRepository.js` | Autorizações atômicas. | 0.8.2 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Infrastructure; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/core/technical/grants.js` | Autorizações de uso único. | 0.8.2 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/core/technical/mfa.js` | Ativação e verificação do autenticador. | 0.8.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Security; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/core/technical/operations.js` | Operações privilegiadas internas. | 0.8.2 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Application; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/core/technical/recovery.js` | Códigos de recuperação. | 0.8.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Security; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/core/technical/repository.js` | Identidades técnicas. | 0.8.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Infrastructure; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/core/technical/service.js` | Ciclo da identidade interna. | 0.8.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Application; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/core/tenancy/registry.js` | Valida registro empresarial local no servidor. | 0.2.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Infrastructure; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/src/index.js` | Inicia servidor HTTP local e o encerra ao receber sinal. | 0.18.0-rc.3 | Matheus Rodrigues | 2026-12-15 | 2026-12-22 / Matheus Rodrigues | Infrastructure; Development; MVP; Specific | Já localizado |
| `backend/src/people/absence.js` | Política de persistência de ausências | 0.19.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Application; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/people/history.js` | Histórico individual por escopo | 0.19.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Application; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/people/jobRightsResolver.js` | Resolver permissões profissionais atuais | 0.19.0-rc.1 | Matheus Rodrigues | 2026-12-19 | 2026-12-21 / Matheus Rodrigues | Application; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/people/lifecycle.js` | Transições do ciclo profissional | 0.19.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / ERP Company (elaboração assistida) | Domain; Development — isolated draft, not connected to runtime; MVP; Specific | Incluído nesta conferência |
| `backend/src/people/lifecycleAccess.js` | Efeitos de acesso conservadores nas transições profissionais | 0.19.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Application; Development — laboratory validation pending; MVP; Specific | Incluído nesta conferência |
| `backend/src/people/model.js` | Cadastro e consulta de pessoas | 0.19.1 | Matheus Rodrigues | 2026-12-18 | 2026-12-21 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/people/repository.js` | Cadastro e consulta de pessoas | 0.19.2 | Matheus Rodrigues | 2026-12-18 | 2026-12-22 / Matheus Rodrigues | Repository; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/people/routes.js` | Cadastro e consulta de pessoas | 0.19.2 | Matheus Rodrigues | 2026-12-18 | 2026-12-22 / Matheus Rodrigues | HTTP; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/people/work.js` | Vínculos profissionais e funções | 0.19.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-21 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/products/model.js` | Regras de produtos e recheios | 0.4.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | Domain; Development; MVP; Specific | Já localizado |
| `backend/src/products/repository.js` | Sequência empresarial e projeções por unidade | 0.5.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-23 / Matheus Rodrigues | Data; Development; MVP; Specific | Atualizado R38 |
| `backend/src/products/routes.js` | Administração autenticada de produtos | 0.4.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | HTTP; Development; MVP; Specific | Já localizado |
| `backend/src/settings/model.js` | Preferências do estabelecimento e consulta de CEP | 0.12.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/settings/postal.js` | Preferências do estabelecimento e consulta de CEP | 0.12.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Service; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/settings/repository.js` | Preferências do estabelecimento e consulta de CEP | 0.12.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Data; Development; MVP; Specific | Incluído nesta conferência |
| `backend/src/settings/routes.js` | Preferências do estabelecimento e consulta de CEP | 0.14.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-18 / Matheus Rodrigues | HTTP; Development; MVP; Specific | Incluído nesta conferência |
| `backend/tests/absenceIntegration.test.js` | Testes do vínculo e persistência de ausências | 0.19.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `backend/tests/accountCreation.test.js` | Testes das permissões iniciais da conta | 0.18.0-rc.2 | Matheus Rodrigues | 2026-12-18 | 2026-12-18 / Matheus Rodrigues | Tests; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/tests/audit.test.js` | Testes de auditoria. | 0.8.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `backend/tests/auth.test.js` | Testes de sessão e HTTP. | 0.11.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/tests/authorization.test.js` | Testes de permissões. | 0.13.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-22 / Matheus Rodrigues | Test; Development; MVP; Specific | Já localizado |
| `backend/tests/catalogs.test.js` | Categorias e funções por unidade | 0.19.0-rc.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-21 / ERP Company (elaboração assistida) | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `backend/tests/config.test.js` | Testa validação e leitura do ambiente. | 0.1.0 | Matheus Rodrigues | 2026-12-15 | 2026-12-15 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `backend/tests/database.test.js` | Testes unitários de registro e ciclo com clientes injetados. | 0.2.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/tests/devices.test.js` | Testes do ciclo de dispositivos. | 0.8.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `backend/tests/grants.test.js` | Testes de autorização. | 0.8.2 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `backend/tests/http.test.js` | Testa a aplicação Express real por HTTP local. | 0.2.0 | Matheus Rodrigues | 2026-12-15 | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `backend/tests/individualHistory.test.js` | Testes de histórico por escopo | 0.19.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `backend/tests/lifecycle.test.js` | Testes do domínio do ciclo profissional | 0.19.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / ERP Company (elaboração assistida) | Tests; Development — isolated draft; MVP; Specific | Incluído nesta conferência |
| `backend/tests/managedAccount.test.js` | Regressão de contas gerenciadas e mudança de função | 0.19.0 | ERP Company (elaboração assistida) | 2026-12-19 | 2026-12-21 / Matheus Rodrigues | Tests; Development; Test; Specific | Incluído nesta conferência |
| `backend/tests/people.test.js` | Cadastro e consulta de pessoas | 0.19.1 | Matheus Rodrigues | 2026-12-18 | 2026-12-18 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `backend/tests/policy.test.js` | Verificar política HTTP. | 0.3.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Incluído nesta conferência |
| `backend/tests/problem.test.js` | Testa contrato de erros sem vazamento. | 0.1.0 | Matheus Rodrigues | 2026-12-15 | 2026-12-15 / Matheus Rodrigues | Test; Development; MVP; Reusable | Já localizado |
| `backend/tests/products.test.js` | Regras de produto e contratos do repositório | 0.4.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | Tests; Development; Test; Specific | Já localizado |
| `backend/tests/qaLabFixtures.test.js` | Verificações de contrato do laboratório | 0.19.2 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | Tests; Development; Test; Specific | Incluído nesta conferência |
| `backend/tests/qaProductFixtures.test.js` | Contratos dos exemplos isolados | 0.4.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-23 / Matheus Rodrigues | Test; Development; Test; Specific | Atualizado R38 |
| `backend/tests/settings.test.js` | Preferências do estabelecimento e consulta de CEP | 0.12.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `backend/tests/technical.test.js` | Testes da identidade técnica. | 0.8.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `docs/pdf/ARCHITECTURE.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/pdf/BASELINE_COMMIT17.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/pdf/CHANGELOG.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/pdf/CODING_STANDARDS.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/pdf/CONTRIBUTING.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/pdf/FILE_REGISTRY.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/pdf/README.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/pdf/REFERENCES_INDEX.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/pdf/REQUIREMENTS.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/pdf/ROADMAP.pdf` | PDF histórico (não atualizado nesta revisão) | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/README.md` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/README.pdf` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/CERTIFICATION_GUIDE.md` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/CERTIFICATION_GUIDE.pdf` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/CHANGELOG.md` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/CHANGELOG.pdf` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/PRINTING_SETUP.md` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/PRINTING_SETUP.pdf` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/PRINTING_TEST_REPORT.md` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/PRINTING_TEST_REPORT.pdf` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/TROUBLESHOOTING.md` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/docs/printing/TROUBLESHOOTING.pdf` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager-CA-Propria-T01 (1).prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager-CA-Propria-T01 (2).prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager-CA-Propria-T01.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager-T08-Assinado.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager-T08-Via01-Producao.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager-T08-Via02-Cliente.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_T05_Acentuacao.bin` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_T06_Icones.bin` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_T06_Icones.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_T07_DuasVias_Sequencia.bin` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_T07_DuasVias_Sequencia.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_T07_Via01.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_T07_Via01_Producao.bin` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_T07_Via02.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_T07_Via02_Cliente.bin` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_Teste_03_Hex.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/FoodManager_Teste_04_Binario.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/MANIFEST.md` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/MANIFEST.pdf` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/QZ Tray Raw Print(1).prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/QZ Tray Raw Print.prn` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/evidence/t09-self-test.txt` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/poc/FoodManager_0708_CertificadoProprio.cjs` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/poc/FoodManager_SEG04_AssinaturaInvalida.cjs` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/poc/FoodManager_T08_Assinador.cjs` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/poc/FoodManager_T08_Assinador_v2.cjs` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/poc/FoodManager_T08_DuasVias.cjs` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/poc/FoodManager_T09_Fila.cjs` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/poc/README.md` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/printing/ERPCompany_Printing_Docs_v0.1.1/poc/README.pdf` | Acervo de impressão / referência histórica, não executado | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/references/00_GOVERNANCA_E_PROCESSO.md` | Referência histórica versionada | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/references/ERP_Company_Documentacao_Mestre_2026-12-15.md` | Referência histórica versionada | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/references/FoodManager_Contexto_Mestre.md` | Referência histórica versionada | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/references/FoodManager_Contexto_Retomada_2026-12-15.md` | Referência histórica versionada | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/references/FoodManager_Mapa_Modulos_v1.0.md` | Referência histórica versionada | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/references/INDEX.md` | Referência histórica versionada | — | — | — | — / — | — | Já localizado |
| `docs/requirements/REQUIREMENTS.md` | Documentação versionada | — | — | — | — / — | — | Já localizado |
| `docs/validation/BASELINE_COMMIT17.md` | Evidência histórica, preservar original | — | — | — | — / — | — | Já localizado |
| `docs/validation/COMMIT19.md` | Evidência histórica, preservar original | — | — | — | — / — | — | Já localizado |
| `docs/validation/COMMIT20.md` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/MANIFEST_COMMIT18.sha256` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/MANIFEST_COMMIT19.sha256` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit18-baseline-build.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit18-baseline-lint.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit18-baseline-tests.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit19-backend-check.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit19-backend-http.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit19-backend-install.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit19-backend-unit.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit19-frontend-build.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit19-frontend-lint.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `docs/validation/commit19-frontend-tests.txt` | Evidência histórica, preservar original | — | — | — | — / — | — | Incluído nesta conferência |
| `frontend/.gitignore` | Regras de exclusão do Git | — | — | — | 2026-12-23 / Matheus Rodrigues | — | Candidata R45 |
| `frontend/README.md` | Interface local e testes integrados | 1.9.3 | ERP Company (elaboração assistida) | 2026-12-18 | 2026-12-23 / Matheus Rodrigues | Documentation; Development; MVP; Adaptable | Candidata R42 |
| `frontend/eslint.config.js` | Regras de análise estática. | 1.0.3 | Matheus Rodrigues | unknown / desconhecida | 2026-12-23 / Matheus Rodrigues | Infrastructure; Development; MVP; Adaptable | Candidata R45 |
| `frontend/index.html` | Arquivo versionado; metadados não confirmados | — | — | — | — / — | — | Já localizado |
| `frontend/package-lock.json` | Lockfile gerado pelo npm, não editar manualmente | 0.21.0 | — | — | 2026-12-23 / Matheus Rodrigues | — | Candidata R42 |
| `frontend/package.json` | Manifesto de dependências e scripts | 0.21.0 | — | — | 2026-12-23 / Matheus Rodrigues | — | Candidata R42 |
| `frontend/public/foodmanager.svg` | Ativo visual versionado | — | — | — | — / — | — | Incluído nesta conferência |
| `frontend/src/App.css` | Estilos da aplicação. | 1.2.2 | Matheus Rodrigues | unknown / desconhecida | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Já localizado |
| `frontend/src/App.jsx` | Layout principal e navegação. | 1.2.1 | Matheus Rodrigues | unknown / desconhecida | 2026-12-23 / Matheus Rodrigues | UI; Development; MVP; Specific | Candidata R45 |
| `frontend/src/components/global/charts/BreakdownDonut.jsx` | Gráfico de distribuição. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/charts/CashFlowChart.jsx` | Gráfico de fluxo de caixa. | 1.0.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/feedback/NotFound.jsx` | Mensagem de rota inexistente. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/feedback/PendingModulePage.jsx` | Página de módulo pendente. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/feedback/UnderConstruction.jsx` | Funcionalidade em desenvolvimento. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/filters/FilterBar.jsx` | Controles de filtros. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/indicators/StatCard.jsx` | Cartão de indicador. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/indicators/indicatorFormat.js` | Formatação de indicadores. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/layout/PageHeader.jsx` | Cabeçalho de página. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/layout/SectionCard.jsx` | Contêiner de seção. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/components/global/tables/Pagination.jsx` | Controles de paginação. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Reusable | Já localizado |
| `frontend/src/features/auth/context/AuthContext.jsx` | Autenticação web local | 1.3.2 | Matheus Rodrigues | 2026-12-16 | 2026-12-24 / Matheus Rodrigues | Application; Development; MVP; Specific | Ajuste R65 |
| `frontend/src/features/auth/pages/Devices.jsx` | Controle de sessão e dispositivos | 1.3.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/auth/pages/FirstAccess.jsx` | Autenticação web local | 1.1.1 | Matheus Rodrigues | 2026-12-16 | 2026-12-17 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/auth/pages/Login.jsx` | Autenticação web local | 1.3.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-17 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/auth/services/accessRules.js` | Validação de acesso | 1.1.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Service; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/auth/services/authApi.js` | Cliente de autenticação web | 1.3.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-24 / Matheus Rodrigues | Service; Development; MVP; Specific | Ajuste R65 |
| `frontend/src/features/auth/services/authDemo.js` | Demonstração de acesso em desenvolvimento | 1.0.0 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Service; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/auth/services/pageAccess.js` | Navegação por acesso | 1.4.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-18 / Matheus Rodrigues | Service; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/auth/services/session.js` | Controle de sessão e dispositivos | 1.3.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Service; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/auth/styles/auth.css` | Autenticação web local | 1.3.1 | Matheus Rodrigues | 2026-12-16 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/financial/components/FinancialAccountCard.jsx` | Resumo da conta. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/components/FinancialAccountDrawer.jsx` | Formulário de conta. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/components/FinancialCategoryDrawer.jsx` | Formulário de categoria. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/components/FinancialCategorySettings.jsx` | Configuração de categorias. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/components/FinancialLaunchDrawer.css` | Estilos de lançamento financeiro. | 1.0.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/components/FinancialLaunchDrawer.jsx` | Formulário de lançamento. | 1.0.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-17 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/components/FinancialSectionPlaceholder.jsx` | Seção financeira pendente. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/components/FinancialSettlementDrawer.jsx` | Formulário de baixa. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/components/FinancialTabs.jsx` | Abas do financeiro. | 1.2.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/components/FinancialTransferDrawer.jsx` | Formulário de transferência. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/config/financialSections.js` | Seções financeiras. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/accountSession.js` | Contas em memória. | 1.2.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/categoryCatalog.js` | Catálogo de categorias. | 1.0.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-17 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/categorySession.js` | Categorias em memória. | 1.2.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/financialEvolution.js` | Evolução financeira. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/financialLaunchesDemo.js` | Lançamentos demonstrativos. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/financialOverviewDemo.js` | Visão geral financeira demonstrativa. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/launchFilters.js` | Filtros de lançamentos. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/launchSession.js` | Lançamentos em memória. | 1.3.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-17 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/launchValidation.js` | Validação de lançamentos. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/movements.js` | Movimentações de contas. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/data/obligations.js` | Contas a pagar e a receber. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/hooks/useAccountSession.js` | Hook de estado das contas. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Application; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/hooks/useCategorySession.js` | Hook de estado das categorias. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Application; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/hooks/useLaunchSession.js` | Hook de estado dos lançamentos. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Application; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/pages/FinanceIndex.jsx` | Navegação por acesso | 1.2.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/financial/pages/FinancialAccounts.jsx` | Contas e caixas. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/pages/FinancialEvolution.jsx` | Tela de evolução financeira. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/pages/FinancialGeneral.jsx` | Layout do financeiro. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/pages/FinancialLaunches.jsx` | Lançamentos financeiros. | 1.3.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-17 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/pages/FinancialMovements.jsx` | Extrato e transferências. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/pages/FinancialObligations.jsx` | Tela de contas a pagar e a receber. | 1.2.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/pages/FinancialOverview.jsx` | Visão geral financeira. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/financial/routes/financialRoutes.jsx` | Rotas financeiras. | 1.2.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Application; Development; MVP; Adaptable | Já localizado |
| `frontend/src/features/home/components/CashFlowChart.jsx` | Gráfico de fluxo de caixa. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Specific | Já localizado |
| `frontend/src/features/home/components/PaymentBreakdown.jsx` | Distribuição por meio de pagamento. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Specific | Já localizado |
| `frontend/src/features/home/data/dashboardDemo.js` | Dados demonstrativos do painel. | 1.0.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-21 / Matheus Rodrigues | Domain; Development; MVP; Specific | Já localizado |
| `frontend/src/features/home/pages/Home.jsx` | Painel inicial. | 1.2.1 | Matheus Rodrigues | unknown / desconhecida | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Já localizado |
| `frontend/src/features/pdv/PdvPresentation.jsx` | Diálogos da prévia do PDV | 0.1.2 | Matheus Rodrigues | 2026-12-23 | 2026-12-24 / Matheus Rodrigues | UI; Development; Test; Specific | Ajuste R60 |
| `frontend/src/features/pdv/PdvPreview.jsx` | Prévia autenticada e isolada do PDV | 0.1.15 | Matheus Rodrigues | 2026-12-23 | 2026-12-24 / Matheus Rodrigues | UI; Development; Test; Specific | Ajuste R65 |
| `frontend/src/features/pdv/attendanceFullscreen.js` | Ciclo de tela cheia nativa e alternativa interna | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | UI; Development; Test; Specific | Novo R58 |
| `frontend/src/features/pdv/pdv.css` | Layout responsivo da prévia PDV | 0.1.13 | Matheus Rodrigues | 2026-12-23 | 2026-12-24 / Matheus Rodrigues | UI; Development; Test; Specific | Ajuste R65 |
| `frontend/src/features/pdv/previewModel.js` | Estado e exemplos isolados do PDV | 0.1.3 | Matheus Rodrigues | 2026-12-23 | 2026-12-24 / Matheus Rodrigues | Domain; Development; Test; Specific | Ajuste R65 |
| `frontend/src/features/people/Account.jsx` | Criação, vinculação e gerenciamento de contas de acesso | 1.3.1 | Matheus Rodrigues | 2026-12-18 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/Editor.jsx` | Cadastro e consulta de pessoas | 1.0.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-18 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/History.jsx` | Histórico individual somente leitura | 0.19.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/LifecyclePanel.jsx` | Situação e diálogos do ciclo profissional | 0.19.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/People.jsx` | Cadastro, consulta de pessoas e vinculação de contas | 1.7.2 | Matheus Rodrigues | 2026-12-18 | 2026-12-22 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/Work.jsx` | Vínculos profissionais e funções | 1.3.2 | Matheus Rodrigues | 2026-12-18 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/WorkDialog.jsx` | Diálogo profissional com proteção de alterações | 0.19.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / ERP Company (elaboração assistida) | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/WorkFields.jsx` | Campos reutilizáveis do vínculo profissional | 0.19.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/historyModel.js` | Filtros e projeção de relatório | 0.19.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/lifecycleModel.js` | Contrato visual do ciclo profissional | 0.19.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/model.js` | Cadastro, consulta de pessoas e vinculação de contas | 1.6.2 | Matheus Rodrigues | 2026-12-18 | 2026-12-22 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/people/people.css` | Cadastro, consulta de pessoas e vinculação de contas | 1.7.2 | Matheus Rodrigues | 2026-12-18 | 2026-12-22 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/products/ProductPresentation.jsx` | Componentes visuais compartilhados | 0.1.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Já localizado |
| `frontend/src/features/products/ProductsIntegrated.jsx` | Gestão persistente de produtos | 0.5.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-23 / Matheus Rodrigues | UI; Development; MVP; Specific | Atualizado R38 |
| `frontend/src/features/products/ProductsPreview.jsx` | Telas interativas do catálogo no QA | 0.1.2 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | UI; Experimental; QA only; Specific | Já localizado |
| `frontend/src/features/products/integratedModel.js` | Projeção e rascunhos de produtos persistentes | 0.4.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | Domain; Development; MVP; Specific | Já localizado |
| `frontend/src/features/products/previewModel.js` | Catálogo fictício e regras da prévia | 0.1.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Domain; Experimental; QA only; Specific | Já localizado |
| `frontend/src/features/products/productDisplay.js` | Auxiliares de apresentação | 0.2.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | UI; Development; MVP; Specific | Já localizado |
| `frontend/src/features/products/products.css` | Estilos responsivos de produtos integrados e da prévia | 0.1.2 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | UI; Development; MVP; Specific | Já localizado |
| `frontend/src/features/products/productsApi.js` | API de produtos na mesma origem | 0.4.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | Service; Development; MVP; Specific | Já localizado |
| `frontend/src/features/settings/components/CatalogPanel.jsx` | Categorias e funções por unidade | 1.5.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-21 / ERP Company (elaboração assistida) | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/components/JobRights.jsx` | Conjuntos de permissões por função | 1.0.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-18 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/components/PaymentPanel.jsx` | Meios de pagamento e maquininhas | 1.0.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-18 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/components/PostalCode.jsx` | Preferências do estabelecimento e consulta de CEP | 1.1.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-18 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/components/Preferences.jsx` | Prévia local de configurações | 1.1.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/components/catalogs.css` | Categorias e funções por unidade | 1.0.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/components/jobRights.css` | Conjuntos de permissões por função | 1.0.1 | Matheus Rodrigues | 2026-12-18 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/components/payments.css` | Meios de pagamento e maquininhas | 1.0.1 | Matheus Rodrigues | 2026-12-18 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/pages/SettingsPage.jsx` | Configurações da aplicação. | 1.5.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-18 / Matheus Rodrigues | UI; Development; MVP; Specific | Já localizado |
| `frontend/src/features/settings/pages/settings.css` | Prévia local de configurações | 1.0.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/services/api.js` | Preferências do estabelecimento e consulta de CEP | 1.0.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Service; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/services/catalogs.js` | Categorias e funções por unidade | 1.1.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-18 / Matheus Rodrigues | Service; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/services/demo.js` | Prévia local de configurações | 1.1.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Data; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/services/jobRights.js` | Conjuntos de permissões por função | 1.1.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-22 / Matheus Rodrigues | Service; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/services/payments.js` | Meios de pagamento e maquininhas | 1.0.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-18 / Matheus Rodrigues | Service; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/features/settings/utils/rules.js` | Prévia local de configurações | 1.1.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Domain; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/src/index.css` | Estilos globais. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Specific | Já localizado |
| `frontend/src/layouts/components/Header.jsx` | Cabeçalho da aplicação. | 1.3.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-17 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/layouts/components/Sidebar.jsx` | Navegação lateral. | 1.2.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/layouts/components/navigation.js` | Links de navegação. | 1.5.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-21 / Matheus Rodrigues | Application; Development; MVP; Adaptable | Já localizado |
| `frontend/src/main.jsx` | Inicialização do React. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Application; Development; MVP; Specific | Já localizado |
| `frontend/src/routes/router.jsx` | Rotas da aplicação. | 1.13.0 | Matheus Rodrigues | unknown / desconhecida | 2026-12-23 / Matheus Rodrigues | Application; Development; MVP; Specific | Candidata R45 |
| `frontend/src/theme/system.js` | Tema do Chakra. | 1.0.1 | Matheus Rodrigues | unknown / desconhecida | 2026-12-21 / Matheus Rodrigues | UI; Development; MVP; Adaptable | Já localizado |
| `frontend/src/utils/pagination.js` | Cálculos de paginação. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Domain; Development; MVP; Reusable | Já localizado |
| `frontend/tests/access-rules.test.mjs` | Validação de acesso | 1.1.1 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/tests/account-session.test.mjs` | Testes de contas em memória. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/accountLifecycle.test.mjs` | Contrato do ciclo de vida da conta | 1.0.0 | ERP Company (elaboração assistida) | 2026-12-19 | 2026-12-19 / ERP Company (elaboração assistida) | Tests; Development; Test; Specific | Incluído nesta conferência |
| `frontend/tests/auth-api.test.mjs` | Testes do cliente web | 1.3.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Tests; Development; Test; Specific | Incluído nesta conferência |
| `frontend/tests/auth-demo.test.mjs` | Demonstração de acesso em desenvolvimento | 1.0.1 | Matheus Rodrigues | 2026-12-16 | 2026-12-16 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/tests/catalogs.test.mjs` | Categorias e funções por unidade | 1.2.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-18 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/tests/category-session.test.mjs` | Testes de categorias em memória. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/dashboard-demo.test.mjs` | Testes de dados demonstrativos do painel. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/financial-evolution.test.mjs` | Testes de evolução financeira. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/financial-launches-demo.test.mjs` | Testes de lançamentos demonstrativos. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/financial-overview-demo.test.mjs` | Testes de visão geral financeira demonstrativa. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/financial-routes.test.mjs` | Testes de rotas financeiras. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/financial-sections.test.mjs` | Testes de seções financeiras. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/indicator-format.test.mjs` | Testes de formatação de indicadores. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/individualHistory.test.mjs` | Testes de filtros e navegação do histórico | 0.19.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/tests/jobRights.test.mjs` | Conjuntos de permissões por função | 1.1.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-22 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/tests/launch-filters.test.mjs` | Testes de filtros de lançamentos. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/launch-session.test.mjs` | Testes de lançamentos em memória. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/movements.test.mjs` | Testes de movimentações de contas. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/navigation.test.mjs` | Testes de links de navegação. | 1.3.1 | Matheus Rodrigues | unknown / desconhecida | 2026-12-21 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/obligations.test.mjs` | Testes de contas a pagar e a receber. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Já localizado |
| `frontend/tests/pdvPreview.test.mjs` | Testes de modelo e isolamento PDV | 0.1.4 | Matheus Rodrigues | 2026-12-23 | 2026-12-24 / Matheus Rodrigues | Tests; Development; Test; Specific | Ajuste R65 |
| `frontend/tests/people.test.mjs` | Cadastro de pessoas, vínculos profissionais e ciclo de vida das contas | 1.4.0 | Matheus Rodrigues | 2026-12-18 | 2026-12-21 / ERP Company (elaboração assistida) | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/tests/productsIntegrated.test.mjs` | Contratos de produtos integrados | 0.5.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-23 / Matheus Rodrigues | Test; Development; Test; Specific | Atualizado R38 |
| `frontend/tests/productsPreview.test.mjs` | Contratos de domínio do QA visual | 0.1.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Test; Experimental; QA only; Specific | Já localizado |
| `frontend/tests/professionalLifecycle.test.mjs` | Testes do contrato visual do ciclo profissional | 0.19.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Test; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/tests/profileCards.test.mjs` | Estrutura independente dos cartões do perfil | 1.0.0 | Matheus Rodrigues | 2026-12-21 | 2026-12-21 / Matheus Rodrigues | Test; Development; MVP; Adaptable | Incluído nesta conferência |
| `frontend/tests/profileNavigation.test.mjs` | Navegação de perfil e apresentação de permissões por função | 1.1.0 | ERP Company (elaboração assistida) | 2026-12-19 | 2026-12-21 / ERP Company (elaboração assistida) | Test; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/tests/settings.test.mjs` | Prévia local de configurações | 1.1.0 | Matheus Rodrigues | 2026-12-17 | 2026-12-17 / Matheus Rodrigues | Tests; Development; MVP; Specific | Incluído nesta conferência |
| `frontend/tests/themePalette.test.mjs` | Verificações de regressão do tema visual. | 1.0.1 | Matheus Rodrigues | 2026-12-21 | 2026-12-22 / Matheus Rodrigues | Tests; Development; MVP; Adaptable | Incluído nesta conferência |
| `frontend/vite.config.js` | Configuração de compilação do Vite. | unknown / desconhecida | Matheus Rodrigues | unknown / desconhecida | 2026-12-16 / Matheus Rodrigues | Infrastructure; Development; MVP; Adaptable | Já localizado |
| `backend/integration/cashPreviewUi.test.js` | QA de navegador do Caixa com autenticação isolada | 0.1.2 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Tests; Development; Test; Specific | Novo R31 |
| `frontend/src/features/cash/CashPresentation.jsx` | Componentes visuais do Caixa | 0.2.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | UI; Development; MVP; Specific | Novo R31 |
| `frontend/src/features/cash/CashPreview.jsx` | Prévia interativa do Caixa | 0.1.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | UI; Development; Test; Specific | Novo R31 |
| `frontend/src/features/cash/cash.css` | Estilos responsivos da prévia do Caixa | 0.1.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | UI; Development; Test; Specific | Novo R31 |
| `frontend/src/features/cash/previewModel.js` | Modelo de Caixa em memória para QA | 0.1.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Application; Development; Test; Specific | Novo R31 |
| `frontend/tests/cashPreview.test.mjs` | Testes de modelo e contratos da prévia | 0.1.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Tests; Development; Test; Specific | Novo R31 |
| `backend/integration/cashIntegratedUi.test.js` | Integração HTTP MongoDB e navegador do Caixa | 0.3.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Tests; Development; Test; Specific | Atualizado R40 |
| `backend/src/cash/model.js` | Estado do Caixa e projeção segura | 0.1.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Domain; Development; MVP; Specific | Novo R35 |
| `backend/src/cash/repository.js` | Fluxo atômico de eventos do Caixa | 0.2.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Infrastructure; Development; MVP; Specific | Atualizado R38 |
| `backend/src/cash/routes.js` | Rotas autenticadas de Caixa | 0.1.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | HTTP; Development; MVP; Specific | Novo R35 |
| `backend/tests/cash.test.js` | Permissões e transições persistentes de Caixa | 0.3.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Tests; Development; Test; Specific | Atualizado R40 |
| `frontend/src/features/cash/CashIntegrated.jsx` | Interface persistente do Caixa | 0.1.2 | Matheus Rodrigues | 2026-12-23 | 2026-12-24 / Matheus Rodrigues | UI; Development; MVP; Specific | Ajuste R65 |
| `frontend/src/features/cash/cashApi.js` | API validada do Caixa | 0.1.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Service; Development; MVP; Specific | Novo R35 |
| `frontend/tests/cashIntegrated.test.mjs` | Contrato e isolamento da API de Caixa | 0.1.1 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Tests; Development; Test; Specific | Novo R35 |
| `backend/src/products/shiftRestoration.js` | Conciliação idempotente de abertura persistida | 0.1.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Application; Development; MVP; Specific | Novo R38 |
| `backend/integration/cashQaControls.js` | Decorador de falhas e observação isolada para testes de Caixa | 0.1.0 | Matheus Rodrigues | 2026-12-23 | 2026-12-23 / Matheus Rodrigues | Tests; Development; Test; Specific | Novo R40 |

| `backend/integration/pdvTabletLab.js` | Laboratório estático restrito do tablet | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | Test; Development; Test; Specific | Novo R49 |
| `backend/integration/pdvTabletLab.test.js` | Testes de isolamento do servidor tablet | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | Test; Development; Test; Specific | Novo R49 |
| `backend/integration/pdvTabletUi.test.js` | QA de navegador da prévia independente | 0.1.11 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | Tests; Development; Test; Specific | Ajuste R62 |
| `frontend/pdv-tablet.html` | Entrada fictícia independente do tablet | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | UI; Development; Test; Specific | Novo R49 |
| `frontend/src/pdvTablet.css` | Estrutura visual independente para tablet | 0.1.1 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | UI; Development; Test; Specific | Ajuste R58 |
| `frontend/src/pdvTablet.jsx` | Prévia independente para tablet | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | UI; Development; Test; Specific | Novo R49 |
| `frontend/tests/pdvTablet.test.mjs` | Testes de padrões e isolamento da prévia tablet | 0.1.11 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | Test; Development; Test; Specific | Ajuste R65 |
| `frontend/vite.tablet.config.mjs` | Compilação isolada do tablet | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | Infrastructure; Development; Test; Specific | Novo R49 |
| `backend/integration/pdvIntegratedUi.test.js` | Integração real do PDV em leitura no navegador | 0.1.1 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | Tests; Development; Test; Specific | Ajuste R66 |
| `frontend/src/features/pdv/PdvCatalog.jsx` | Apresentação compartilhada do catálogo PDV | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | UI; Development; MVP; Specific | Novo R65 |
| `frontend/src/features/pdv/PdvIntegrated.jsx` | Conteúdo do PDV integrado somente leitura | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | UI; Development; MVP; Specific | Novo R65 |
| `frontend/src/features/pdv/PdvSheet.jsx` | Painel responsivo compartilhado do pedido | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | UI; Development; MVP; Specific | Novo R65 |
| `frontend/src/features/pdv/catalogModel.js` | Projeção e agrupamento compartilhados do catálogo | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | Model; Development; MVP; Specific | Novo R65 |
| `frontend/src/features/pdv/pdvCatalogApi.js` | Catálogo operacional somente leitura | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | Service; Development; MVP; Specific | Novo R65 |
| `frontend/tests/pdvIntegrated.test.mjs` | Contratos do catálogo integrado | 0.1.0 | Matheus Rodrigues | 2026-12-24 | 2026-12-24 / Matheus Rodrigues | Tests; Development; Test; Specific | Novo R65 |


## 2. Situação dos commits e entregas

O Git archive identifica o snapshot, não contém `.git` nem log completo. Hashes abaixo recuperados de relatórios Git anteriores e confirmação do responsável no chat. Não atribuir todos os arquivos de uma entrega a um hash individual sem `git show`/`git log -- <caminho>`. Ausência de confirmação não equivale a provar que nunca foi commitado.

| Hash confirmado/disponível | Registro |
|---|---|
| `a4708b67d2aa92ac66a59085a0a4edb72e546104` | R26/R27: feat(produtos): integra cardapio e disponibilidade; QA local 814/814 e HEAD limpo informados; aceite funcional confirmado |
| `5bfe264bac300180a2d79ec6e938ece3c8f275ef` | R23: feat(produtos): implementa alteracao de precos; QA local 853/853 e HEAD limpo informados |
| `7539abaaa4900a2775282c75f713898fae1644f1` | R21: fix(produtos): corrige hover e atualiza inventario tecnico; saída local confirma HEAD limpo |
| `6bba665` | 31.3 acréscimos; teste aprovado por relato |
| `f294562` | 31.2 frontend integrado; QA R18 |
| `b71b3a3` | 31.1 backend de produtos |
| `aa8f326` | prévia de cardápio e QA |
| `b64cba8` | cartões de perfil |
| `d778654` | histórico comercial restrito |
| `1a00d9c` | Lab QA interativo |
| `fb7dc48` | QA rápido |
| `0365c1a` | histórico individual, anterior à restrição |
| `90e6cfb` | ciclo profissional, 30.5.3/30.5.4 |
| `3ab2db1` | padronização visual |
| `d63a819` | 30.5.2; assunto de commit não comprova desligamento integral |
| `440633e` | 30.5.1 equipe e funções acumuladas |
| `cdd20f6` | 30.4.3 perfil individual |
| `ea90a8e` | 30.4.2 gestão de contas |
| `38e987a` | 30.4.1 criação de contas |
| `724218e` | feat(funcoes): implementa conjuntos de permissões por função com histórico e simulação de acessos acumulados |
| `506cc8a` | refactor(funcoes): remove central de parâmetros e perfil sugerido preservando vínculos e histórico |
| `bf8ecc3` | refactor(funcoes): remove central de parâmetros e perfil sugerido preservando vínculos e histórico |
| `d418c99` | feat(parametros): implementa central de parâmetros integrada ao cadastro de funções |
| `c81b6b4` | feat(parametros): implementa API inicial de parâmetros por função com histórico e controle de acesso |
| `558aeca` | feat(pessoas): implementa vínculos profissionais e funções por unidade |
| `11b577d` | chore(versionamento): sincroniza versões do frontend e backend em 0.15.0 |
| `8b78026` | feat(pessoas): adiciona cadastro, consulta e navegação de pessoas por unidade |
| `f3d823f` | docs: atualiza documentação técnica do frontend e backend até o commit 29.2 |
| `3e16119` | feat(configuracoes): implementa cadastro e gestão de meios de pagamento e terminais por unidade |
| `6eac0dd` | feat(configuracoes): adiciona meios de pagamento e maquininhas por unidade |
| `4ba6186` | feat(configuracoes): integra preferências por unidade, auditoria e consulta de CEP |
| `9f91e05` | feat(configuracoes): adiciona demonstração de estabelecimento e preferências operacionais |
| `42753db` | feat(auth): integrar atividade, expiração de sessões e autorização de navegadores |
| `88a17f8` | feat(auth): protege rotas, menus e indicadores por permissão e unidade |
| `b5842de` | fix(auth): aprimora validação de senhas, ativação e recuperação de conexão |
| `d946f0b` | feat(auth): integra login real, primeiro acesso, sessões e logout ao frontend |
| `95451f3` | feat(auth): implementa autorizações privilegiadas de uso único e recuperação administrativa assistida |
| `aac8ed8` | feat(auth): implementa identidade técnica e autenticação multifator |
| `5396d1e` | feat(audit): registra eventos de segurança por empresa e unidade |
| `aead2d2` | feat(auth): implementa autorização e revogação de dispositivos por empresa e unidade |
| `f87656c` | feat(auth): valida permissões por ação, empresa e unidade |
| `976806a` | feat: implementa senhas provisórias e troca obrigatória no FoodManager |
| `a89c440` | feat: implementa autenticação e sessões individuais por empresa no FoodManager |
| `5197d6c` | fix: aprimora responsividade, validações e navegação por teclado no login |
| `69d522d` | feat: implementa demonstração interativa de login e sessões do FoodManager |
| `2338989` | chore: padroniza a identificação de autoria e responsabilidade técnica do código |
| `d39a814` | chore: corrige o isolamento da pasta local de conferência da IA |
| `05afedf` | chore: exclui a pasta local de conferência da IA do versionamento |
| `6057265` | feat: implementa MongoDB e isolamento empresarial no FoodManager |
| `9422f3e` | feat: implementa MongoDB e isolamento empresarial no FoodManager |
| `8139a48` | feat: implementa a estrutura inicial do backend do FoodManager |
| `2a14853` | docs: consolida a arquitetura, o roadmap e os padrões técnicos do FoodManager |
| `53b887e` | feat: implementar evolução financeira e comparação entre períodos |
| `f4533cb` | feat: implementar extrato financeiro, transferências e estornos |
| `d1e3e6a` | feat: implementar contas a pagar e receber com liquidações parciais |
| `ff7c3eb` | feat: implementar categorias e subcategorias financeiras dinâmicas |
| `a2182c5` | feat: implementar cadastro de contas financeiras e conciliação de saldos |
| `a20a226` | feat: implementar filtros avançados e paginação reutilizável |
| `4a058d2` | feat: implementar painel lateral de lançamentos financeiros e testes |
| `472d5ad` | feat: implementar listagem de lançamentos financeiros e testes |
| `7388a30` | feat: implementar visão geral financeira com indicadores e gráficos |
| `45b9e9d` | refactor: estruturar módulo financeiro e adicionar testes |
| `05aaa0a` | feat: implementar visão geral e habilitar navegação dos módulos |
| `96cbd05` | feat: criar componentes visuais reutilizáveis e testes |
| `61414dc` | feat: implementar navegação e rotas do FoodManager |
| `813d948` | feat: implementar navegação e rotas do FoodManager |
| `467942e` | feat: implementar cabeçalho principal do FoodManager |
| `247d6a4` | refactor: padronizar navbar com estrutura do DanceManager |
| `284bf47` | feat: implementar menu lateral retrátil do FoodManager |
| `a1679f0` | Merge da branch main (mensagem histórica; URL omitida) |
| `6bb3498` | eat: criar estrutura inicial do frontend do FoodManager |
| `b997744` | Create backend |

**Pendências históricas e divergências:**

- Commit 18 (documentação): relatório Git histórico contém `2a14853` (arquitetura, roadmap e padrões); Commit 19 (estrutura backend): `8139a48`. Os estados “autorizado”/“pendente” no inventário antigo são históricos. O lockfile backend existe no ZIP atual.
- 30.4.2 e 30.5: pacotes intermediários, rascunhos e recuperação não equivalem a commits independentes; conservar evidências, sem presumir que cada incremento tenha sido aplicado.
- `FoodManager_0.19.0_Frontend_Parcial_NAO_APLICAR.zip`, `FoodManager_30.5_Rascunho_Dominio_NAO_APLICAR.zip`: rascunhos/entregas parciais, não aplicar.
- Pacote combinado `FoodManager_30.6_Gestao_Coletiva_Historico_Restrito_TESTE.zip` superado pela entrega restrita de histórico; sem confirmação de commit do pacote combinado. Gestão coletiva adiada.
- R17 e correção Playwright do 31.2 integradas no fechamento `f294562`; não atribuir hash separado. R20 e 31.3 confirmados pelo responsável em `6bba665`; não duplicar registros de commit.
- R21 possui commit confirmado em `7539aba`. 32.1 confirmado em `5bfe264`. 32.2 confirmado em `a4708b6`, aceite funcional confirmado em R27. Release 32.3 candidata 0.20.0 ainda sem commit. README/CHANGELOG/ROADMAP e guias frontend/backend possuem adendo vigente R27; marcos anteriores preservados como históricos. Demais documentos antigos não reescritos fora do escopo. PDFs e referências versionadas preservados.
- Para recuperar alterações anteriores não comprovadas, usar relatório local `git log --all --oneline --date-order` e, para atribuição por arquivo, `git log --follow -- <caminho>`. Não fabricar commits ou datas.

## 3. Controle de metadados R21 — regra vigente

Até sete entradas de @history, incluindo a entrada nova; mais recente primeiro. Preservar todo excedente por caminho abaixo, mantendo os adendos antigos intactos. Conferência obrigatória de versão, datas, autor, modificador, responsabilidade bilíngue, escopo, camada, status, ERP, inventário, integridade e QA. A regra de cinco do adendo R17 está superada somente quanto ao limite. Histórico de arquivo não comprova commit.

| Arquivo | Antes → Depois | Entradas anteriores → atuais | Excedentes arquivados | Tipo |
|---|---|---|---|---|
| `CODING_STANDARDS.md` | 1.0.0 → 1.0.1 | 1 → 2 | 0 | DOCS |
| `FILE_REGISTRY.md` | 1.1.0 → 1.1.1 | 6 → 7 | 2 | DOCS |
| `backend/README.md` | 1.19.1 → 1.19.2 | 24 → 7 | 18 | DOCS |
| `backend/integration/lab27.js` | 0.19.1 → 0.19.2 | 13 → 7 | 7 | DOCS |
| `backend/src/app.js` | 0.12.0 → 0.12.1 | 8 → 7 | 2 | DOCS |
| `backend/src/auth/permissions.js` | 0.20.0 → 0.20.1 | 11 → 7 | 5 | DOCS |
| `backend/src/auth/routes.js` | 0.19.1 → 0.19.2 | 11 → 7 | 5 | DOCS |
| `backend/src/auth/service.js` | 0.19.1 → 0.19.2 | 21 → 7 | 15 | DOCS |
| `backend/src/catalogs/repository.js` | 0.20.0 → 0.20.1 | 11 → 7 | 5 | DOCS |
| `backend/src/core/audit/sanitizer.js` | 0.20.0 → 0.20.1 | 14 → 7 | 8 | DOCS |
| `backend/src/index.js` | 0.18.0-rc.2 → 0.18.0-rc.3 | 9 → 7 | 3 | DOCS |
| `backend/src/people/repository.js` | 0.19.1 → 0.19.2 | 10 → 7 | 4 | DOCS |
| `backend/src/people/routes.js` | 0.19.1 → 0.19.2 | 10 → 7 | 4 | DOCS |
| `backend/tests/qaLabFixtures.test.js` | 0.19.1 → 0.19.2 | 0 → 1 | 0 | DOCS |
| `frontend/README.md` | 1.9.0 → 1.9.1 | 11 → 7 | 5 | DOCS |
| `frontend/src/features/people/People.jsx` | 1.7.1 → 1.7.2 | 11 → 7 | 5 | DOCS |
| `frontend/src/features/people/model.js` | 1.6.1 → 1.6.2 | 9 → 7 | 3 | DOCS |
| `frontend/src/features/people/people.css` | 1.7.1 → 1.7.2 | 11 → 7 | 5 | DOCS |
| `frontend/src/features/products/products.css` | 0.1.1 → 0.1.2 | 2 → 3 | 0 | FIX |
| `frontend/src/routes/router.jsx` | 1.11.0 → 1.11.1 | 13 → 7 | 7 | DOCS |
| `frontend/tests/themePalette.test.mjs` | 1.0.0 → 1.0.1 | 1 → 2 | 0 | TEST |

### Excedentes de cabeçalho preservados — R21

A seguir, entradas exatas retiradas dos cabeçalhos atuais para cumprir o novo limite (inclusive registros que já existiam nos adendos R17/R20; repetição histórica não significa novo evento). Não apagar versões anteriores; considerar caminho + conteúdo da entrada para deduplicação lógica.

#### `FILE_REGISTRY.md`

```text
```

#### `backend/README.md`

```text
```

#### `backend/integration/lab27.js`

```text
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.11.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.9.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 * @history 2026-12-17 | 0.9.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
```

#### `backend/src/app.js`

```text
 * @history 2026-12-16 | 0.2.0 | Matheus Rodrigues | FEAT | Readiness / Prontidão
 * @history 2026-12-15 | 0.1.0 | Matheus Rodrigues | INIT |
 *          Initial backend foundation / Fundação inicial do backend
```

#### `backend/src/auth/permissions.js`

```text
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
```

#### `backend/src/auth/routes.js`

```text
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 * @history 2026-12-16 | 0.5.0 | Matheus Rodrigues | FEAT | Password lifecycle / Ciclo de senhas
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Local access and session middleware / Acesso local e middleware de sessão
```

#### `backend/src/auth/service.js`

```text
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Managed account lifecycle and target validation / Ciclo de vida das contas gerenciadas e validação do vínculo
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FEAT | Managed account suspension and reactivation / Suspensão e reativação de contas gerenciadas
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account creation / Criação de contas
 * @history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.11.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | FEAT | Single-use grants / Autorizações de uso único
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
 * @history 2026-12-16 | 0.5.0 | Matheus Rodrigues | FEAT | Password lifecycle / Ciclo de senhas
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Session lifecycle and sliding attempt window / Ciclo das sessões e janela móvel de tentativas
```

#### `backend/src/catalogs/repository.js`

```text
 * @history 2026-12-18 | 0.17.0-rc.3 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 0.17.0-rc.1 | Matheus Rodrigues | FEAT | Parameter API / API de parâmetros por função
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
```

#### `backend/src/core/audit/sanitizer.js`

```text
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | FEAT | Single-use grants / Autorizações de uso único
 * @history 2026-12-17 | 0.8.1 | Matheus Rodrigues | FEAT | Technical identity and MFA / Identidade técnica e MFA
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
```

#### `backend/src/index.js`

```text
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Bind server context / Vincular contexto do servidor
 * @history 2026-12-16 | 0.2.0 | Matheus Rodrigues | FEAT | Database lifecycle / Ciclo do banco
 * @history 2026-12-15 | 0.1.0 | Matheus Rodrigues | INIT |
 *          Initial backend foundation / Fundação inicial do backend
```

#### `backend/src/people/repository.js`

```text
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FEAT | Account management status / Situação e gerenciamento de contas
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account linking / Vinculação de contas de acesso
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
```

#### `backend/src/people/routes.js`

```text
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FEAT | Account management routes / Rotas de gerenciamento de contas
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
```

#### `frontend/README.md`

```text
```

#### `frontend/src/features/people/People.jsx`

```text
 * @history 2026-12-19 | 1.3.1 | Matheus Rodrigues | FIX | Repeated tab navigation / Navegação repetida entre abas
 * @history 2026-12-19 | 1.3.0 | Matheus Rodrigues | FIX | Account tab authorization and profile navigation / Autorização da aba de conta e navegação entre perfis
 * @history 2026-12-18 | 1.2.0 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
```

#### `frontend/src/features/people/model.js`

```text
 * @history 2026-12-18 | 1.2.0 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
```

#### `frontend/src/features/people/people.css`

```text
 * @history 2026-12-19 | 1.4.0 | Matheus Rodrigues | FEAT | Sticky profile and access panel / Perfil fixo e painel de acesso
 * @history 2026-12-19 | 1.3.0 | Matheus Rodrigues | FEAT | Account lifecycle styles and responsive actions / Estilos do ciclo de vida das contas e ações responsivas
 * @history 2026-12-18 | 1.2.0 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
```

#### `frontend/src/routes/router.jsx`

```text
 * @history 2026-12-17 | 1.5.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-17 | 1.4.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Settings demo / Demonstração de configurações
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
```

### Lacunas de metadados fora da correção de cabeçalhos

Os registros abaixo foram identificados na leitura do inventário, sem criar uma história anterior fictícia. Regularizar quando o arquivo for tocado em escopo autorizado.

| Caminho | Observação |
|---|---|
| `backend/src/people/jobRightsResolver.js` | versão atual diverge da última entrada de histórico |
| `frontend/src/components/global/charts/BreakdownDonut.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/components/global/feedback/NotFound.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/components/global/feedback/PendingModulePage.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/components/global/feedback/UnderConstruction.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/components/global/filters/FilterBar.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/components/global/indicators/StatCard.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/components/global/indicators/indicatorFormat.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/components/global/layout/PageHeader.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/components/global/layout/SectionCard.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/components/global/tables/Pagination.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/components/FinancialAccountCard.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/components/FinancialAccountDrawer.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/components/FinancialCategoryDrawer.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/components/FinancialCategorySettings.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/components/FinancialSectionPlaceholder.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/components/FinancialSettlementDrawer.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/components/FinancialTransferDrawer.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/config/financialSections.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/data/financialEvolution.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/data/financialLaunchesDemo.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/data/financialOverviewDemo.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/data/launchFilters.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/data/launchValidation.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/data/movements.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/data/obligations.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/hooks/useAccountSession.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/hooks/useCategorySession.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/hooks/useLaunchSession.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/pages/FinancialAccounts.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/pages/FinancialEvolution.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/pages/FinancialGeneral.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/pages/FinancialMovements.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/financial/pages/FinancialOverview.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/home/components/CashFlowChart.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/features/home/components/PaymentBreakdown.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/index.css` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/main.jsx` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/src/utils/pagination.js` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/account-session.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/category-session.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/dashboard-demo.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/financial-evolution.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/financial-launches-demo.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/financial-overview-demo.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/financial-routes.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/financial-sections.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/indicator-format.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/launch-filters.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/launch-session.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/movements.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/tests/obligations.test.mjs` | versão individual legada desconhecida; preservar sem inventar |
| `frontend/vite.config.js` | versão individual legada desconhecida; preservar sem inventar |

---

## Inventário anterior integral — histórico (R20 e anteriores)

O conteúdo a seguir é preservado como evidência, incluindo estados antigos, limites substituídos e duplicidades históricas. Para situação vigente, usar as seções R21 acima.

# Inventário de arquivos e responsabilidades

**ERP Company · FoodManager | Versão documental 1.0.1 | 15/12/2026**  
**Marco:** Commit 18 aplicado por confirmação do responsável (hash e testes pós-aplicação pendentes); Commit 19 autorizado, implementação inicial entregue, instalação e validação HTTP pendentes. A versão documental não é a versão 1.0.0 do software.

## Adendo 21/12/2026 — 31.1: fundação de Produtos

Base de desenvolvimento: arquivo do commit `b64cba8` + incrementos R10/R11, conferência local do commit `aa8f326` por preflight obrigatório. Versão do produto preservada: 0.19.1. Autorização específica para desenvolvimento 31.1; sem implantação, carga de dados ou alterações do frontend.

| Caminho | Responsabilidade |
|---|---|
| `backend/src/products/model.js` | Domínio, validação, referências e projeção de direitos; Specific, MVP |
| `backend/src/products/repository.js` | Contador empresarial e gravação por revisão compartilhada; Specific, MVP |
| `backend/src/products/routes.js` | API administrativa autenticada e contratos; Specific, MVP |
| `backend/tests/products.test.js` | Regras, persistência por dublê, fronteiras e auditoria; Test |
| `backend/integration/products.test.js` | Cenários HTTP/MongoDB real, exclusivamente bases de teste; Test |
| `backend/src/catalogs/repository.js`, `routes.js` | Projeções separadas e proteção da referência ativa por revisão única |
| `backend/src/auth/permissions.js`, `service.js`, `routes.js` | Direitos explícitos e contexto de Produtos; origem obrigatória para PATCH |
| `backend/src/core/audit/sanitizer.js` | Eventos administrativos de produto/recheio |
| `backend/integration/lab27.js` | Limpeza do contador exclusivamente na unidade sintética |
| `backend/package.json`, `backend/README.md` | Comandos e contrato de teste, sem mudança de versão ou dependências |

A integração visual continua na etapa 31.2. Sem alterações de preço, acréscimos, disponibilidade operacional ou venda em 31.1.

## Adendo 21/12/2026 — QA visual de Produtos (prévio ao 31.1)

Base enviada: `b64cba8feccddf1506e1c4d6944ad3bdf5faf59f`. Produto mantém 0.19.1. Prévia exclusivamente de laboratório; não é conclusão do 31.1, 31.2 ou demais entregas. Os registros anteriores abaixo permanecem históricos.

| Caminho | Responsabilidade / classificação |
|---|---|
| `frontend/src/features/products/ProductsPreview.jsx` | UI interativa de laboratório; Specific, Experimental; 0.1.1 menu flutuante e ações superiores |
| `frontend/src/features/products/previewModel.js` | Catálogo de exemplo e regras em memória; Specific, Experimental |
| `frontend/src/features/products/products.css` | Estilos da prévia; Specific, Experimental; 0.1.1 menu flutuante e ações superiores |
| `frontend/tests/productsPreview.test.mjs` | Contratos de simulação e isolamento; Test |
| `frontend/src/routes/router.jsx` | Modo explícito `qa-products`, loopback, AuthGate preservado; Specific |
| `frontend/.gitignore` | Ignorar saída `dist-qa-products`, alteração 21/12/2026 por Matheus Rodrigues; arquivo legado sem metadados novos |
| `frontend/eslint.config.js` | Ignorar build separado de QA; Adaptable |
| `backend/integration/labQa.js` | Reutilizar laboratório autenticado e escolher saída isolada; Specific, Test |
| `backend/package.json` | Novo script `lab:qa:products`; declarar Playwright 1.66.1 já presente no lockfile; versão de produto 0.19.1, modificado 21/12/2026 por Matheus Rodrigues; Test |

Não foram alterados lockfiles, rotas comerciais do backend, modelos de banco, permissões reais ou arquivos de produção. Perfil escolhido dentro da prévia é simulação de UI, não sessão real de outro usuário. `lab:qa` original preservado.

## 1. Escopo do inventário

Base: `frontend(4).zip` (59 arquivos-fonte, idênticos a `Frontend(3).zip`), 14 testes recuperados e cinco arquivos de configuração do pacote separado. O inventário identifica responsabilidades observáveis por caminho/nomes e inspeção pontual; não certifica autoria, data de criação ou versão por arquivo. Metadados legados desconhecidos permanecem não verificados. O status é histórico da implementação frontend, não homologação. Classificação Core é candidata, não extração oficial.

## 2. Código-fonte — 59 arquivos preservados

Os caminhos abaixo são relativos a `frontend/src/`. Todos permanecem sem alteração; arquivos em `features/financial/data/` usam lógica demonstrativa/em memória e não representam backend.

| Caminho | Responsabilidade | Classificação candidata |
|---|---|---|
| `App.css` | Estilos específicos da aplicação | Specific |
| `App.jsx` | Composição do layout principal e conteúdo de rotas | Specific |
| `components/global/charts/BreakdownDonut.jsx` | Gráfico de distribuição reutilizável | Reusable |
| `components/global/charts/CashFlowChart.jsx` | Gráfico de fluxo de caixa reutilizável | Reusable |
| `components/global/feedback/NotFound.jsx` | Feedback de rota inexistente | Reusable |
| `components/global/feedback/PendingModulePage.jsx` | Página reservada de módulo futuro | Reusable |
| `components/global/feedback/UnderConstruction.jsx` | Feedback de funcionalidade em construção | Reusable |
| `components/global/filters/FilterBar.jsx` | Barra reutilizável de filtros | Reusable |
| `components/global/indicators/StatCard.jsx` | Card reutilizável de indicador | Reusable |
| `components/global/indicators/indicatorFormat.js` | Formatação de indicadores e tons | Reusable |
| `components/global/layout/PageHeader.jsx` | Cabeçalho reutilizável de página | Reusable |
| `components/global/layout/SectionCard.jsx` | Card reutilizável de seção | Reusable |
| `components/global/tables/Pagination.jsx` | Controle visual de paginação | Reusable |
| `features/financial/components/FinancialAccountCard.jsx` | Card de conta financeira | Adaptable |
| `features/financial/components/FinancialAccountDrawer.jsx` | Formulário lateral de conta | Adaptable |
| `features/financial/components/FinancialCategoryDrawer.jsx` | Formulário lateral de categoria | Adaptable |
| `features/financial/components/FinancialCategorySettings.jsx` | Configuração de categorias/subcategorias | Adaptable |
| `features/financial/components/FinancialLaunchDrawer.css` | Estilos do formulário de lançamento | Adaptable |
| `features/financial/components/FinancialLaunchDrawer.jsx` | Formulário lateral de lançamento | Adaptable |
| `features/financial/components/FinancialSectionPlaceholder.jsx` | Página reservada de seção financeira | Adaptable |
| `features/financial/components/FinancialSettlementDrawer.jsx` | Formulário de liquidação | Adaptable |
| `features/financial/components/FinancialTabs.jsx` | Abas financeiras | Adaptable |
| `features/financial/components/FinancialTransferDrawer.jsx` | Formulário de transferência | Adaptable |
| `features/financial/config/financialSections.js` | Metadados de seções e escopos financeiros | Adaptable |
| `features/financial/data/accountSession.js` | Cadastro e estado de contas em memória | Adaptable |
| `features/financial/data/categoryCatalog.js` | Catálogo e validação de categorias | Adaptable |
| `features/financial/data/categorySession.js` | Cadastro de categorias em memória | Adaptable |
| `features/financial/data/financialEvolution.js` | Cálculos e comparação de evolução financeira | Adaptable |
| `features/financial/data/financialLaunchesDemo.js` | Base demonstrativa e agregações de lançamentos | Adaptable |
| `features/financial/data/financialOverviewDemo.js` | Indicadores financeiros demonstrativos | Adaptable |
| `features/financial/data/launchFilters.js` | Busca, filtros, ordenação e paginação de lançamentos | Adaptable |
| `features/financial/data/launchSession.js` | Sessão de lançamentos em memória | Adaptable |
| `features/financial/data/launchValidation.js` | Validação de rascunho, valores e datas | Adaptable |
| `features/financial/data/movements.js` | Transferências, extrato e estornos em memória | Adaptable |
| `features/financial/data/obligations.js` | Obrigações e liquidação parcial | Adaptable |
| `features/financial/hooks/useAccountSession.js` | Integração de sessão de contas com React | Adaptable |
| `features/financial/hooks/useCategorySession.js` | Integração de sessão de categorias com React | Adaptable |
| `features/financial/hooks/useLaunchSession.js` | Integração de sessão de lançamentos com React | Adaptable |
| `features/financial/pages/FinancialAccounts.jsx` | Tela de contas e caixas | Adaptable |
| `features/financial/pages/FinancialEvolution.jsx` | Tela de evolução e comparação | Adaptable |
| `features/financial/pages/FinancialGeneral.jsx` | Layout/seções do financeiro | Adaptable |
| `features/financial/pages/FinancialLaunches.jsx` | Tela de lançamentos | Adaptable |
| `features/financial/pages/FinancialMovements.jsx` | Tela de extrato e transferências | Adaptable |
| `features/financial/pages/FinancialObligations.jsx` | Telas de contas a pagar/receber | Adaptable |
| `features/financial/pages/FinancialOverview.jsx` | Visão Geral financeira | Adaptable |
| `features/financial/routes/financialRoutes.jsx` | Rotas filhas do financeiro | Adaptable |
| `features/home/components/CashFlowChart.jsx` | Composição do gráfico de caixa da home | Specific |
| `features/home/components/PaymentBreakdown.jsx` | Composição de meios de pagamento da home | Specific |
| `features/home/data/dashboardDemo.js` | Dados/indicadores demonstrativos da home | Specific |
| `features/home/pages/Home.jsx` | Dashboard inicial demonstrativo | Specific |
| `features/settings/pages/SettingsPage.jsx` | Página de configurações e categorias financeiras | Specific |
| `index.css` | Estilos globais da interface | Specific |
| `layouts/components/Header.jsx` | Cabeçalho da aplicação | Adaptable |
| `layouts/components/Sidebar.jsx` | Navegação lateral e responsividade | Adaptable |
| `layouts/components/navigation.js` | IDs, rótulos e caminhos de menu/abas | Adaptable |
| `main.jsx` | Entrada React, ChakraProvider e RouterProvider | Specific |
| `routes/router.jsx` | Árvore de rotas HashRouter e páginas reservadas | Specific |
| `theme/system.js` | Tokens e sistema visual Chakra | Adaptable |
| `utils/pagination.js` | Cálculo reutilizável de paginação | Reusable |

## 3. Configuração e testes recuperados

| Caminho em frontend/ | Responsabilidade |
|---|---|
| `package.json` | Dependências e scripts; nome frontend, versão 0.0.0 |
| `package-lock.json` | Versões resolvidas, reprodução de instalação |
| `vite.config.js` | Configuração de build/desenvolvimento |
| `eslint.config.js` | Regras de análise estática |
| `index.html` | Entrada HTML |
| `tests/account-session.test.mjs` | Testes automatizados recuperados — account session |
| `tests/category-session.test.mjs` | Testes automatizados recuperados — category session |
| `tests/dashboard-demo.test.mjs` | Testes automatizados recuperados — dashboard demo |
| `tests/financial-evolution.test.mjs` | Testes automatizados recuperados — financial evolution |
| `tests/financial-launches-demo.test.mjs` | Testes automatizados recuperados — financial launches demo |
| `tests/financial-overview-demo.test.mjs` | Testes automatizados recuperados — financial overview demo |
| `tests/financial-routes.test.mjs` | Testes automatizados recuperados — financial routes |
| `tests/financial-sections.test.mjs` | Testes automatizados recuperados — financial sections |
| `tests/indicator-format.test.mjs` | Testes automatizados recuperados — indicator format |
| `tests/launch-filters.test.mjs` | Testes automatizados recuperados — launch filters |
| `tests/launch-session.test.mjs` | Testes automatizados recuperados — launch session |
| `tests/movements.test.mjs` | Testes automatizados recuperados — movements |
| `tests/navigation.test.mjs` | Testes automatizados recuperados — navigation |
| `tests/obligations.test.mjs` | Testes automatizados recuperados — obligations |

## 4. Documentação nova e referências

Arquivos raiz README, ARCHITECTURE, CODING_STANDARDS, CONTRIBUTING, CHANGELOG, FILE_REGISTRY e ROADMAP; `docs/requirements/REQUIREMENTS.md`, `docs/references/INDEX.md`, referências originais, `docs/validation/BASELINE_COMMIT17.md`, logs, PDFs didáticos e manifesto da entrega. O pacote de impressão preserva 42 arquivos originais sob `docs/printing/ERPCompany_Printing_Docs_v0.1.1/`, incluindo 6 `.cjs` experimentais, não importados pelo frontend nem instalados como backend. Nenhum arquivo de aplicação novo/alterado/excluído.

## 5. Atualização do inventário

A cada mudança registrar caminho, função, camada, autor/data/versão quando conhecidos, status, categoria ERP e motivo. Arquivos JSON/lockfile não admitem comentários; manter aqui a informação relevante. Não inventar metadados para arquivos anteriores. Dependências novas, scripts e módulos do backend só entram após implementação autorizada. Usar SHA-256/manifesto da entrega para verificação; não confundir igualdade de bytes com revisão funcional completa.

## 6. Backend — novos arquivos do Commit 19

| Caminho | Responsabilidade / camada | Categoria |
|---|---|---|
| backend/package.json | Manifesto ESM, dependência Express 5.3.0, scripts; versão inicial 0.1.0, autoria assistida ERP Company, criado 15/12/2026, Development/MVP | Specific |
| backend/package-lock.json | **Pendente de geração local**, não entregue; arquivo gerado pelo npm, não editar manualmente | Specific |
| backend/.env.example | Modelo local sem segredos | Adaptable |
| backend/.gitignore | Proteção de arquivos locais | Adaptable |
| backend/src/config/environment.js | Validação e leitura de ambiente / Infrastructure | Adaptable |
| backend/src/core/http/problem.js | Contrato de erros / Infrastructure | Reusable |
| backend/src/app.js | Composição Express / Application | Specific |
| backend/src/index.js | Entrada e ciclo de vida HTTP / Infrastructure | Specific |
| backend/tests/config.test.js | 21 testes unitários de configuração / Test | Adaptable |
| backend/tests/problem.test.js | 3 testes unitários de erros / Test | Reusable |
| backend/tests/http.test.js | 8 testes HTTP reais, execução bloqueada / Test | Adaptable |
| backend/README.md | Instalação e manutenção / Documentation | Adaptable |

Documentos raiz atualizados: README, ARCHITECTURE, CHANGELOG, FILE_REGISTRY, ROADMAP v1.0.1. Novas evidências docs/validation/COMMIT19.md, logs commit19-* e manifesto MANIFEST_COMMIT19.sha256. PDFs do Commit 18 permanecem históricos; Markdown é vigente. Nenhum arquivo frontend ou histórico de impressão modificado.


## 31.2 — Integrated product UI / Interface integrada de produtos

| File / Arquivo | Purpose / Finalidade |
|---|---|
| `frontend/src/features/products/ProductsIntegrated.jsx` | Interface administrativa persistente, sem fallback fictício |
| `frontend/src/features/products/ProductPresentation.jsx` | Tabela, cards, menu flutuante e diálogos compartilhados |
| `frontend/src/features/products/productDisplay.js` | Formatação, pesquisa e filtros comuns |
| `frontend/src/features/products/integratedModel.js` | Projeção por ID, rascunho e validação de direitos |
| `frontend/src/features/products/productsApi.js` | Contrato HTTP, revisão e erros; sem repetição automática |
| `frontend/tests/productsIntegrated.test.mjs` | Contratos de integração com dublê de API |
| `backend/integration/qaProductFixtures.js` | 53 exemplos persistidos via APIs autorizadas no lab isolado |
| `backend/tests/qaProductFixtures.test.js` | Validação das fixtures e escopo |
| `backend/integration/productsUi.test.js` | Cenário de navegador HTTP/MongoDB real, execução local |
| `backend/src/auth/authorization.js` | Navegação segue direito existente product.read; sem nova concessão |
| `frontend/src/features/auth/context/AuthContext.jsx` | Remontagem por empresa, unidade e operador |
| `frontend/src/features/products/ProductsPreview.jsx`, `previewModel.js` | Reuso de apresentação; simulação isolada preservada |
| `frontend/src/routes/router.jsx`, `frontend/src/layouts/components/navigation.js` | Rota normal persistente e modo de prévia isolado |
| `frontend/.gitignore`, `frontend/eslint.config.js` | Ignorar apenas saída de build adicional do laboratório |
| `backend/integration/labQa.js`, `backend/integration/qaLabFixtures.js`, `backend/package.json` | Comandos QA integrados; sem nova dependência ou versão de produto |
| `backend/tests/authorization.test.js`, `frontend/tests/navigation.test.mjs`, `frontend/tests/productsPreview.test.mjs` | Regressão de navegação e prévia |


## Adendo 31.2 — R17: controle de metadados / Metadata control

Correção documental da mesma entrega ainda não commitada. Versão do produto 0.19.1 e versões de arquivo R16 preservadas. Nenhuma lógica alterada.

### Arquivos sem cabeçalho de código

| Caminho | Identificação e histórico da alteração de 21/12/2026 |
|---|---|
| `backend/package.json` | Matheus Rodrigues; versão do produto 0.19.1 (mantida); CHORE — Integrated product QA scripts / Comandos do QA integrado de produtos. JSON sem comentários. |
| `frontend/.gitignore` | Matheus Rodrigues; versão individual anterior não informada; CHORE — Ignore integrated QA output / Ignorar saída do QA integrado. Regras de exclusão intactas. |

### Conferência obrigatória antes de cada entrega

Comparar inventário e diff contra a base autorizada; conferir identificação, autoria, criação, data de modificação, versão por arquivo, histórico mais recente correspondente, descrição bilíngue, camada, status, escopo e ERP Core. Manter até cinco entradas no cabeçalho (mais recente primeiro) e arquivar integralmente as anteriores neste inventário ou em histórico rastreável, sem perda. Não modificar arquivos gerados ou terceiros. JSON e arquivos que não usam o cabeçalho padrão devem ser registrados aqui. Conferir consistência de manifestos/hashes e executar QA aplicável. Bloquear a entrega para correção quando houver falhas ou registrar explicitamente as exceções aceitas. Não inventar histórico ou versões desconhecidas.

### Histórico de cabeçalhos arquivado integralmente

Entradas antigas deslocadas exclusivamente para cumprir o limite de cinco de `CODING_STANDARDS.md` (§2). Datas, autores, versões, ações e descrições originais preservadas, inclusive identificações institucionais históricas.

#### `backend/src/auth/authorization.js`

```text
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
```

#### `frontend/src/features/auth/context/AuthContext.jsx`

```text
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
```

#### `frontend/src/routes/router.jsx`

```text
 * @history 2026-12-18 | 1.6.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 1.5.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-17 | 1.4.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Settings demo / Demonstração de configurações
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
```

#### `FILE_REGISTRY.md`

```text
```


## Adendo 31.2 — correção de seletores do teste integrado / Integrated test locator fix

21/12/2026 · Matheus Rodrigues · versão do produto 0.19.1 preservada. Base R17, último commit confirmado `b71b3a3`; mesma entrega 31.2 ainda não commitada.

| Caminho | Versão | Alteração |
|---|---|---|
| `backend/integration/productsUi.test.js` | 0.1.1 | FIX — pesquisa restrita à região de Produtos, por papel textbox e nome exato; seletores do formulário por papel e nome em vez de posição; demais ações revisadas. Nenhuma alteração das regras, dos dados ou das asserções de negócio. |
| `FILE_REGISTRY.md` | 1.0.6 | FIX — registro da correção e preservação dos históricos. |

Evidência local informada: `test:products:ui` 14/14, `test:products` 18/18, `test:products:mongodb` 2/2, `check` aprovado. `test:products:ui:mongodb` 0/1: ambiguidade de `getByLabel('Pesquisar')` (botão global e campo de texto) na linha 55. Não considerar o fluxo integrado completo aprovado. Reexecutar `npm run test:products:ui:mongodb` no ambiente local após a correção; sem mudança de frontend comercial, APIs, banco ou dependências.

### Histórico anterior arquivado — FILE_REGISTRY.md

```text
```


## Adendo 22/12/2026 — 31.3 / R20: integração de acréscimos

Base f294562; versão do produto 0.19.1. Implementação em cópia para QA, não aplicada nem homologada. Conferência de metadados obrigatória.

| Arquivo | Versão anterior | Nova versão | Responsabilidade |
|---|---|---|---|
| `FILE_REGISTRY.md` | 1.0.6 | 1.1.0 | Extra integration file inventory / Inventário de arquivos da integração de acréscimos |
| `backend/integration/labQa.js` | 0.19.3 | 0.20.0 | Seed extra lab samples / Semear exemplos de acréscimos no laboratório |
| `backend/integration/products.test.js` | 0.1.0 | 0.2.0 | Cross-type HTTP and MongoDB cases / Cenários HTTP e MongoDB entre tipos |
| `backend/integration/productsUi.test.js` | 0.1.1 | 0.2.0 | Integrated extra browser cases / Cenários de navegador integrado de acréscimos |
| `backend/integration/qaProductFixtures.js` | 0.1.0 | 0.2.0 | Isolated extra fixtures / Exemplos isolados de acréscimos |
| `backend/src/auth/permissions.js` | 0.19.1 | 0.20.0 | Independent extra rights / Direitos independentes de acréscimos |
| `backend/src/catalogs/repository.js` | 0.19.1 | 0.20.0 | Separate extra events and history / Eventos e histórico separados de acréscimos |
| `backend/src/core/audit/sanitizer.js` | 0.19.1 | 0.20.0 | Extra audit allowlist / Lista permitida da auditoria de acréscimos |
| `backend/src/products/model.js` | 0.1.0 | 0.2.0 | Independent extra domain / Domínio independente de acréscimos |
| `backend/src/products/repository.js` | 0.1.0 | 0.2.0 | Shared commercial counter and extra projection / Contador comercial compartilhado e projeção de acréscimos |
| `backend/src/products/routes.js` | 0.1.0 | 0.2.0 | Authenticated extra endpoints / Rotas autenticadas de acréscimos |
| `backend/tests/products.test.js` | 0.1.0 | 0.2.0 | Extra invariants and shared sequence tests / Testes de invariantes de acréscimos e sequência compartilhada |
| `backend/tests/qaProductFixtures.test.js` | 0.1.0 | 0.2.0 | Extra fixture contracts / Contratos de exemplos de acréscimos |
| `frontend/src/features/products/ProductsIntegrated.jsx` | 0.1.0 | 0.2.0 | Persistent extras and fresh tab revisions / Acréscimos persistentes e revisão atualizada por aba |
| `frontend/src/features/products/integratedModel.js` | 0.1.0 | 0.2.0 | Extra drafts and validation / Rascunhos e validação de acréscimos |
| `frontend/src/features/products/productsApi.js` | 0.1.0 | 0.2.0 | Distinct extra API contract / Contrato próprio da API de acréscimos |
| `frontend/tests/productsIntegrated.test.mjs` | 0.1.0 | 0.2.0 | Extra UI contract tests / Testes de contratos da interface de acréscimos |
| `backend/package.json` | 0.19.1 | 0.19.1 | TEST 22/12/2026, Matheus Rodrigues: add focused extras script / adicionar comando direcionado de acréscimos; JSON sem comentários, sem mudança de dependências |

### Históricos excedentes preservados integralmente / Archived header history

- `backend/src/auth/permissions.js` — * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
- `backend/src/auth/permissions.js` — * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
- `backend/src/auth/permissions.js` — * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
- `backend/src/auth/permissions.js` — * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
- `backend/src/auth/permissions.js` — * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
- `backend/src/auth/permissions.js` — * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
- `backend/src/catalogs/repository.js` — * @history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
- `backend/src/catalogs/repository.js` — * @history 2026-12-18 | 0.17.0-rc.3 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
- `backend/src/catalogs/repository.js` — * @history 2026-12-18 | 0.17.0-rc.1 | Matheus Rodrigues | FEAT | Parameter API / API de parâmetros por função
- `backend/src/catalogs/repository.js` — * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
- `backend/src/catalogs/repository.js` — * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
- `backend/src/catalogs/repository.js` — * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account creation audit / Auditoria da criação de contas
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | FEAT | Single-use grants / Autorizações de uso único
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-17 | 0.8.1 | Matheus Rodrigues | FEAT | Technical identity and MFA / Identidade técnica e MFA
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
- `FILE_REGISTRY.md` — @history 2026-12-21 | 1.0.2 | Matheus Rodrigues | DOCS | Product preview / Prévia de produtos

Os históricos anteriores do inventário permanecem intactos. Exceções de arquivos não alterados (R18) permanecem fora do escopo.


## Adendo R22 — 32.1, alteração de preços

Versão 0.19.1 do produto preservada. 15 arquivos modificados, nenhum novo/excluído. Alteração individual com confirmação e trilha interna; consulta de histórico adiada. Registro da entrega não equivale ao commit.

| Arquivo | Antes → Depois | Históricos | Tipo |
|---|---|---|---|
| `FILE_REGISTRY.md` | 1.1.1 → 1.2.0 | 7 → 7 | DOCS |
| `backend/integration/labQa.js` | 0.20.0 → 0.21.0 | 3 → 4 | TEST |
| `backend/integration/products.test.js` | 0.2.0 → 0.3.0 | 2 → 3 | TEST |
| `backend/integration/productsUi.test.js` | 0.2.0 → 0.3.0 | 3 → 4 | TEST |
| `backend/src/auth/permissions.js` | 0.20.1 → 0.21.0 | 7 → 7 | FEAT |
| `backend/src/catalogs/repository.js` | 0.20.1 → 0.21.0 | 7 → 7 | FEAT |
| `backend/src/core/audit/sanitizer.js` | 0.20.1 → 0.21.0 | 7 → 7 | FEAT |
| `backend/src/products/model.js` | 0.2.0 → 0.3.0 | 2 → 3 | FEAT |
| `backend/src/products/repository.js` | 0.2.0 → 0.3.0 | 2 → 3 | FEAT |
| `backend/src/products/routes.js` | 0.2.0 → 0.3.0 | 2 → 3 | FEAT |
| `backend/tests/products.test.js` | 0.2.0 → 0.3.0 | 2 → 3 | TEST |
| `frontend/src/features/products/ProductsIntegrated.jsx` | 0.2.0 → 0.3.0 | 2 → 3 | FEAT |
| `frontend/src/features/products/integratedModel.js` | 0.2.0 → 0.3.0 | 2 → 3 | FEAT |
| `frontend/src/features/products/productsApi.js` | 0.2.0 → 0.3.0 | 2 → 3 | FEAT |
| `frontend/tests/productsIntegrated.test.mjs` | 0.2.0 → 0.3.0 | 2 → 3 | TEST |

### Históricos excedentes preservados — R22

- `backend/src/auth/permissions.js` — * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
- `backend/src/catalogs/repository.js` — * @history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account creation audit / Auditoria da criação de contas
- `FILE_REGISTRY.md` — @history 2026-12-21 | 1.0.2 | Matheus Rodrigues | DOCS | Product preview / Prévia de produtos

Conservar todos os históricos anteriores, 52 versões legadas desconhecidas e uma divergência sinalizada em R21. Não atribuir versões/commits sem evidência.


## Adendo R25 — 32.2, Cardápio e disponibilidade

Plano R24 autorizado. Versão 0.19.1 preservada. 25 arquivos modificados, nenhum novo/excluído. Registro de entrega, não confirmação de commit.

| Arquivo | Antes → Depois | Históricos | Tipo |
|---|---|---|---|
| `FILE_REGISTRY.md` | 1.2.0 → 1.3.0 | 7 → 7 | DOCS |
| `backend/integration/catalogs.test.js` | 0.17.0 → 0.18.0 | 3 → 4 | TEST |
| `backend/integration/labQa.js` | 0.21.0 → 0.22.0 | 4 → 5 | TEST |
| `backend/integration/products.test.js` | 0.3.0 → 0.4.0 | 3 → 4 | TEST |
| `backend/integration/productsUi.test.js` | 0.3.0 → 0.4.0 | 4 → 5 | TEST |
| `backend/integration/qaProductFixtures.js` | 0.2.0 → 0.3.0 | 2 → 3 | TEST |
| `backend/src/auth/authorization.js` | 0.15.1 → 0.16.0 | 6 → 7 | FEAT |
| `backend/src/auth/permissions.js` | 0.21.0 → 0.22.0 | 7 → 7 | FEAT |
| `backend/src/auth/service.js` | 0.19.2 → 0.20.0 | 7 → 7 | FEAT |
| `backend/src/catalogs/jobRights.js` | 0.19.0-rc.1 → 0.20.0 | 5 → 6 | FEAT |
| `backend/src/catalogs/repository.js` | 0.21.0 → 0.22.0 | 7 → 7 | FEAT |
| `backend/src/core/audit/sanitizer.js` | 0.21.0 → 0.22.0 | 7 → 7 | FEAT |
| `backend/src/products/model.js` | 0.3.0 → 0.4.0 | 3 → 4 | FEAT |
| `backend/src/products/repository.js` | 0.3.0 → 0.4.0 | 3 → 4 | FEAT |
| `backend/src/products/routes.js` | 0.3.0 → 0.4.0 | 3 → 4 | FEAT |
| `backend/tests/authorization.test.js` | 0.12.1 → 0.13.0 | 4 → 5 | TEST |
| `backend/tests/products.test.js` | 0.3.0 → 0.4.0 | 3 → 4 | TEST |
| `backend/tests/qaProductFixtures.test.js` | 0.2.0 → 0.3.0 | 2 → 3 | TEST |
| `frontend/src/features/products/ProductsIntegrated.jsx` | 0.3.0 → 0.4.0 | 3 → 4 | FEAT |
| `frontend/src/features/products/integratedModel.js` | 0.3.0 → 0.4.0 | 3 → 4 | FEAT |
| `frontend/src/features/products/productDisplay.js` | 0.1.0 → 0.2.0 | 1 → 2 | FEAT |
| `frontend/src/features/products/productsApi.js` | 0.3.0 → 0.4.0 | 3 → 4 | FEAT |
| `frontend/src/features/settings/services/jobRights.js` | 1.0.0 → 1.1.0 | 1 → 2 | FEAT |
| `frontend/tests/jobRights.test.mjs` | 1.0.0 → 1.1.0 | 1 → 2 | TEST |
| `frontend/tests/productsIntegrated.test.mjs` | 0.3.0 → 0.4.0 | 3 → 4 | TEST |

### Históricos excedentes preservados — R25

- `FILE_REGISTRY.md` — @history 2026-12-21 | 1.0.3 | Matheus Rodrigues | FIX | Floating product actions / Acoes flutuantes de produtos
- `backend/src/auth/permissions.js` — * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
- `backend/src/auth/service.js` — * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Effective job permissions / Permissões efetivas da função
- `backend/src/catalogs/repository.js` — * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Explicit laboratory scope / Escopo explícito do laboratório
- `backend/src/core/audit/sanitizer.js` — * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FEAT | Account lifecycle audit / Auditoria do ciclo de vida das contas

Conservar todos os históricos anteriores e pendências de versões legadas registradas em R21. Não atribuir datas, versões ou commits sem evidência.


## Adendo R27 — 32.3, candidata 0.20.0

32.3 autorizado: versão do produto 0.20.0 preparada nesta entrega candidata a QA. Frontend e backend devem ser aplicados juntos. A versão 0.19.1 continua sendo a última confirmada no Git até a aplicação, validação e novo commit. Base informada `a4708b67d2aa92ac66a59085a0a4edb72e546104`; reconstrução ZIP 6bba665 + R21 + 32.1 + 32.2, hashes dos manifestos conferidos e 321 caminhos coincidentes com a cópia de trabalho. Preflight obrigatório; não equivale a conferir HEAD integral do PC. Sem consulta remota, mudança de lógica, dependências, schema, migração ou implantação.

Validação da candidata em Node 22.16.0/npm 10.9.2: `npm run test:products` 34/34; `npm run test:products:ui` 28/28; autorização, contas, prévia e direitos 65/65; total 127/127; `npm run check` aprovado. Os quatro JSON foram atualizados por `npm --offline version 0.20.0 --no-git-tag-version --ignore-scripts` nas respectivas pastas. Comparação estrutural: somente a versão raiz e versão do pacote raiz nos lockfiles mudaram, 79 e 355 entradas de dependências respectivamente preservadas. Lint/build e MongoDB/Playwright reais não reexecutados na candidata por ausência das dependências locais; QA real R26 pertence à base anterior. No PC, conferir versões, executar check e testes direcionados, lint/build, integração de navegador e Lab isolado. Não exigir nova regressão completa se preflight e diff confirmarem exclusivamente versionamento/documentação; qualquer divergência exige reavaliação.

| Arquivo | Antes → Depois | Históricos | Tipo |
|---|---|---|---|
| `CHANGELOG.md` | 1.0.1 → 1.0.2 | 2 → 3 | DOCS |
| `FILE_REGISTRY.md` | 1.3.0 → 1.3.1 | 7 → 7 | DOCS |
| `README.md` | 1.0.1 → 1.0.2 | 2 → 3 | DOCS |
| `ROADMAP.md` | 1.0.1 → 1.0.2 | 2 → 3 | DOCS |
| `backend/README.md` | 1.19.2 → 1.19.3 | 7 → 7 | DOCS |
| `backend/package-lock.json` | 0.19.1 → 0.20.0 | JSON sem cabeçalho | CHORE |
| `backend/package.json` | 0.19.1 → 0.20.0 | JSON sem cabeçalho | CHORE |
| `frontend/README.md` | 1.9.1 → 1.9.2 | 7 → 7 | DOCS |
| `frontend/package-lock.json` | 0.19.1 → 0.20.0 | JSON sem cabeçalho | CHORE |
| `frontend/package.json` | 0.19.1 → 0.20.0 | JSON sem cabeçalho | CHORE |

### Históricos excedentes preservados — R27

- `backend/README.md` — @history 2026-12-18 | 1.14.0 | ERP Company | DOCS | Parameter center / Central de parâmetros
- `frontend/README.md` — @history 2026-12-18 | 1.4.0 | ERP Company | DOCS | Parameter center / Central de parâmetros
- `FILE_REGISTRY.md` — @history 2026-12-21 | 1.0.4 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos

### Metadados JSON — R27

- `backend/package-lock.json` — 2026-12-22 | 0.20.0 | Matheus Rodrigues | CHORE | Bump product version without dependency changes / Atualização da versão do produto sem alteração de dependências. Autoria e criação antigas não inferidas.
- `backend/package.json` — 2026-12-22 | 0.20.0 | Matheus Rodrigues | CHORE | Bump product version without dependency changes / Atualização da versão do produto sem alteração de dependências. Autoria e criação antigas não inferidas.
- `frontend/package-lock.json` — 2026-12-22 | 0.20.0 | Matheus Rodrigues | CHORE | Bump product version without dependency changes / Atualização da versão do produto sem alteração de dependências. Autoria e criação antigas não inferidas.
- `frontend/package.json` — 2026-12-22 | 0.20.0 | Matheus Rodrigues | CHORE | Bump product version without dependency changes / Atualização da versão do produto sem alteração de dependências. Autoria e criação antigas não inferidas.

Preservar as 53 pendências de identificação histórica R21 e os demais registros originais. Próximo: 33 — abertura e sessão compartilhada do Caixa, data operacional e bloqueios. Restaurar `next` somente por abertura real posterior, confiável e idempotente; não restaurar `manual`, `pending`, inativos nem no mesmo expediente. 34–37: PDV, carrinho, pedidos e pagamentos; revalidar disponibilidade no servidor e preservar snapshots de preço por inclusão. Sem bloqueio de venda real ou restauração automática já integrados. Manter 38–71 e prazo operacional 04/01/2027 (risco alto); sem autorização de produção. Pendências de Equipe e 21 cenários 28.2, agendamentos 30.5.6, gestão coletiva 30.6 e consulta visual de histórico de preços, gráfico e reajuste coletivo mantidos; não cancelados.


## R31 — Histórico excedente preservado

### `frontend/src/routes/router.jsx`

```text
 * @history 2026-12-18 | 1.6.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

`backend/package.json`: scripts e check do Caixa; versão de pacote 0.20.0, sem dependências novas. `frontend/.gitignore`: ignorar dist-qa-cash; versão individual legada desconhecida. Ambos modificados por Matheus Rodrigues em 23/12/2026, sem inserir cabeçalho incompatível. `frontend/eslint.config.js`: exclusão apenas da saída gerada de QA, sem regra de lint relaxada.


## R32 — Correção de seletores do teste de Caixa (23/12/2026)

- `backend/integration/cashPreviewUi.test.js`: 0.1.0 → 0.1.1; dois seletores de combobox por nome acessível e unicidade explícita; demais asserções preservadas.
- `FILE_REGISTRY.md`: 1.3.2 → 1.3.3; 327 caminhos preservados, nenhum novo/excluído nesta correção.
- Histórico excedente preservado integralmente — `FILE_REGISTRY.md`:
  - @history 2026-12-21 | 1.0.6 | Matheus Rodrigues | FIX | Integrated browser test locators / Seletores do teste integrado de navegador


## R35 — Histórico excedente preservado

### `backend/integration/lab27.js`

```text
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
```

### `backend/src/auth/authorization.js`

```text
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
```

### `backend/src/auth/permissions.js`

```text
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
```

### `backend/src/auth/routes.js`

```text
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
```

### `backend/src/auth/service.js`

```text
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Session revalidation / Revalidação das sessões
```

### `backend/src/core/audit/sanitizer.js`

```text
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
```

### `frontend/src/routes/router.jsx`

```text
 * @history 2026-12-18 | 1.7.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

`backend/package.json`: comandos e check de Caixa integrado; versão global 0.20.0 e dependências preservadas, sem edição de lockfiles. Metadados de arquivo registrados aqui, sem comentário no JSON.


## R36 — Histórico excedente preservado

### `FILE_REGISTRY.md`

```text
```


## R38 — Histórico excedente preservado

### `backend/integration/labQa.js`

```text
 * @history 2026-12-21 | 0.19.2 | Matheus Rodrigues | TEST | Product visual QA / QA visual de produtos
```

### `backend/src/catalogs/repository.js`

```text
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
```

### `backend/src/core/audit/sanitizer.js`

```text
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Individual history / Histórico individual
```

### `backend/README.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

`backend/package.json`: acrescenta verificação de sintaxe de shiftRestoration.js; versão global 0.20.0, dependências e lockfiles preservados.

| Caminho | Versão anterior | Versão candidata |
|---|---|---|
| `backend/integration/cashIntegratedUi.test.js` | 0.1.0 | 0.2.0 |
| `backend/integration/labQa.js` | 0.22.2 | 0.23.0 |
| `backend/integration/qaProductFixtures.js` | 0.3.0 | 0.4.0 |
| `backend/src/cash/repository.js` | 0.1.0 | 0.2.0 |
| `backend/src/catalogs/repository.js` | 0.22.0 | 0.23.0 |
| `backend/src/core/audit/sanitizer.js` | 0.23.0 | 0.24.0 |
| `backend/src/products/repository.js` | 0.4.0 | 0.5.0 |
| `backend/tests/cash.test.js` | 0.1.0 | 0.2.0 |
| `backend/tests/qaProductFixtures.test.js` | 0.3.0 | 0.4.0 |
| `frontend/src/features/products/ProductsIntegrated.jsx` | 0.4.0 | 0.5.0 |
| `frontend/tests/productsIntegrated.test.mjs` | 0.4.0 | 0.5.0 |
| `CHANGELOG.md` | 1.0.4 | 1.0.5 |
| `ROADMAP.md` | 1.0.4 | 1.0.5 |
| `backend/README.md` | 1.19.5 | 1.19.6 |
| `FILE_REGISTRY.md` | 1.3.5 | 1.3.6 |
| `backend/src/products/shiftRestoration.js` | — | 0.1.0 |
| `backend/package.json` | 0.20.0 | 0.20.0 |


## R40 — Histórico excedente preservado

### `backend/integration/lab27.js`

```text
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
```

### `backend/README.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

`backend/package.json`: verificação de sintaxe do decorador QA e comando de testes complementares; versão 0.20.0 e dependências preservadas.

| Caminho | Versão anterior | Versão candidata |
|---|---|---|
| `backend/integration/cashIntegratedUi.test.js` | 0.2.0 | 0.3.0 |
| `backend/integration/lab27.js` | 0.19.3 | 0.19.4 |
| `backend/tests/cash.test.js` | 0.2.0 | 0.3.0 |
| `CHANGELOG.md` | 1.0.5 | 1.0.6 |
| `ROADMAP.md` | 1.0.5 | 1.0.6 |
| `backend/README.md` | 1.19.6 | 1.19.7 |
| `FILE_REGISTRY.md` | 1.3.6 | 1.3.7 |
| `backend/integration/cashQaControls.js` | — | 0.1.0 |
| `backend/package.json` | 0.20.0 | 0.20.0 |


## R42 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/README.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

| Caminho | Versão anterior | Versão candidata |
|---|---|---|
| `CHANGELOG.md` | 1.0.6 | 1.0.7 |
| `ROADMAP.md` | 1.0.6 | 1.0.7 |
| `README.md` | 1.0.2 | 1.0.3 |
| `backend/README.md` | 1.19.7 | 1.19.8 |
| `frontend/README.md` | 1.9.2 | 1.9.3 |
| `FILE_REGISTRY.md` | 1.3.7 | 1.3.8 |
| `backend/package.json` | 0.20.0 | 0.21.0 |
| `backend/package-lock.json` | 0.20.0 | 0.21.0 |
| `frontend/package.json` | 0.20.0 | 0.21.0 |
| `frontend/package-lock.json` | 0.20.0 | 0.21.0 |


## R45 — Histórico excedente preservado

### `frontend/src/routes/router.jsx`

```text
 * @history 2026-12-18 | 1.8.0 | Matheus Rodrigues | FEAT | Parameter center / Central de parâmetros
```

### `backend/integration/labQa.js`

```text
 * @history 2026-12-21 | 0.19.3 | Matheus Rodrigues | TEST | Integrated product lab / Laboratório integrado de produtos
```

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

| Arquivo | Versão anterior | Versão candidata |
|---|---|---|
| `frontend/src/App.jsx` | 1.2.0 | 1.2.1 |
| `frontend/src/routes/router.jsx` | 1.12.0 | 1.13.0 |
| `frontend/eslint.config.js` | 1.0.2 | 1.0.3 |
| `backend/integration/labQa.js` | 0.23.0 | 0.24.0 |
| `CHANGELOG.md` | 1.0.7 | 1.0.8 |
| `ROADMAP.md` | 1.0.7 | 1.0.8 |
| `FILE_REGISTRY.md` | 1.3.8 | 1.3.9 |
| `backend/README.md` | 1.19.8 | 1.19.9 |
| `frontend/.gitignore` | — | — |
| `backend/package.json` | — | 0.21.0 |

## R46 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

## R47 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

## R49 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

## R50 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

## R51 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

## R52 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

## R53 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/src/features/pdv/PdvPreview.jsx`

```text
```

## R54 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/src/features/pdv/PdvPreview.jsx`

```text
```

### `frontend/src/features/pdv/pdv.css`

```text
```

## R55 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/src/features/pdv/PdvPreview.jsx`

```text
```

### `frontend/src/features/pdv/pdv.css`

```text
```

## R56 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/src/features/pdv/PdvPreview.jsx`

```text
```

### `frontend/src/features/pdv/pdv.css`

```text
```

### `frontend/tests/pdvTablet.test.mjs`

```text
```

### `backend/integration/pdvTabletUi.test.js`

```text
```

## R57 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/src/features/pdv/PdvPreview.jsx`

```text
```

### `frontend/src/features/pdv/pdv.css`

```text
```

### `frontend/tests/pdvTablet.test.mjs`

```text
```

### `backend/integration/pdvTabletUi.test.js`

```text
```

## R58 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/src/features/pdv/PdvPreview.jsx`

```text
```

### `frontend/tests/pdvTablet.test.mjs`

```text
```

### `backend/integration/pdvTabletUi.test.js`

```text
```

## R59 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/src/features/pdv/PdvPreview.jsx`

```text
```

### `frontend/src/features/pdv/pdv.css`

```text
```

### `frontend/tests/pdvTablet.test.mjs`

```text
```

## R60 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/src/features/pdv/PdvPreview.jsx`

```text
```

### `frontend/src/features/pdv/pdv.css`

```text
```

## R61 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `backend/integration/pdvTabletUi.test.js`

```text
```

## R62 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `backend/integration/pdvTabletUi.test.js`

```text
```


## R65 — Histórico excedente preservado

### `frontend/src/features/pdv/PdvPreview.jsx`

```text
```

### `frontend/src/features/pdv/pdv.css`

```text
```

### `frontend/tests/pdvTablet.test.mjs`

```text
```

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```


## R66 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```


## R69 — Histórico excedente preservado

### `backend/src/auth/service.js`

```text
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Current rights and technical reset / Direitos atuais e redefinição técnica
```

### `backend/src/auth/routes.js`

```text
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
```

### `backend/integration/lab27.js`

```text
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FIX | Managed account cleanup / Limpeza de contas gerenciadas
```

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

## R70 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

## R72 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

### `frontend/src/features/auth/context/AuthContext.jsx`

```text
```

### `frontend/src/features/pdv/pdv.css`

```text
```

## R73 — Histórico excedente preservado

### `frontend/src/features/pdv/pdv.css`

```text
```

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```

### `backend/README.md`

```text
```

## R74 — Histórico excedente preservado

### `CHANGELOG.md`

```text
```

### `ROADMAP.md`

```text
```

### `FILE_REGISTRY.md`

```text
```
