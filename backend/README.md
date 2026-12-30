<!-- ERP COMPANY — FOODMANAGER
@file backend/README.md
@module Documentation
@layer Documentation
@description EN: Local backend and isolated database testing / PT: Backend local e teste de bancos isolados
@author ERP Company (elaboração assistida)
@created 2026-12-15
@lastModified 2026-12-29
@modifiedBy Matheus Rodrigues
@version 1.19.64
@status Development
@scope MVP
@erpCore Adaptable
@history 2026-12-29 | 1.19.64 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
@history 2026-12-29 | 1.19.63 | Matheus Rodrigues | FIX | Non-disruptive background reads / Leituras em segundo plano sem interromper digitação
@history 2026-12-29 | 1.19.62 | Matheus Rodrigues | FEAT | Final bounded physical QA / QA físico final delimitado
@history 2026-12-29 | 1.19.61 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
@history 2026-12-29 | 1.19.60 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
@history 2026-12-29 | 1.19.59 | Matheus Rodrigues | FEAT | Manual print intent backend / Backend de solicitações manuais de impressão
@history 2026-12-29 | 1.19.58 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop
-->

## 43.3 — Administração persistente do Delivery (29/12/2026)

Base confirmada localmente: `07fc0f263e7d07a7414e152a8c7c15071316e177` (main, limpa). 43.2 encerrada: 16 arquivos, 467/467 hashes após aplicação, QA local frontend 32/32, navegador 1/1, manual 10/10 e build 5,04 s. Autorização explícita da 43.3 sem produção. Candidata 43.3 não aplicada localmente nem commitada. FoodManager 0.21.0; 0.22.0 planejada, Print Agent 0.3.0 preservado. 42/71 etapas encerradas (59,2% nominal, não prontidão).

- API autenticada GET/POST `/api/v1/delivery/regions` e POST `/api/v1/delivery/regions/minimum`; rota `/delivery` real protegida. `/minhas-entregas` preservada; laboratório 43.2 isolado permanece disponível. Nenhuma mudança no PDV, pedidos, pagamentos ou impressão.
- `delivery_regions_v1`: sequência imutável por empresa/unidade/escopo QA. `delivery_settings_v1`: sequência de valor mínimo por empresa/escopo QA, unidade originadora auditada. Valores em centavos, revisão otimista por sequência com `_id_` único e escrita majority+j. Eventos `from/to` preservam cadastro, taxas e status. Sem exclusão, migração ou importação comercial. Auditoria reutiliza `security_audit_v1` e `security_pending_v1`; recuperação de auditoria pendente. API exibe até 100 eventos ao administrador, armazena todos. Reconstrução lê eventos da sequência, monitorar crescimento antes da escala; sem índice adicional nesta candidata.
- Direitos 196–201 e 207: proprietário/gestor administram, gerente/recepção consultam conforme acesso efetivo. Consulta 201 pode ser atribuída apenas por função pelo mecanismo existente (`jobOnly`), sem concessão individual ou automática a novas funções; ações administrativas não delegáveis. Escopo resolvido pelo servidor, revisão/autorizações revalidadas antes da gravação, conflito 409, resultado incerto exige nova consulta. Sem transação distribuída com mudanças de autorização; manter verificações existentes.
- Valor mínimo inicialmente desligado, zero; ao desligar preserva o último valor configurado. Critério de cálculo no pedido será validado na 43.4. Dados MAT-02 separados para conferência, não semeados. Duplicidade exige confirmação, não elimina registros. Usuário somente consulta não recebe histórico administrativo.
- Engenharia: Node 22.16.0, 92/92 execuções focadas aprovadas, incluindo 15 novos testes backend e 4 novos API frontend. MongoDB/Playwright/React/Vite ausentes no ambiente: integrações reais, navegador, navegação completa e build/lint local pendentes. Teste HTTP com dublê corrigido; expectativa antiga da lista delegável em teste de catálogo alinhada à lista existente, sem remover direitos. Nenhuma dependência adicionada. Não contar execuções sobrepostas como casos únicos.
- Próximo: aplicar com preflight, rodar QA MongoDB e navegador em laboratório sintético, homologar e confirmar commit. 43.4: endereço/taxa snapshot no pedido, regras de pendência e recebimento antecipado, opção A de bloqueio das duas vias até endereço completo e confirmação; não implementado na 43.3. 43.5: QA integrado e fechamento. Lint global, chunk Vite e fiscal permanecem pendentes; demonstração 04/01/2027 com risco alto, sem produção.

## 42.5 — Correção complementar de fluidez (29/12/2026)

Matheus Rodrigues confirmou homologação manual original 14/14, atualização 0.2.0 → 0.3.0 e vinculação física; relatou perda de foco durante digitação, percebida como intervalo de 1000 ms. Autorizou correção complementar em ambiente isolado, sem produção. Não foi comprovado que o agente físico causa o sintoma; duas causas de interface verificadas no código: `orderState.busy` da consulta de 3 s desmontava o formulário de reimpressão; `busy` de Caixa/menu e revalidação do carrinho desabilitavam campos locais durante GETs. O contador visual de 1 s da Central continuava ativo mesmo oculto.

Separar bloqueio de escrita de leitura passiva. `cartController` marca `refreshing` somente para consulta de workspace confirmado sem pendência, com gate válido; contatos locais podem ser digitados durante essa leitura, preservados na publicação seguinte. Mutações continuam bloqueadas durante leitura, revisão incompatível, recusa, perda de conexão e resultado incerto. `PdvIntegrated` mantém campos locais de contato e personalização editáveis durante leitura normal, sem liberar gravação. `OrdersCenter` preserva formulário de impressão em consulta normal; `OrderPrinting` mantém bloqueio de submissão durante sincronização de pedidos e a validação de revisão/direitos, e oculta projeção em caso de recusa/falha real. Timer visual não roda quando a Central está oculta ou a aba não está visível. Não reduzir intervalos de sincronização nem mudar backend operacional, transporte, cota, assinatura, fila, valores financeiros, dependências ou desktop 0.3.0. Nenhuma nova impressão física necessária para esta correção de UI, salvo regressão observada.

QA engenharia: 80/80 testes direcionados frontend (inclui dois novos casos de leitura passiva e bloqueio por revisão/recusa/pendência); 55/55 integração de pedidos/gateway, com sobreposição de casos. Browser ampliado com GET retido e verificação de identidade do nó/foco/texto (nome, observação, personalização, pesquisa tablet, pagamento e reimpressão), preservando testes anteriores. Execução de navegador e fluidez real ainda pendentes; sem extrapolar testes de controlador para prova visual. 42.5 ainda sem commit: base HEAD de00e4a, 23 caminhos modificados da candidata original, 459 hashes antes da correção. Lint global anterior continua pendente antes de 0.22.0. Sem produção. Após QA local direcionado, confirmar commit conjunto e consolidar Fontes preservando DanceManager e históricos.



## 42.5 — Candidata de homologação física final (29/12/2026)

**Base e autorização:** Matheus Rodrigues autorizou integralmente 42.5, sem produção, com correção visual do cancelamento, reimpressão/recuperação física delimitada e instalador QA 0.3.0. Etapa 42.4 aplicada localmente 31/31, QA local 247/247 impressão, 55/55 pedidos/gateway, 2/2 MongoDB agente, 1/1 navegador pedidos, 4/4 navegador agente, 15/15 desktop; 324 execuções com possíveis sobreposições, sintaxe/lint direcionado/build aprovados, homologação manual 12/12 (segundo checklist corrige o anterior 0/12). Commit `de00e4a8ed70532ce7221a62aceee7880f214640`, main limpa, 31 caminhos, 422 inserções/97 remoções. Base reconstruída 459/459 exatos. FoodManager 0.21.0; 0.22.0 planejada; Print Agent instalado 0.2.0. Até aceite e commit da candidata 42.5, 41/71 etapas encerradas (57,7% nominal); 42.1–42.4 encerradas. Demonstração 04/01/2027, risco alto.

**Fronteira:** comando adicional `npm run lab:qa:printing:agent-final-physical`, somente Windows, ambiente fictício, loopback e banco de teste; o modo físico legado continua sem eventos manuais e sem rotação. Canal final permite conciliar o mesmo outbox manual/recovery somente no laboratório explicitamente autorizado, não em modo padrão. Direitos 70/71 e financeiro, escopo, revisão, CAS, auditoria, identidade por tarefa, hashes e snapshots da 42.2–42.4 preservados. Nenhum endpoint comercial novo, migração, dependência ou alteração financeira. QZ Tray descontinuado como transporte oficial, componentes históricos preservados.

**Segurança:** cota conservadora de seis liberações de bytes assinados (cada liberação consome uma tentativa mesmo se resposta ou envio falhar), controlada pelo orquestrador do servidor em memória por execução da unidade sintética, compartilhada entre sessões, além do limite nativo já existente. Não se trata de cota persistente comercial. Não retomar uma unidade anterior após reinício de laboratório; CLI cria unidade fictícia nova. Status e monitor HMAC incluem cota e contagem resolved no contrato final; assinatura, chave temporária nova, contexto da estação, ticket de uso único, prazo e bytes exatos mantidos. A versão anterior não entende o HMAC ampliado. `VINCULAR` revoga e drena o canal anterior, concilia e só cria outro se não há estado sending/reserved/uncertain/failed sem resolução nem cota esgotada. O agente anterior deve ser encerrado; nova sessão começa pausada, exige confirmação física novamente. Falha incerta interrompe; somente conferência autorizada e durável pode liberar nova sessão. `found` sem nova tarefa, `missing` nova tarefa única, `unknown` bloqueio. Histórico original não é reescrito, `resolved` é projeção separada. Não fazer injeção de falha no físico; comandos sintéticos continuam exclusivos da simulação. Não fabricar falha física nem repetir resultado duvidoso; prova real de recuperação somente se ocorrer falha genuína, senão distinguir prova automatizada com dublê de prova de papel pendente.

**Interface:** CSS em `paymentsQa.css`, seletor restrito ao botão Cancelar pedido do painel, largura total, flex-basis 100%, min-height 40px, texto centralizado; mesma ação e permissões, sem correção de regra funcional de cancelamento. Teste Playwright mede x/largura/altura em PC/tablet. Runtime não publica estado bloqueado antes da atualização da contagem após tentativa incerta. UI indica tentativas/liberações QA; aceite não confirma papel.

**Desktop:** versão 0.3.0 no package e lock raiz e estágio gerado; dependências e overrides idênticos; lista de 20 arquivos do estágio preservada, modo simulado padrão, confirmação nativa antes de vínculo, sem credenciais persistidas; NSIS Windows x64 por usuário, mesmo appId, sem publicação. Instalador não compilado neste ambiente Linux/Node 22.16.0; gerar em Windows Node 24/26 após auditoria, conferir hash/versão e status de assinatura, não desativar proteção. Assinatura digital e ASAR/hardening comercial pendentes.

**QA de engenharia:** impressão 251/251 final (247 anteriores + 4 testes de canal final com transporte dublê, incluindo rotação, limite, assinatura, lease e runtime); pedidos/gateway 55/55; desktop 15/15; sintaxe backend/desktop aprovada. Uma execução intermediária 249/250: estado blocked publicado antes do refresh de monitor, corrigido e reexecutado. MongoDB/Playwright indisponíveis (ERR_MODULE_NOT_FOUND), Vite/ESLint/Electron Builder não instalados; integração real ampliada (3 testes MongoDB agente), browser PC/tablet e build/instalador Windows não confirmados. Nenhum envio físico, acesso remoto ou produção em engenharia. QA local e manual pendentes nesta candidata.

**Continuidade:** aplicar com preflight 459/459 e backup; executar QA local indicado na entrega; gerar e instalar 0.3.0 localmente; homologar modo físico com até seis liberações e verificar papéis/ausência de duplicação, sem fabricar falhas. Após aceites e commit, consolidar 41/42 nas Fontes e avançar para 43 (Delivery). Lint global anterior (5 erros, 4 avisos) obrigatório antes de 0.22.0, correção separada autorizada depois; margens/economia de papel adiadas (revisão proposta 66), assinatura, identidade permanente, ASAR, fiscal, MAT/TEC, tablet físico HTTPS e segurança comercial preservados. Não confundir demonstração com produção.

## 42.4 — Recuperação autorizada de falhas (29/12/2026)

**Base/autorização:** 42.3 homologada manualmente 13/13 e commitada localmente por Matheus no HEAD `85612a4b088c155477deaaea809e832c3eb5ce10`, main limpa, 28 caminhos, 498 inserções e 107 remoções. Duas correções de histórico/sincronização preservadas; QA 239/239 impressão, 53/53 pedidos, 2/2 pedidos MongoDB, 2/2 agente MongoDB, 15/15 desktop, 1/1 navegador após correções, lint direcionado e build aprovados; não somar sobreposições. Lint global anterior (5 erros, 4 avisos) pendente obrigatório antes da release 0.22.0. Responsável autorizou 42.4 integral, somente simulação, sem produção. Base reconstruída 459/459 SHA-256 exatos; HEAD real verificado pelo aplicador local. FoodManager 0.21.0, Print Agent instalado 0.2.0, 0.22.0 planejada. 41/71 (57,7% nominal), 42.1–42.3 encerradas, candidata 42.4 não aplicada nem homologada.

**Contrato e persistência:** endpoint `POST /api/v1/orders/:orderId/printing/recovery` com UUID da operação, revisão comercial esperada, evento e revisão do evento, via única, UUID da tentativa manual alvo ou null se automática, estado terminal esperado, decisão `found|missing|unknown` e observação obrigatória até 250 caracteres. Direito 71 independente do 70; consulta de pedido, modalidade, unidade sintética, expediente atual, sessão/dispositivo/autoridade e direito financeiro para via cliente; negar por padrão. Conferir última tentativa real equivalente, origem e hashes, ausência de outbox em trânsito e lease, estado failed/uncertain exato e ausência de resolução definitiva; verificar novamente autoridade antes de persistir. A operação usa o CAS técnico de `orders_v1.manualPrintRevision`, UUID/replay exato por ator e hash, auditoria `order.printRecovered` e `manualPrintRequests` imutável. `unknown` grava conferência sem outbox, sem liberar fila ou solicitar via; `found` grava conferência com outbox de conciliação (sem tarefa de impressão); `missing` grava intenção de recuperação com nova identidade por operação/via. Nenhuma coleção nova; limites anteriores 100 operações por pedido (inclusive conferências) e 200 tarefas automáticas/400 totais consultadas. Casos não localizados, revisão divergente, resultado pendente, cancelado, aceito, em reserva ou envio não recuperáveis por esse endpoint; não varrer intenções antigas da 42.2. Preservar campos e revisão comercial, ledger, pagamento, valores, itens e estoque; não afirmar exatamente uma saída em papel.

**Conciliação:** apenas worker integrado opt-in simulação materializa o outbox. Validar registro idêntico à intenção gravada, origem automática imutável, identidade/hash da tentativa alvo e escopo. `missing` cria nova tarefa `event:manual` tipo recovery com motivo RECUPERAÇÃO e aviso de conferir via anterior; snapshot/evento histórico preservado, delta/cancelamento não vira pedido completo; redigir valores de produção e códigos de cliente. `found` não cria tarefa. Depois da inserção durável quando aplicável, aplicar CAS de metadado `resolution` no alvo, preservando estado de transporte failed/uncertain, hash e histórico anteriores e adicionando anotação de conferência; verificar replay idêntico se resposta de CAS perdida. Retirar outbox somente após confirmação durável. Bloquear nova recuperação concorrente/duplicada da mesma tentativa; nova tentativa com falha exige sua própria conferência. Reimpressão normal após via localizada ou última recuperação aceita exige direito 70; não permitir nova via enquanto a tentativa relevante ainda pendente/incerta. O resultado físico nunca é inferido do estado de transporte.

**Agente:** no canal simulado integrado a projeção redigida mostra `resolved` (Conferida pelo operador) separadamente, sem converter a tentativa original em accepted. Contagem resolved adicional somente quando houver conferida, contrato físico/HMAC com sete estados intacto; modo físico inspeciona estados originais, não considera resolução simulada liberação e não consome eventos manuais. Sessão que parou por resultado incerto permanece parada, sem auto-restart; encerrar e usar VINCULAR para revogar/criar sessão explicitamente, após conferir a fila. Comandos exclusivamente CLI do laboratório simulado `SIMULAR INCERTEZA` e `SIMULAR FALHA` revogam o canal anterior, drenam, conferem fila sem lease/incerto pendente, reservam/iniciam/liquidam uma via pendente no banco sintético sem renderizar ou transmitir bytes; até seis injeções por execução. Em falha de injeção não repetir cegamente. Sem rota web para injeção, sem spooler físico. Resumo simulado reconhece eventos manuais, sem mudar resumo físico. Desktop instalado 0.2.0 contém contrato anterior; usar runtime atualizado do repositório, novo instalador reservado à 42.5.

**Interface:** dentro do diálogo compacto existente, opção Recuperar por via falha/incerta, escolha explícita localizada/ausente/não confirmada e observação. Preservar histórico aberto e redigir registros desatualizados durante falha de consulta. Mostrar resultado do transporte e conferência em separado, sem aceitar automaticamente; após perda de resposta, consultar UUID já gravado no histórico, sem reenvio. Layout e ações de cancelamento/pagamento preservados; botão Cancelar pedido desalinhado, ajuste estritamente visual proposto para 42.5, eventual defeito funcional separado. Economia de papel/margens adiadas, proposta etapa 66.

**QA de engenharia:** Linux Node 22.16.0, não substitui Windows Node suportado ^24/^26. Regressão impressão final 247/247 (239 anteriores + 8 novos), pedidos/gateway 55/55 (53 + 2 novos), segurança/auditoria 86/86, desktop 15/15, check aprovado e análise/transpilação sintática JSX aprovada. Há sobreposição entre suítes; não somar como casos únicos. HTTP real loopback com dublê da persistência prova bloqueio e rotação de agente, nova contagem simulada, gate físico, injeção sem transporte. Dublê MongoDB prova CAS, estados e perda de resposta; não equivale a servidor MongoDB. Provas real MongoDB + PC/tablet e navegador ampliadas, mas indisponíveis no ambiente (mongodb/playwright ausentes); lint e build indisponíveis (eslint/vite ausentes). Novo teste Chromium do monitor preparado, execução local requerida. Nenhum papel enviado; não houve acesso remoto, produção ou dados reais. Manter logs anteriores de falha/correção. Aplicador local com preflight HEAD, main, árvore limpa, 459 hashes, ZIP e backup, verificação e reversão; sem commit automático.

**Continuidade:** após aplicação, QA e aceite local, commit 42.4; 42.5 exige escopo e autorização específicos, homologação física controlada e instalador, ajuste visual Cancelar pedido proposto. Lint global antes de 0.22.0; assinatura digital, ASAR, identidade comercial, fiscal proprietário/contador, tablet físico HTTPS, MAT/TEC e segurança antes de operação comercial. 43–47 Delivery; 48–50 fechamento, contrato mínimo 51 antes/junto de 50; 51–57 financeiro/compras; 58–63 gestão/admin; 64–68 segurança/homologação; 69–71 implantação. Demonstração 04/01/2027 risco alto; nenhuma produção/aceite cliente autorizados. Fontes centrais a consolidar preservando DanceManager e históricos; não sobrescrever automaticamente.

## 42.3 — Integração de impressão manual (29/12/2026)

**Base e autorização:** HEAD local informado `a529a214dc5dcce29a1fe4c3374653acde68a233`, main, árvore limpa; 42.2 commitada (16 caminhos, 278 inserções/42 remoções), 319/319 execuções locais aprovadas (231 impressão, 86 segurança, 2 HTTP/MongoDB), check aprovado. 42.1 compacta aprovada. Matheus autorizou expressamente integração 42.3 sem produção e somente simulação. Réplica reconstruída da 42.2: 458/458 SHA-256 exatos contra manifesto; HEAD real verificado apenas no aplicador local. FoodManager 0.21.0, próxima release 0.22.0, Print Agent instalado 0.2.0. 41/71 etapas encerradas (57,7% nominal), 42.1–42.2 encerradas; 42.3 candidata, não aplicada ou homologada.

**Interface:** botão Reimpressão imediatamente antes de Voltar aos pedidos, somente em pedidos persistentes de escopo sintético com direito efetivo de consulta e reimpressão/recuperação. Diálogo próprio compacto, mantém cards/lista/compacto, eventos e revisões explícitos, uma ou duas vias, justificativa, consulta de estados reais e histórico expansível. Via cliente depende do direito financeiro; vetos, modalidade, sessão/dispositivo e caixa corrente continuam validados pelo backend. A solicitação usa UUID e revisão do pedido, sem POST automático/reenvio cego após falha; consulta identifica recibo já gravado; tentativa não localizada bloqueia novo envio na mesma janela. Após perda de resposta, encerrar/reabrir somente depois de conferir estado e histórico. A seleção não muda silenciosamente para novo evento durante atualização. Impressão aceita pelo transporte não prova papel. Ação de recuperação após falha/incerto bloqueada, reservada à 42.4. Sem modificação das ações de pagamento/cancelamento existentes; defeito de cancelamento previamente relatado continua pendente e deve ser investigado separadamente (priorizar se financeiro). Configurações/margens/economia de papel adiadas conforme aceite.

**Persistência:** `orders_v1.manualPrintRequests` permanece histórico imutável; novas operações escrevem também `manualPrintOutbox` atomicamente no CAS técnico já existente, sem alterar revisão comercial, ledger, valores, itens ou status. Índice parcial `manual_print_outbox_pending` apenas no banco sintético. Não varrer intenções 42.2 antigas sem outbox; elas permanecem bloqueadas até tratamento explícito. Conciliação opt-in simulação: conferir intenção idêntica à gravada no histórico e referência automática exata, hash do payload original e escopo; criar tarefa `event:manual` por UUID de solicitação/via em `print_jobs_v1`; `payload.event` continua o evento histórico original/change/cancel, `payload.manual` identifica motivo, tipo e operação; não alterar snapshot original. Remover outbox somente depois de todas as vias duráveis; duplicidade de chave somente reconhecida com hash/identidade/metadados coincidentes. Perda de insert/ack, concorrência e reinício não produzem novas identidades. Histórico manual projeta estado real da tarefa; 100 solicitações por pedido, até 200 automáticas + 200 manuais na consulta; excesso bloqueia, paginação/retenção posterior. Repetição com nova operação só após última via equivalente aceita; bloquear pendente, reserva, envio, falha, cancelamento ou incerto. Idempotência original do UUID mantém recibo estável. Nenhuma nova coleção ou dependência.

**Transporte e templates:** opção `manualSimulation` falsa por padrão; habilitada exclusivamente no laboratório integrado simulado, worker e controller; fila padrão/física exclui `manual` na reserva, início e liquidação, controlador também impede manual se não explicitamente simulado e proíbe habilitação manual+física. Proteções de identidade, lease, tickets, bytes, prova física e limite de seis preservadas. Monitor redigido aceita evento manual, sem payload/hash/token; rótulo Via manual. O desktop instalado 0.2.0 não foi recompilado e seu monitor antigo pode recusar o novo evento; usar `npm run lab:qa:printing:agent-ui` (código atualizado) em segundo terminal, sem `--physical`, junto a `npm run lab:qa:printing:agent-integrated` em primeiro. Recompilar desktop no fechamento 42.5, não agora. Primeira via manual de cliente em alteração/cancelamento mantém o evento e delta/aviso; reimpressão de original usa template reprint, de alteração/cancelamento conserva o tipo e instruções do evento, com marcador explícito REIMPRESSÃO e aviso de conferência no motivo. Não imprimir comanda integral de alteração/cancelamento; não expor valores na produção/códigos na via cliente. Não alterar os templates ESC/POS existentes; nova projeção somente para evento manual. Não produzir papel nesta rodada, inclusive QA com dublê de transporte físico.

**QA de engenharia:** Linux Node 22.16.0, fora da faixa oficial ^24/^26. `npm run test:printing:agent` 239/239 finais (231 anteriores + 8 novos; falhas iniciais em 26 cenários do dublê antigo devido a filtro `$ne` não implementado; dublê corrigido sem retirar guardas; reruns aprovados). `npm run test:orders:integrated` 53/53, contém regressão de pedidos também presente na outra suíte; não somar como casos únicos. `npm test` desktop 15/15 com área de empacotamento e HTTP/dublê; sem NSIS/Windows real. Prova HTTP autenticada manual com dublê aprovada, filtro de modo padrão, monitor, persistência simulada e renderização. `npm run check` aprovado; TypeScript transpileModule verificou sintaxe JSX de dois componentes, não é build React. `npm run test:printing:agent:mongodb` e `npm run test:orders:mongodb` bloqueados na carga por ausência de mongodb; `npm run test:orders:integrated:ui` bloqueado na carga por ausência de playwright; lint/build frontend bloqueados por falta de eslint/vite. Cenários reais preparados no teste integrado (simulação de 10 vias, físico com dublê sem tarefas manuais, navegador solicita e acompanha via), não executados aqui. Executar localmente antes do commit; nenhuma prova em papel, produção, remoto ou cliente.

**Continuidade:** 42.4 recuperação e conferência humana explícita sem reenvio incerto automático; 42.5 homologação e novo instalador; 43–47 Delivery, 48–50 fechamento (contrato financeiro mínimo 51 antes/junto de 50), 51–57 financeiro/compras, 58–63 gestão/admin, 64–68 integração/segurança/homologação, 69–71 implantação. Demonstração 04/01/2027 risco alto. Pendências fiscal, identidade comercial, assinatura digital, ASAR, tablet físico HTTPS, MAT/TEC, QA automatizado local final 41.5.8 ainda sem logs e fontes centrais a consolidar preservando DanceManager. Sem autorização de produção.

## 42.2 — Backend de impressão manual (29/12/2026)

**Base:** Matheus confirmou `c86c1db0aafdf5cfef060af26c9cc71da4e97dee`, main, status limpo, 17 arquivos (300 inserções/55 remoções), homologação física 41.5.8 14/14 por relato. Logs automatizados locais finais não recebidos; 41 encerrada no escopo funcional de laboratório e commit. Print Agent 0.2.0, FoodManager 0.21.0, release 0.22.0 futura. 41/71 etapas (57,7% nominal). 42.1 prévia compacta aprovada (botão Reimpressão antes de Voltar aos pedidos; detalhes em janela separada). 42.2 autorizada expressamente, sem produção ou remoto.

**Contrato candidato:** GET e POST `/api/v1/orders/:orderId/printing`, sessão/dispositivo e guarda HTTP existentes, escopo alpha/unidade sintética/banco foodmanager_test_alpha; somente expediente atual aberto, inclusive pedidos cancelados/concluídos do expediente. Histórico de expedientes anteriores exige direito 49 e integração própria, não liberado. GET retorna estados automáticos, intenções automáticas ainda no outbox e solicitações manuais sem payload, tokens, hash ou chaves de fila; `canRecover:false`. POST exato: `operationId` UUID, `expectedRevision` do pedido, `event` original/change/cancel, `eventRevision` persistida, `vias` kitchen/customer únicas (1–2), `reason` texto não vazio até 250 caracteres. Direito 70 `order.reprint`, direito 71 `order.printRecover` independente (recuperação ainda bloqueada nesta etapa), padrões owner/manager/supervisor/reception; direitos explicitamente delegáveis por função, sem concessão automática, vetos preservados. Exigir consulta atual e modalidade; via cliente requer `order.financial` adicional, inclusive projeção de histórico. Razão livre não exposta na trilha técnica sanitizada; visibilidade de razão na janela restrita ao perfil financeiro. Revalidar sessão, direitos, escopo e caixa antes de persistir e responder.

**Persistência e integridade:** intenção manual `manualPrintRequests` embutida no documento `orders_v1`, revisão técnica independente `manualPrintRevision`, lote único atômico com auditoria `order.printRequested`, CAS do pedido e da revisão técnica, majority/journal. Auditoria de intenção crítica antes da alteração; sucesso pendente no mesmo write e publicação via mecanismo atual. UUID/idempotência por pedido e ator, hash canônico dos campos; mesmo UUID e conteúdo retorna recibo, divergência 409, concorrência e perda de resposta não geram nova solicitação. Sem alterar revisão comercial, itens, valores, ledger, pagamentos, estoque ou estados do pedido. Máximo 100 solicitações por pedido, leitura de até 200 tarefas automáticas (excedente bloqueia; paginação/retenção futura), limite existente de 4 MiB na candidata de gravação. Novo índice não único `print_order_history` em `print_jobs_v1`, criado apenas no banco sintético; sem nova coleção, dependência ou migração manual. Origem imutável por identidade e SHA-256 do snapshot guardado na fila; nunca usar cardápio atual ou conteúdo de impressão vindo do cliente. Reimpressão de via já aceita, ou primeira via manual de cliente em alteração/cancelamento usando snapshot completo da produção. Outbox do evento não reconciliado, ausência de original, duplicidade, falha, cancelamento de tarefa, resultado incerto ou estado não aceito bloqueiam a reimpressão da mesma via; primeira via manual de cliente é independente da via produção, sem assumir que esta saiu em papel. Solicitação registra evento/revisão escolhidos, não confundir histórico com estado atual. A integração 42.3 deve sinalizar revisão anterior/identificar reimpressão, validar novamente a referência e materializar as intenções de forma idempotente, com ciclo de vida e proteção contra duplicidade entre solicitações/tarefas; não despachar históricos em massa.

**Fronteira 42.2:** estado `pendingIntegration` ainda NÃO entra em `print_jobs_v1` nem em `printOutbox`; agente existente não consome a intenção. Mantém política automática original/alteração/cancelamento, renderizador e transporte sem alteração, não imprime papel. Sem integração UI/gateway, sem modificação desktop ou novo build NSIS. Recuperação após falha/incerto permanece 42.4, com conferência humana e nenhum reenvio cego. Acesso HTTP real e persistência MongoDB ainda a validar localmente. O cancelamento relatado como bug deve ser investigado separadamente; se houver impacto financeiro, priorizar correção antes de avançar. Economia de papel e configuração de margens/layout aprovadas como ideia futura, revisão proposta na 66; manter padrões físicos atuais.

**QA engenharia:** Linux Node 22.16.0 (fora da faixa ^24/^26 do produto): `npm run test:printing:agent` 231/231, 223 regressões + 8 novos casos; `node --test tests/authorization.test.js tests/catalogs.test.js tests/audit.test.js tests/accountCreation.test.js tests/managedAccount.test.js` 86/86. Contrato Mongo simulado, não banco real. Sintaxe `npm run check` aprovada. `npm run test:orders:mongodb` bloqueado na carga por ausência de mongodb; dois casos HTTP/MongoDB existentes, primeiro ampliado para direitos, persistência após restart, idempotência, estado incerto e integridade financeira. Executar em Windows Node 24/26, banco sintético, sem papel. Não declarar QA local, homologação ou commit da 42.2 antes de evidência. Próximo: aplicar após gate 457 caminhos, validar e commit; 42.3 UI compacta e integração idempotente, 42.4 recuperação, 42.5 homologação. 43–47 Delivery, 48–50 fechamento (contrato mínimo 51 antes/junto de 50), 51–57 financeiro/compras, 58–63 gestão/admin, 64–68 integração/segurança/homologação, 69–71 implantação. Demonstração 04/01/2027 risco alto. Sem produção, fiscal/identidade comercial/TLS/assinatura/ASAR pendentes.

## 41.5.8 — Consolidação física do aplicativo Windows QA (29/12/2026)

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

## 41.5.7.1 — Integração física controlada da interface (28/12/2026)

Base local confirmada por Matheus: `debb96d1ed7fa8a1a3a05ddb1f334312860cad5a`, main, árvore limpa; 41.5.6 commit local (21 arquivos, 434 inserções/35 remoções), QA local 213/213, MongoDB 1/1, Chromium 1/1 e manual 10/10. Base reconstruída por arquivos anteriores: 444/444 hashes brutos coincidentes; HEAD real somente verificado pelo aplicador local. Versão 0.21.0; 0.22.0 prevista. Autorização expressa para 41.5.7, primeiro integração física da interface; instalador fica para entrega posterior (41.5.7.2 proposta). QZ descontinuado oficialmente; históricos e código legado preservados. Sem acesso remoto, produção, alterações financeiras, templates ou DanceManager.

**Contrato:** modo `synthetic-dispatch-integrated-physical` isolado, opt-in em dois processos loopback, unidade sintética nova, chave aleatória de 32 bytes fora do canal, entrada oculta no terminal do agente, confirmação `IMPRIMIR QA`; código temporário de vínculo separado, UI começa pausada, retomar explícito. HMAC-SHA256 autentica status, monitor projetado, tarefa pronta (evento/via/ticket/bytes/hash/deadline) e liquidação; escopo/estação ligados à prova. Nenhum segredo de prova ou bytes no HTTP local da UI; sem alteração da ponte existente. Transporte real somente Windows, Elgin i9 FULL 2(USB) USB001, perfil e PowerShell nativo existentes, probe sem bytes, sem fallback QZ. Máximo seis tentativas no agente e seis liberações no controlador, gate persistente, sem rotação física de vínculo, sem reenvio automático de resultado incerto; pausa antes da reserva, espera por ciclo iniciado, sem cancelamento do spooler. Fila vazia sem sondagem automática nativa; diagnóstico manual somente consulta. Original duas vias, alteração/cancelamento produção, pagamento nenhuma; renderizador inalterado. Aceite spooler não prova papel; driver pode não detectar falta de papel; não forçar envio sem papel nem repetir após dúvida. Simulação permanece padrão e separada. Histórico e indicadores distinguem aceite do spooler de simulação, orçamento e bloqueio visíveis. Encerrar agente e servidor após conferência; não reiniciar para contornar limite.

**QA de engenharia:** Linux Node 22.16.0, 223/223 (213 regressões + 10 novos), npm run check código 0. HTTP local real, fila em memória, transporte nativo dublê (sem spooler físico), gate Windows/confirmação/chave, pausa, indisponibilidade/recuperação, assinatura de evento/bytes/monitor, replay, incerteza, limite seis e servidor independente. Testes integrados MongoDB e Chromium estendidos para modo físico com transporte injetado (esperado 2/2 em cada); execução bloqueada por ERR_MODULE_NOT_FOUND mongodb/playwright, nenhum cenário real executado aqui. QA Windows e impressão em papel pendentes. Node abaixo da faixa declarada. Não declarar prontidão comercial: identidade persistente, TLS, distribuição, assinatura do instalador, recuperação/reimpressão 42, homologação final e gates de produção pendentes.

**Execução local:** `npm run test:printing:agent`, `npm run check`, `npm run test:printing:agent:mongodb`, `npm run test:printing:agent:ui`. Terminal 1 `npm run lab:qa:printing:agent-integrated-physical`; terminal 2 `npm run lab:qa:printing:agent-ui-physical` (chave de prova em entrada oculta, depois IMPRIMIR QA); abrir URL completa local do segundo sem compartilhar; Configurações vincular com endereço/código do primeiro, diagnóstico, retomar. Somente laboratório e papel suficiente, fila vazia, sem outros trabalhos ou agentes ativos. Confirmar um pedido PC, outro tablet, alterar um e cancelar um, pagar outro: seis vias totais (4 produção, 2 cliente). Conferir papel, estados e IDs nativos; ao atingir seis o agente bloqueia novas reservas; se falha/incerteza, parar e conferir fila/papel, nunca repetir cegamente. Falta de papel apenas diagnóstico antes de enviar; não retirar papel durante trabalho. Sem novo vínculo físico na mesma execução. Encerrar agente primeiro, depois servidor; guardar contagens sem credenciais. 41.5.7.2 instalador, janela/bandeja e configuração persistente ainda não implementados.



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



## 41.5.4 — Despacho físico independente controlado (28/12/2026)

Base `476d957794a962ea30c9683cc1d8012ce03c1fe8`, main, 432 arquivos: réplica de engenharia reconstruída com o ZIP da base 41.5.3 e seu incremento, CRC e SHA-256 de ambos aprovados, 432/432 hashes brutos coincidentes com o manifesto consolidado. Não equivale à inspeção do objeto Git Windows; o aplicador verifica HEAD, índice, árvore limpa e hashes antes de gravar. A 41.5.3 foi aplicada, QA Windows 185/185 (6,2259148 s), sintaxe sem erro, duas vias simuladas aceitas, commit local confirmado, sem comprovação de push. Software 0.21.0; próxima 0.22.0 planejada. A 41.5.4 é candidata; não há aplicação, impressão física, commit, aceite do cliente ou implantação confirmados desta entrega.

Modo padrão continua leitura e modo `--simulate-dispatch` preservado. Novo `--physical-dispatch` é exclusivo de terminal Windows interativo, loopback literal e unidade sintética alpha, com exatamente duas tarefas originais fictícias (produção/cliente) inseridas diretamente na fila. Não é teste de criação automática por pedido PDV. Servidor não chama spooler; agente independente sem acesso direto ao MongoDB. Vínculo temporário de uso único, sessão até 15 minutos. Chave HMAC-SHA256 aleatória de 32 bytes por sessão, distinta do código de vínculo e informada ao agente fora do HTTP em entrada oculta. Respostas de estado, preparação e liquidação autenticadas, vinculadas à unidade/estação e campos relevantes (modo, contagens, ID, via, ticket, validade, hash e bytes); comparação constante do MAC; chave não transmitida pela API nem registrada em arquivos. Validação de SHA-256, formato RAW, prazo, escopo e projeção durável preservada. Prova de modo físico exigida pelo cliente, nenhum fallback para simulação. Lista permitida de dois IDs sintéticos, ordem produção/cliente, evento original revisão 0, uma reserva/ticket por vez, limite de dois envios no agente e no adaptador delimitado; limite anterior de seis do laboratório integrado preservado. Tarefa fora da lista pode ficar reservada até expiração, sem liberar bytes; não repetir resultado incerto. Confirmação literal IMPRIMIR QA antes do envio e CONTINUAR QA após observar a primeira via e fila vazia. Duas tentativas máximas, não duas reimpressões. Spooler existente sem modificação: fila exata ELGIN i9 FULL 2(USB), porta USB001, local, não compartilhada, Normal, zero trabalhos antes de enviar; helper RAW fixo, trava local, sem shell, prazo e resposta limitados. ID de job nativo reportado no terminal, não persistido como comprovante físico. Accepted significa aceitação reportada pelo transporte, não papel impresso. Falha ou ambiguidade interrompe; não repetir nem reiniciar o laboratório para recuperar papel sem inspecionar a fila. Encerrar servidor com Ctrl+C, resumo MongoDB antes da limpeza sintética. Não compartilhar código, chave, prova ou outros segredos em logs enviados.

Limites de segurança: HMAC protege o conteúdo no escopo de sessão e impede substituição por hash não autenticado; não protege contra processo local comprometido com acesso aos segredos ou execução arbitrária do helper; HTTP loopback não é TLS nem autenticação comercial de rede. Revogação impede novas liberações, não recolhe bytes já liberados e pode ocorrer durante a janela de envio. Antirreplay do protocolo testado, não garantia de papel exatamente uma vez ou deduplicação persistente do spooler após falha de processo. Não habilitar em produção ou rede. Segurança comercial, identidade persistente, TLS, instalação/UI, PDV ponta a ponta e recuperação manual ainda pendentes; não renumerar ou aprovar automaticamente 41.5.5–41.5.8. QZ não reativado. Nenhuma nova dependência, coleção, migração ou alteração financeira/front-end/template.

QA engenharia Linux Node 22.16.0: 197/197, 12 novos + 185 regressões, zero falhas na execução final (4,37268929 s); `npm run check` código 0. Uma execução inicial de 196/197 identificou preparação de teste sem leitura de status antes de next; corrigido apenas o teste e repetida a suíte. HTTP loopback real, dublês de armazenamento e processo filho Windows, inclusive dois recibos nativos simulados, autenticação, alteração de bytes com hash recalculado, replay entre sessões, via/ID indevido, modo incorreto, indisponibilidade e perda de confirmação, limite de duas tentativas. Node abaixo da faixa declarada ^24/^26; MongoDB real, PowerShell/Windows e hardware não executados em engenharia. Não somar suítes repetidas. QA local dirigido: `npm run test:printing:agent` e `npm run check`. Depois, apenas uma prova física controlada com dois terminais, servidor `npm run lab:qa:printing:agent-server -- --physical-dispatch`, agente `npm run lab:qa:printing:agent-client -- <origem-local> --physical-dispatch`, chave e código em prompts separados, confirmação manual. Conferir impressora vazia antes do início; observar cada papel, corte, acentos, ausência de duplicidade e contagens finais (accepted=2, demais=0), IDs distintos, sem enviar valores secretos. Não repetir se houver falha/estado incerto. Etapas posteriores preservadas; nova prova física apenas por mudança relevante/gate de homologação, sem repetir automaticamente.



## 41.5.3 — Despacho independente simulado (28/12/2026)

Base autorizada `0dd1d202f740deb5e35f6d5c03028ab7fed83252`, main, 430 arquivos. Versão do produto 0.21.0; 0.22.0 planejada. Entrega candidata, sem commit, aplicação local ou homologação física desta revisão. A 41 não está encerrada. Preservar o transporte Windows anterior e QZ inativo.

O servidor de laboratório continua somente leitura por padrão; `--simulate-dispatch` explicitamente habilita duas tarefas sintéticas (produção/cliente de um evento fictício, inseridas diretamente na fila, não por pedido PDV). Operações POST next e settle exclusivas do loopback autenticado. Backend conserva o token de reserva e usa o serviço/estado persistente existente, conciliação/recuperação autorizadas por worker separado, valida a projeção durável, escopo e hash; renderiza ESC/POS existente; entrega bytes delimitados, hash, prazo e ticket único em memória. Não aceita conteúdo, impressora, token de lease ou escopo fornecidos pelo agente. Aceite simulado reportado pelo cliente, não comprovação de papel. Nenhum adaptador físico habilitado; cliente CLI injeta simulação e mantém o modo leitura/diagnóstico original. A interface interna de transporte aceita probe/send por injeção, sem ativação física no CLI. Não expor HTTP loopback em rede, não confiar em processo local hostil nem interpretar hash sem chave como autenticação de servidor. Revogação impede novas operações, não recolhe bytes já entregues; proteção física contra replay e confiança do transporte para agente comercial ainda não comprovadas. Não habilitar envio físico com este canal.

Uma tarefa em aberto por sessão; ticket consumido antes de liquidação; identificador não repetido pelo cliente, que para em falha/ambiguidade; perda de resposta de início ou de liquidação não dispara novo envio. Lease expirado em sending vira uncertain pela recuperação existente; accepted registra resultado simulado. Recusa de bytes inválidos, prazo e sessão expirados. Sem coleções, índices, dependências, migrações, alterações financeiras, frontend, produção ou acesso direto ao MongoDB pelo agente. Identidade efêmera, sem TLS, sem credencial persistente, sem UI/instalador/tray, sem confirmação física. Limite do laboratório CLI: até seis ciclos, duas aceitações esperadas e verificação final das contagens; não é worker comercial contínuo.

QA de engenharia Linux Node 22.16.0: 185/185, 15 novos testes HTTP loopback/serviço de fila com dublê de armazenamento e transporte, 170 regressões; `npm run check` aprovado. Node abaixo de ^24/^26 declarado; MongoDB real, Windows, PowerShell nativo e hardware não executados nesta revisão de engenharia. Próximo gate local: `npm run test:printing:agent`, `npm run check`, servidor `npm run lab:qa:printing:agent-server -- --simulate-dispatch` e cliente `npm run lab:qa:printing:agent-client -- <origem-local> --simulate-dispatch` (código oculto, não compartilhar). Esperar duas vias aceitas em simulação, idle e contagens finais sem tarefas pendentes/incertas. Encerrar servidor com Ctrl+C e conferir resumo antes de limpeza da unidade sintética. Segurança de rede, agente comercial, UI, instalação e prova física independente pendentes; complementar cancelamento/acréscimos conforme planejamento 41.5.5; etapa 42 preservada.

Histórico deslocado do cabeçalho de `backend/README.md` (preservado):

- @history 2026-12-28 | 1.19.45 | Matheus Rodrigues | FIX | Protected lab PKI / PKI de laboratório protegida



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

## 41.4 — Refinamento visual da produção (28/12/2026)

Base local confirmada pelo log anterior: `5862559ffafff6b81a62253c12a323b72ae9886d`, main. Laboratório 41.4 aplicado (8 caminhos, 2 novos), ainda sem commit próprio confirmado; candidata de engenharia de 425 caminhos verificada por manifesto. QA local 142/142 (4,2739265 s), check aprovado. Primeira prova física: trabalho 53 aceito pelo Windows, segunda via pendente; falha de conexão USB, fila e página de teste Windows em erro. Trabalhos 53/54/55 tratados no diagnóstico; operador identificou cabo mal conectado e retomou. Fotos da segunda execução e relato evidenciam original produção/cliente, adicionar quantidade, retirar, adicionar outro item e cancelamento; via cliente R$ 46,00 (16 + 17 + 13), aprovada. Alteração específica de acréscimos, log final, contagem do spooler e tablet físico ainda sem confirmação individual; não presumir 6/6 dos cenários originalmente definidos. Sem produção autorizada.

Autorização expressa para refinar exclusivamente a produção: `escpos.js` 0.1.5, `queueReceipt.js` 0.1.2. Código após nome em parênteses, mínimo de três dígitos para códigos numéricos (007, 049, 050), sem truncar códigos maiores ou alterar cadastro. Altura dupla (GS ! 1) em todo texto operacional após primeira divisória, inclusive acréscimos, observações, resumos, instruções de conferência, alterações e cancelamentos; divisórias normais, cabeçalho raster e 46 colunas preservados. Código separado das observações na projeção de alteração; observações genuínas mantidas. Via cliente preservada byte a byte nas 12 amostras de regressão (3 modalidades × 4 eventos). Sem mudanças nos contratos de persistência, regras financeiras, transporte, ativação, fila, dependências ou configuração. QZ preservado inativo; sem habilitação comercial.

QA de engenharia Node.js 22.16.0: 158/158 direcionados (142 cenários anteriores, 16 novos, incluindo 12 hashes de referência da 0.1.4); check aprovado. Prova física da tipografia nova pendente. Testes alterados: `backend/tests/printing.test.js` 0.1.5, `backend/tests/printQueue.test.js` 0.1.4. Aplicador admite exclusivamente a base já aplicada da 41.4 sem commit adicional, com HEAD fixo, índice limpo, oito alterações previstas e verificação de todos os 425 caminhos; backup e reversão apenas do refinamento. Encerrar laboratório antes da aplicação e iniciar nova sessão sintética somente com fila vazia. Revalidar cenário de acréscimos na prova física. Melhorias de diagnóstico offline/USB e pausa do Print Agent permanecem para 41.5; texto estático de indisponibilidade na interface do laboratório permanece pendente, fora deste ajuste exclusivo do template. FoodManager 0.21.0, 0.22.0 planejada; etapa 41 ainda aberta.

## 41.4 — Candidata de homologação física controlada (28/12/2026)

Base local confirmada por log `5862559ffafff6b81a62253c12a323b72ae9886d` (main, status vazio), 423 arquivos reconstruídos e hashes conferidos com manifestos anteriores. QA Windows 41.3: 135/135 direcionados (3,3017808 s), HTTP/MongoDB 2/2 (29,5685516 s), check aprovado; commit 12 arquivos, 212 inserções e 30 exclusões de linhas. Sem push comprovado. FoodManager 0.21.0, 0.22.0 planejada. Preservar QZ inativo, templates, fila, contratos financeiros e gate de produção.

`npm run lab:qa:printing:physical` ativa exclusivamente laboratório novo e sintético no Windows, com confirmação interativa `IMPRIMIR QA`, diagnóstico do destino fixo previamente homologado ELGIN i9 FULL 2(USB)/USB001, fila vazia, transporte nativo e orçamento de seis tentativas (não garantia de seis papéis). Sem fallback QZ. Contagem antes de invocar, identidade não repetida na sessão, parada após limite ou resultado incerto; não repetir operações incertas. Worker termina antes da limpeza da unidade; resumo de estados do MongoDB e IDs de aceitação do spooler exibidos no terminal sem payload ou credenciais pelo novo componente. `accepted` não comprova papel. Modos sem impressão e simulado preservados; tablet simulado por padrão, tablet físico somente HTTPS confiável conforme parâmetros existentes. Não é agente independente nem configuração comercial. `foodmanager_test_alpha`, `orders_v1`, `print_jobs_v1`; sem collections, índices, migrações ou dependências novas. Escopo do laboratório sujeito às restrições pré-existentes (Delivery bloqueado).

QA engenharia Node 22.16.0, abaixo da faixa declarada: 142/142 direcionados (135 regressões + 7 novos controles), check aprovado. Novos testes simulados verificam modo, confirmação/plataforma, limite, duplicidade, falha/incerteza, concorrência/parada e resumo. Sem Windows, MongoDB real ou papel nesta execução; reutilizar QA MongoDB 41.3 (persistência inalterada), homologação física local obrigatória. Candidata pendente de aplicação, execução física e commit. 41.5 agente independente antecipado para demonstração 04/01/2027, sem garantia de prazo, sem autorização de produção.

## 41.3 — Integração PDV com transporte simulado (28/12/2026)

Base informada `aeca79218067ecf3c804148c5541969df0457f82` (main, status vazio, 422 arquivos reconstruídos e verificados). QA Windows da etapa 41.2: 126/126 em 3,1519633 s, sintaxe aprovada, `FM41_READY` (probe, sem envio); commit 11 arquivos, 324 inserções e 11 exclusões de linhas. Sem push comprovado. FoodManager 0.21.0, 0.22.0 planejada. Decisão B preservada, QZ alternativo inativo.

`integratedWorker.js` 0.1.0 combina conciliação e despacho serial por ciclo, escopo sintético, sem transporte padrão; parada impede novas fases e aguarda ciclo em andamento no laboratório, falha/incerteza encerra instância. `queueReceipt.js` 0.1.1 projeta original (duas vias) e alteração/cancelamento (somente produção) a partir de snapshots duráveis. Delta operacional por variante, sem usar preços nem IDs de lotes; personalização alterada retira variante anterior e adiciona nova; observação geral é ajuste explícito. Edição sem delta operacional gera aviso sem produzir novamente. Alterações acima de 100 instruções ou 500 caracteres por descrição, caracteres incompatíveis e dados inválidos são recusados, sem truncamento silencioso; revisão manual posterior. `nativeDispatcher.js` 0.1.1 também compara a projeção exata com a tarefa persistida. Sem mudança no renderizador, contratos de pedidos/pagamentos ou driver. Delivery, reimpressão e vias manuais seguem adiados. Aceitação simulada não comprova papel.

Lab `npm run lab:qa:printing:simulated` é opt-in exclusivo, unidade sintética nova, sem spooler nem QZ. Não inicia automaticamente no app normal. `lab27.js` disponibiliza harness Node interno, revoga ao fechar e preserva limpeza limitada à unidade sintética. `orders.test.js` integra HTTP/MongoDB com as quatro vias simuladas, verifica ordem, ausência de duplicidade e preservação financeira. `ordersIntegratedLab.js` inicia o worker após preparar UI e encerra antes de limpar dados; tablet simulado por padrão, HTTPS físico pelos parâmetros já aprovados. Sem dados comerciais, novas collections, índices, dependências ou migrações. Banco `foodmanager_test_alpha`, `orders_v1` e `print_jobs_v1`. Prova física controlada 41.4, recuperação operacional 42 e identificação de spooler durável pendentes. Antecipação 41.5 (Print Agent independente para homologação presencial 04/01/2027) aprovada; instalador, vínculo seguro e inicialização não implementados. Nenhuma garantia de prazo ou produção. Fontes 2026-12-28.3 manter até consolidação.

QA de engenharia Node 22.16.0 (versão disponível, abaixo da faixa declarada do projeto): 135/135 direcionados, 9 novos + 126 regressões; transporte simulado. Sintaxe aprovada. HTTP/MongoDB real pendente de execução local por dependência `mongodb` ausente na engenharia. Aplicação/commit da 41.3 pendentes. Não ativar transporte real antes da prova controlada.


## 41.1/41.2 — Transporte nativo Windows, candidata isolada (28/12/2026)

Decisão expressa de Matheus: alternativa B, priorizar spooler nativo Windows e preservar QZ como alternativa. Base local informada `ca90b710e82aa2ab17d59751921b733d0bc75194` (main, árvore limpa), 417 caminhos reconstruídos e verificados pelos manifestos. Preparação anterior 110/110 + HTTP/MongoDB 2/2, check aprovado, 8 arquivos commitados. Sem push comprovado. Software 0.21.0, 0.22.0 prevista. QZ 2.3.0+1 e restrição local já verificados; assinatura QZ continua sem prova de antirreplay e não será fallback automático. O transporte nativo não usa assinatura QZ; risco de duplicidade de spooler/driver e ações de terceiros locais permanece. Não confundir aceitação com papel físico.

Nova candidata: `nativeDispatcher.js` 0.1.0, despacho de um trabalho por ciclo, somente escopo sintético, serviço e autorizador internos injetados, probe antes da reserva, estado sending persistente, verificação de escopo/lease/hash/autoridade antes da transmissão, sem repetição automática; falha ou resposta perdida interrompe a instância e liquida uncertain quando possível; se liquidação falhar, recuperação de lease existente. `windowsSpooler.js` e `windowsSpooler.ps1` 0.1.0: adaptador interno, desabilitado por padrão, Windows, destino fixo ELGIN i9 FULL 2(USB) / USB001, local não compartilhado, fila vazia, status Normal, mutex local de máquina, permissões de uso sem exigir administração, processo PowerShell sem shell ou bypass de política, bytes por stdin, ambiente de processo filho sem variáveis do banco, limite 256 KiB, prazo limitado, StartDocPrinter/WritePrinter/EndDocPrinter RAW, aceitação somente após retorno válido e contagem integral de bytes. Não há endpoint ou inicialização automática. Timeout/erro após início é incerto, não cancelar/repetir cegamente. Modelo de ameaça pressupõe conta Windows e arquivos locais confiáveis; sem promessa de segurança contra administrador ou processo local comprometido. O modo Probe abre/fecha handle e compila ponte, sem iniciar documento ou enviar bytes. A ponte não foi executada/compilada em Windows neste ambiente Linux; QA local necessário.

`queueReceipt.js` 0.1.0: projeção original salão/viagem, normaliza acréscimos por unidade para total da linha, sem alterar pedido, outbox, valores ou templates 0.1.4. Teste inicial revelou divergência de quantidade (cliente 2 produtos com 1 acréscimo por unidade); corrigida antes da entrega. Observação geral com quebra de linha normalizada na projeção. Alteração/cancelamento ainda requerem projeção específica na 41.3; delivery permanece bloqueado no fluxo de confirmação até taxa/endereço. Nenhuma impressão de pedidos antigos, nenhuma integração automática no app nesta entrega. Sem alterações de infraestrutura, certificados, QZ ou dados reais. Banco de testes `foodmanager_test_alpha`; collections existentes `orders_v1` e `print_jobs_v1`; sem novas collections, índices ou migrações. Sem novas dependências npm. QA de engenharia Node 22.16.0: 126/126 (16 novos + 110 regressões), 0 falhas finais; check JS aprovado. MongoDB real não reexecutado nesta candidata, contrato anterior preservado; nova integração MongoDB/PDV e físico pendentes. Probe de Windows esperado FM41_READY. Não habilitar envio automático antes de validar ponte e prova controlada; preservar escopo autorizado. Fontes edição 2026-12-28.3: consolidar decisão, evidências e novos componentes no fechamento da etapa; roadmap avulso antigo 2026-12-27.1 não substituir edição mais recente do pacote.


## 41.1/41.2 — Transporte local e preparação da conciliação automática (28/12/2026)

Base: HEAD local informado `6dd5b914c277a8648ed980027cf738f1c0dcbd2f`, 416 caminhos reconstruídos e hashes iguais aos manifestos/payloads 40. Fontes 2026-12-28.3 confirmadas pelo responsável. Etapa 41 integralmente autorizada; gate de segurança anterior à ativação do transporte mantido. Versão de software 0.21.0, 0.22.0 planejada. Templates, fila, estação e fluxos financeiros preservados.

QZ Tray instalado 2.3.0+1 confirmado pelo responsável. Instância temporária iniciada com `security.wss.host=127.0.0.1` e `security.wss.httpsonly=true`; saída local mostra somente 127.0.0.1:8181 em escuta dentre as portas consultadas. Sem mudança permanente de configuração ou confiança. Prova independente `FoodManager_41.1_Prova_QZ_Local.cjs`: Node com `--use-system-ca`, localhost loopback, TLS autorizado 1.3, WSS local sem navegador, `getVersion` 2.3.0+1, zero comandos de impressão. Evidência local enviada na conversa; não comprova proteção contra replay. Não considerar conexão segura como antirreplay; nenhuma alteração de QZ ou emissão de assinatura nesta entrega. Restrição de rede deve ser restabelecida após reinício normal. Processo local dedicado com assinatura não exportada continua em avaliação; se não houver mitigação eficaz dentro do modelo de ameaças aprovado, não ativar e avaliar alternativa de transporte mediante aprovação.

`queueProcessor.js` 0.1.0: processador de conciliação serial, exclusivamente sintético alpha/lab; escopo congelado, identidade técnica/autorizador injetados pelo harness existente, sem direitos comerciais. Ciclo `recover` e `reconcile`, intervalos limitados 250–60000 ms, chamadas concorrentes do mesmo objeto compartilham ciclo, loop explícito e cancelável, falha encerra instância e impede reinício automático, recuperação por instância nova e política durável existente. Parada impede início de nova fase, não cancela escrita já em execução; autorização vigente do serviço continua necessária. Não expõe endpoint, não inicia no app, não reserva, não assina, não envia, não liquida; resultado sempre `dispatch: blocked`. Recuperação mantém envio expirado como uncertain, nunca reenvia. Concilia somente eventos outbox existentes da unidade sintética autorizada, nunca reconstrói intenção legada. A rotina não foi conectada a pedidos comerciais nem a transporte real; não declarar 41.2/41.3 concluídas. Em testes usa escopo sintético novo; não usar em unidades históricas ou produção. Não confundir idempotência do outbox/consumidor com antirreplay QZ ou exatamente uma impressão física.

Banco `foodmanager_test_alpha`; collections existentes `orders_v1` (outbox e confirmação), `print_jobs_v1` (tarefas, recuperação), sem novas collections, índices, migrações ou esquema. Preservados `print_fifo`, `print_lease`, `print_outbox_pending`. Nenhuma conexão MongoDB real nesta engenharia; testes HTTP/MongoDB existentes ampliados para conciliação concorrente, recuperação e política por evento, exclusivamente sintéticos. QA Node 22.16.0: `npm run test:printing:processor` 110/110 (8 novos + 102 regressões), `npm run check` aprovado; `npm run test:printing:mongodb` bloqueado neste ambiente por ERR_MODULE_NOT_FOUND (mongodb), pendente de execução no Windows. Colisão inicial de identificador no teste HTTP corrigida antes do empacotamento final; sintaxe reexecutada e aprovada. Novos testes incluem isolamento, política, concorrência, falha de escrita, revogação, produção bloqueada, parada, loop e recuperação. Nenhuma dependência nova, exclusão, renomeação ou acesso remoto. Aplicação local e commit pendentes; não fechar etapa 41 nem ativar impressão física automática. Próxima: validar QA MongoDB, finalizar proteção/decisão de transporte e conectar despacho serial autorizado. Adicionar evidências às Fontes no fechamento; informar collections em entregas com banco.


## 40 — Correção de inicialização da estação QZ (28/12/2026) — candidata 0.1.1 do laboratório

Base: HEAD local `a485099054a49bb7f0dcf2efac44c3ed6452ab35`, etapa 40 inicial aplicada sem commit (9 caminhos), 415 caminhos conferidos com manifesto/payload 40. QA Windows anterior: 97/97 direcionados e 1/1 MongoDB sintético, sintaxe sem erro apresentado. Inicialização bloqueada com mensagem genérica; operador confirmou chave privada criptografada, que o laboratório 0.1.0 tentava carregar sem senha. Não afirmar que não existem outros bloqueios. Mantidos certificados, chave protegida, assinatura restrita, fila, templates e política de confiança.

`integration/printingStationPki.js`: lê apenas a PKI de laboratório indicada (folha, CA local `root-ca.crt` e chave). Verifica CA, assinatura da raiz, vínculo/assinatura da folha e datas; `certificateSigner` mantém RSA >=2048 e correspondência chave/folha. A verificação da CA local não comprova confiança no QZ/Windows. Solicita senha somente para PEM criptografado em terminal interativo, sem eco, histórico, argumento, variável de ambiente ou arquivo; permite cancelamento, entrada vazia recusada, prazo de 120 s. Limpa buffers de chave e senha em finally, sem prometer eliminação integral de cópias internas da memória gerenciada. Chave criptografada não é regravada nem exportada. Erros indicam fase (arquivos, cadeia, chave, biblioteca, registro/conexão MongoDB, fila sintética, HTTP local), sem mensagens brutas ou segredos. Nenhuma mudança de confiança, biblioteca QZ, arquivo de certificado, banco de produção, transporte, serviço de assinatura ou templates.

QA engenharia: Node 22.16.0; 102/102 direcionados (97 anteriores + 5 novos: senha correta e incorreta, limpeza de buffers, cancelamento, caminho não criptografado, entrada oculta e sessão não interativa), npm run check aprovado. Prova adicional com CA e folha temporárias geradas por OpenSSL fora do pacote: carga real de PKI criptografada, assinatura verificada, senha incorreta, validade e CA incompatível recusadas. Não houve teste em console Windows/QZ real desta revisão; não repetir integração MongoDB anterior de 1/1 apenas por mudança de carregamento/diagnóstico, preservado código de fila/identidade e teste real. Não somar testes repetidos. Aplique a correção sobre a candidata 40 já aplicada; preflight aceita apenas os 9 caminhos pendentes esperados, HEAD anterior, hashes e índice sem staged; backup dos arquivos substituídos e rollback. Depois `npm run test:printing:station`, `npm run check` e `npm run lab:qa:printing:station -- "<pasta PKI teste>" "<qz-tray.js local>"` em terminal interativo. Não enviar senha, chave, código de ativação ou token. Não reenviar se resultado incerto. Prova física, replay no transporte, gestão persistente de estações e commit continuam pendentes. FoodManager 0.21.0, 0.22.0 planejada.


## 40 — Estação e assinatura QZ (28/12/2026) — candidata de laboratório

Base: HEAD local reportado `a485099054a49bb7f0dcf2efac44c3ed6452ab35`, 411 caminhos conferidos com manifesto e payload 39. Etapas 38–39 encerradas, versão 0.21.0, 0.22.0 planejada. Templates, fila e pedidos/pagamentos não alterados. Nenhuma nova dependência, permissão comercial, coleção, migração, alteração de produção ou acesso remoto.

`stationService.js`: identidade técnica de laboratório de sessão única, ativação aleatória de uso único, segredo de sessão em memória, expiração máxima 15 min, revogação, escopo sintético e ações explícitas; não concede direitos de operador. Serviço só autoriza uma tarefa reservada e iniciada por sessão; consulta estado e token da reserva no banco antes de emitir assinatura; valida JSON exato de `print` gerado no servidor, timestamp ±5 s, validade do ticket até 20 s e lease, destino exclusivo `ELGIN i9 FULL 2(USB)`, uma cópia, RAW/base64 dos bytes renderizados, sem assinatura de conteúdo arbitrário, consulta de impressora, arquivo, rede, configuração ou outros comandos. SHA-256 da mensagem JSON seguido de RSA-SHA512, validação de chave RSA >=2048, correspondência e validade do certificado X509. Chave privada somente no Node, fora do repositório e do navegador. Confiança/ cadeia na estação QZ ainda a verificar fisicamente; não alterar política de confiança global nem contornar TLS. Controle impede nova emissão da assinatura pela API; não promete impedir replay de assinatura já capturada no transporte QZ, que depende da janela e comportamento QZ e segurança da estação. A gestão persistente de credenciais/estações e certificados e prova de replay no transporte são pendências 40/63/65, antes de produção. Aceito é relato do transporte, não papel observado. Sem reenvio automático; falha após início deve ser incerta, sem repetição; recuperação após reinício pela fila existente, sem worker neste laboratório.

`integration/printingStationLab.js` inicia HTTP somente loopback, porta dinâmica, valida Host/Origin, CSP, limites de corpo e token, WSS QZ local 8181, biblioteca instalada indicada pelo operador; QZ 2.2+ sujeito à compatibilidade. Interface restrita com ativação e botão único, sem envio na inicialização. Gera somente uma tarefa fictícia de produção diretamente na fila em unidade aleatória alpha/lab, sem criar pedido comercial; renderer 0.1.4. Registro sintético retido para inspeção (sem exclusão automática); encerrar revoga sessão. Adaptador QZ usa hook documentado de hashing para reconstruir a mensagem exata e callback de assinatura padrão SHA512; configuração fixa fornece getPrinter/getOptions para evitar defaults variáveis. Compatibilidade com QZ real e validação física ainda pendentes; se aviso de certificado/erro, parar, não liberar exceção nem repetir tarefa. Não reutilizar PKI de produção. Nenhuma mudança nas etapas 38–39 ou integração automática (41). Estação de produção persistente, autorização efetiva no app, fila automática, configuração empresarial, e recuperação manual (42) permanecem gates futuros; não declarar etapa 40 concluída apenas com esta candidata.

QA de engenharia Node 22.16.0: 97/97 (9 novos + 88 regressões), npm run check aprovado; certificado temporário gerado fora do pacote, validação criptográfica, chave incompatível, expiração e início de validade conferidos. `npm run test:printing:station:mongodb` preparado, bloqueado aqui por ERR_MODULE_NOT_FOUND mongodb; executar Windows. Prova física não realizada. Scripts `npm run test:printing:station`, `npm run test:printing:station:mongodb`, `npm run check`; laboratório `npm run lab:qa:printing:station -- "<pasta PKI teste>" "<qz-tray.js local>"` somente após autorização de execução e conferência dos caminhos. Não enviar chave, código ou token no chat. Nenhum release, aplicação local, commit ou homologação desta candidata confirmado.


## 39 — Fila persistente de impressão (28/12/2026) — candidata

Base autorizada: HEAD `c003eca424e9fe5823858abac3bc4f65de76531a` reportado limpo; 407 caminhos reconstruídos dos ZIPs Base_38 + Templates_ESCPOS + Cabecalhos_Ampliados e comparados byte a byte. Preflight obrigatório de Git e hashes no aplicador. Etapa 38 homologada (12/12 físico, 73/73 local) e commitada; renderer 0.1.4, fixtures e BIN inalterados. Versão de software 0.21.0, alvo 0.22.0 não lançado.

Regra aprovada: pedido novo gera produção e cliente; alteração e cancelamento geram apenas produção; vias cliente desses eventos e reimpressão são manuais/autorizadas, implementação da ação futura na 42. Nenhuma tarefa histórica sem `printOutbox` novo é criada. `printIntent` legado permanece compatível e não indica envio. Nenhuma alteração de preço, caixa, permissão, certificado, frontend ou transporte.

Persistência: `orders_v1.printOutbox` recebe snapshot do evento no mesmo insert/CAS do pedido. A confirmação mantém número atribuído na gravação; alterações guardam antes/depois, revisão e motivo. `print_jobs_v1` usa identidade composta por empresa/unidade/laboratório/pedido/evento/revisão/via e hash da carga; inserção idempotente, maioria e journal; remover intenção somente após todas as vias verificadas. `$push` de evento e `$pull` de conciliação independentes não ressuscitam intenção antiga. O evento integral fica no servidor; projeções da estação não revelam valores na produção nem código na via cliente. Quantidade de acréscimos no snapshot segue contrato do domínio (por unidade); adaptador/renderização de pedido real e configurações da empresa serão tratados na integração 41. Sem alteração dos templates.

Estados internos: `pending`, `reserved`, `sending`, `accepted`, `failed`, `uncertain`, `cancelled`. Reserva atômica de 30s, token por tentativa; FIFO entre tarefas já materializadas e elegíveis, sem garantia de ordem física entre estações. Expiração de reserva antes de envio retorna a pendente (máximo 10 reservas, depois falha); expiração após início do envio fica incerta. Aceite de transporte não prova papel impresso. Cancelar apenas pendente, motivo obrigatório. Não repetir automaticamente falha/incerteza; não prometer exatamente uma vez física. Histórico por tarefa. Sem rota HTTP, sem estação/assinatura, sem impressão automática; serviço interno requer verificador explícito (não concede direitos), somente alpha/unidade `lab_...` e banco `foodmanager_test_alpha`. Conciliação e recuperação invocadas explicitamente pelo harness Node de QA; ligar worker/disparo e adaptador ao fluxo operacional na 41 após estação 40. Resolver autorização real, identidade e revogação na 40, falhas manuais e confirmação de saída na 42, ordem de eventos em transporte e equipamento na 41/66. Sem migração comercial ou alteração de dados reais. Limites de lote: 25 pedidos, até 25 eventos por pedido por chamada, recuperação 50 por estado; reexecutar conciliação em ciclo futuro. Falhas não removem intenção não conciliada.

QA de engenharia Node 22.16.0: `npm run test:printing:queue` 88/88 (73 regressões + 15 novos), `npm run check` aprovado. Primeira falha no dublê de contrato ao passar `structuredClone` a map, corrigida; teste concorrente adicional corrigido para acionar hook de menu do serviço financeiro e reexecutado. `npm run test:printing:mongodb` preparado (dois cenários HTTP/Mongo reais ampliados), execução nesta réplica bloqueada por ERR_MODULE_NOT_FOUND mongodb; não confundir dublê com banco real. Windows deverá executar as três verificações; sem nova impressão física se o renderer permanecer inalterado. Candidata ainda não aplicada, homologada nem commitada. Node 22.16.0 usado na engenharia; manifests recomendam Node 24 ou 26. Sem novo release.


## 38 — Cabeçalhos ampliados e espaçamento (28/12/2026)

Evidência fotográfica da revisão 0.1.3: três vias de produção com modalidades reconhecíveis, duas sacolas e faixa Delivery, ainda pequenas e com pouco espaçamento conforme avaliação do responsável. Revisão 0.1.4 aprovada para implementação: raster único por modalidade, 552 × 160 pontos, margem externa branca de 16 pontos em cima e embaixo, padding interno de 16 pontos mínimo em cima e embaixo, rótulos ampliados (alvo visual 2x; fonte rasterizada condensada), sacolas de 96 × 96 pontos preservando desenho anterior e texto VIAGEM ampliado 2x em ambos os eixos. Delivery: faixa preta de 552 × 128 pontos incluindo padding, texto branco, sem alterar densidade ou calor do equipamento. Preservar 46 colunas, conteúdo, preços, CP850 para o corpo, corte e eventos. QA de engenharia Node.js 22.16.0: 73/73 (22 de impressão e 51 regressões), zero falhas; validação física da candidata ainda pendente. Uso somente em laboratório; não implementa transporte automático, fiscal ou fila. Versão global 0.21.0, alvo 0.22.0 ainda não lançado. HEAD confirmado anteriormente 5a0df40.


## 38 — Cabeçalhos de modalidade e largura final (28/12/2026)

Responsável aprovou fisicamente as duas vias Salão com 46 colunas após ajuste manual; demais modelos não integralmente homologados. Viagem apresentou ícones pequenos/deslocados. Novo padrão aprovado: SALÃO em altura dupla; VIAGEM em raster monocromático único com duas sacolas laterais ampliadas e texto central alongado; DELIVERY em altura dupla e inversão com faixa de 46 células. Preservar 46 colunas, CP850, corte e conteúdo. Candidata escpos.js / printing.test.js 0.1.3; testes de largura e cabeçalho, validação física ainda pendente. Configuração de margens por interface adiada; emissão fiscal fora do escopo. Nenhuma dependência de fonte em execução, alteração de dados ou integração de transporte. HEAD anterior 5a0df40, software 0.21.0, alvo 0.22.0 não lançado.

## 38 — Recalibração de largura (28/12/2026)

Duas vias de Salão da candidata 0.1.1 impressas e fotografadas; funcionamento relatado, divisórias ainda curtas. Preferência pela fonte alongada mantida. Autorizada nova correção: 48 colunas em fonte A, espaçamento adicional explícito zero, largura nominal de 576 pontos (72 mm) conforme especificação i9 Full 2, sujeita à prova física. Mesma altura, negrito, corte, conteúdo e contratos. Valores alinhados à coluna 48. Preservar margens físicas não imprimíveis; verificar quebra de linha e alinhamento nas duas vias antes das outras dez. Sem alteração em transporte, dados, fiscal ou pagamentos. Versões escpos.js e printing.test.js 0.1.2; 407 caminhos, seis arquivos modificados, nenhum novo/excluído/renomeado. Software 0.21.0, alvo 0.22.0 não lançado. HEAD confirmado anteriormente 5a0df40; validação local, commit e homologação definitiva pendentes.


## 38 — Ajuste físico de tipografia e largura (28/12/2026)

Após duas impressões RAW de Salão, fonte alongada aprovada como preferência; divisórias curtas e negrito a reforçar. Candidata: 42 colunas (antes 32), altura preservada, comando ESC G de reforço adicional (efeito depende da impressora), alinhamento de preços na mesma largura. Margens físicas e ausência de quebra indevida a confirmar nas duas vias antes das outras dez. Nenhuma mudança financeira, fiscal ou de transporte. Versões escpos.js e printing.test.js 0.1.1. QA físico pendente; sem commit.

## 38 — Candidata de templates ESC/POS (28/12/2026)

Base recebida por ZIP Git com comentário `5a0df4006cce4e1793c4660241ffad991f13b388`, 403 arquivos, CRC íntegro. Aceite visual informado em 28/12; candidata de renderização ESC/POS **isolada e não fiscal**, sem transporte, autorização comercial, banco, fila, QZ, certificado, emissão fiscal ou integração com pedidos. Seis vias originais e seis variantes de alteração/cancelamento/reimpressão de laboratório; gatilhos, permissão e conteúdo de eventos definitivos ainda sujeitos a validação. CP850, fonte A, 32 colunas conservadoras, altura dupla nos itens de produção, negrito, alimentação antes/depois e corte parcial conforme PoC; ícone de sacola raster novo separado do rótulo e faixa invertida Delivery. Dados fictícios, marca obrigatória de teste. O layout de texto ESC/POS não é pixel a pixel igual ao HTML. A largura, alimentação, corte, contraste e ícones exigem prova física. Acréscimos no contrato normalizado são quantidades totais da linha; no domínio PDV são por unidade, portanto futuro adaptador deve multiplicar pela quantidade de itens e validar snapshots e centavos. O exemplo HTML de 1 acréscimo em 2 produtos não pode ser convertido diretamente de um lote homogêneo do PDV; preservar a separação real de lotes. Alterações exigem deltas fornecidos, não inferidos; não repetem produção completa. Reimpressão marcada e motivo obrigatório. Não substituir os BIN/PRN históricos. Versão global continua 0.21.0; 0.22.0 não lançada. Pendências: homologação física, integração/autorização e regras de eventos 39–42, consulta fiscal ao contador/proprietário e todos os gates comerciais.

Teste: `node --test tests/printing.test.js`. Amostras: `node integration/generatePrintingSamples.js` (diretório temporário exclusivo, não envia à impressora).


## 37.5 — Correções operacionais após homologação (27/12/2026)

Base `e8cb99380e0ceeb952dbb81f943858fda8c38dd1` + candidata 37.5 + correção QA, sem commit da integração. Evidência manual informada por Matheus: 27/38 itens do roteiro original, rodadas 1–4 completas; cancelamento não respondeu, rodadas 5–6 pendentes. A correção anterior possibilitou abrir o laboratório conforme a homologação relatada; não foi fornecida a saída final das duas suítes automatizadas reexecutadas após aquela correção. Preservar evidências anteriores. Prévia HTML e lógica aprovadas, com inclusão direta e personalização opcional aprovadas e atalho nas ações do pedido solicitado.

Implementação candidata: mini catálogo independente com busca por nome/código, ordenação alfabética/código e disponibilidade real; PC adiciona pelo card, tablet pelo +, lápis abre personalização opcional. Mantém o catálogo aberto para inclusões sucessivas, perfil QA explícito independente de largura, rascunho e conferência no servidor antes de salvar. Atalho Adicionar produto e Cancelar pedido nas ações/detalhes abertos pelos três pontos; remoção de item permanece na edição. Diálogo de personalização compacto e margens de diálogos filhos não afetadas pelo CSS do editor. Cancelamento em diálogo independente sem `window.confirm`; justificativa e aviso do valor recebido a devolver, sem devolução automática. Confirmado o uso anterior de confirmação nativa como hipótese da falha manual, não causa reproduzida. Identificada também ausência do indicador de direito de cancelamento na projeção de lista; agora o servidor utiliza a mesma regra de direito por estágio e recebimento histórico. Sem nova permissão, alteração de regras financeiras, coleção, migração ou produção. Mantidas validação de revisão, idempotência, auditoria, histórico e operação de devolução separada.

QA nesta candidata: 218/218 testes direcionados (dois novos de projeção/direito), `npm run check` e sintaxe JSX aprovados. Layout de HTML representativo com CSS real testado no Chromium em seis resoluções, não é execução do React. HTTP/MongoDB e Playwright não iniciaram no ambiente de engenharia por falta de dependências; validar no Windows. Roteiro revisado: retomar cancelamento sem e com recebimento, devoluções, regressão focal de edição/mini catálogo PC/tablet; rodada 6 é conferência dos recebimentos, devoluções, persistência e Compass, sem fechar caixa. Fechamento permanece 48–50; aprovação final, commit, versão 0.22.0, homologação no tablet físico e consolidação das Fontes pendentes.

## 37.5 — Correção do QA integrado (27/12/2026)

Base: `e8cb99380e0ceeb952dbb81f943858fda8c38dd1` + candidata 37.5 aplicada, ainda sem commit. Evidência local enviada pelo responsável: 216/216 testes direcionados, 2/2 HTTP/MongoDB, build Vite aprovado; Playwright 0/1 após recebimento, correção e recuperação, por projeção `inspectOrders` sem `receivedCents` e `ledger` (esperado 1400, recebido undefined). Laboratório falhou em “Abrir sessões autenticadas”; causa exata ainda não confirmada. Avisos de tamanho do bundle e outDir não impediram o build.

Correção restrita ao QA: incluir ambos os campos na inspeção já limitada à unidade sintética; preservar e reforçar as asserções do histórico persistido; localizar Pedidos no cabeçalho `.pdv-header` como na suíte que chegou à conferência financeira; distinguir fases de inicialização sem divulgar mensagens sensíveis; imprimir filtro exato da unidade sintética no Compass (`foodmanager_test_alpha`, `orders_v1`). Sem alteração do frontend comercial, APIs, regras financeiras, dependências ou produção. Reexecutar `npm run test:payments:mongodb` e `npm run test:payments:integrated:ui`, depois `npm run lab:qa:payments:integrated`. Homologação manual e commit ainda pendentes. Não alterar documentos via Compass. Encerrar com Ctrl+C limpa somente dados sintéticos da execução.

## 37.5 — Integração financeira persistente (candidata)

**27/12/2026 — FoodManager 0.21.0.** Implementação autorizada por Matheus Rodrigues. Base confirmada pelo responsável: `e8cb99380e0ceeb952dbb81f943858fda8c38dd1`, árvore limpa, referências locais alinhadas; 37.4 aprovada em Windows com 95/95 testes direcionados e 2/2 HTTP/MongoDB. Reconstrução por pacotes: 398 caminhos conferidos contra hashes da entrega anterior; correspondência com o repositório local deve ser confirmada pelo preflight, sem consulta remota.

- Integração do laboratório persistente: confirmação normal ou confirmação e abertura do recebimento do mesmo pedido, leitura e operações financeiras autorizadas no servidor, métodos e terminais cadastrados, saldo parcial/misto, troco, correção, desconto/cortesia, cancelamento, devolução registrada e histórico. Pedidos e Caixa utilizam o mesmo backend sintético. Sem ativação em produção nem cobrança real. A confirmação e o recebimento são operações distintas: se o recebimento falhar, o pedido confirmado permanece recuperável.
- Edição: prévia autoritativa sem mutação via `POST /api/v1/orders/:id/financial/preview`; corpo da operação `edit`, resposta `revision`, `menuRevision`, `subtotalCents`, `totalCents`, `balanceCents`; gravação aceita `expectedMenuRevision` opcional para compatibilidade, cliente integrado exige a revisão da prévia. Confere novamente o catálogo antes da gravação. Um lote existente personalizado por operação; salvar e reabrir para outras personalizações. Preços históricos, pagamentos e justificativas preservados. Cancelamento com devolução pendente segue ativo; regularizado integra Histórico.
- Recuperação: identificador e corpo exato de operação mantidos em memória até confirmação; consultar o recibo durável do próprio ator, reenvio explícito da mesma operação quando necessário, nunca repetir automaticamente. Se o navegador for encerrado, conferir histórico e saldo antes de nova operação; não persistir dados financeiros no navegador. Sincronização por consulta periódica; falhas ou revisões divergentes bloqueiam mutação até reconfirmação.
- Preferências: PC inicialmente Salão/Viagem, tablet Delivery; filtros combináveis, indicadores e alertas conforme seleção, restauração do padrão. Identificação por contexto explícito do laboratório simulado ou acesso ao gateway HTTPS, não resolução. Configuração definitiva por dispositivo autorizado adiada. Delivery ainda não confirma sem a etapa de taxa/endereço; para QA cruzado, habilitar Salão/Viagem no tablet.
- Caixa: prévia autorizada, atualização manual, limite de 1.000 pedidos, sem fechamento ou conciliação bancária. Proteção concorrente do fechamento permanece obrigatória; desconto do gerente sem limite configurado continua bloqueado. Impressão somente intenções persistentes; nenhuma impressão física nesta etapa.
- QA de engenharia: `npm run test:payments:integrated` 216/216, Node 22.16.0, testes de domínio com dublês, validação de contratos, regressões e gateway; `npm run check` e análise sintática JSX aprovadas. Falha inicial de teste de extração de efeito do Caixa corrigida pela organização do componente. `test:payments:mongodb` e `test:payments:integrated:ui` tentados, interrompidos antes dos cenários por dependências ausentes (`mongodb`, `playwright`). Build React e testes de navegador/HTTP nesta candidata ainda não executados com sucesso. Nenhum aceite local, commit ou homologação 37.5 inferidos.
- Próximo passo: aplicar, executar QA automatizado, laboratório manual em duas sessões, validar critérios e registrar evidências, commit; depois consolidar versão 0.22.0 e iniciar Impressão. Preservar pendências de 36.3 e validação em tablet físico com certificado confiável. Meta 100% do escopo principal; melhorias complementares podem ser adiadas. Apresentação 04/01/2027, não implantação.

### QA local — 37.5

Em `C:\Projetos\FoodManager\backend`, executar `npm run test:payments:integrated` (216 casos), `npm run test:payments:mongodb` (2 casos) e `npm run test:payments:integrated:ui` (1 fluxo React/HTTP/MongoDB). Encerrar os testes antes de iniciar `npm run lab:qa:payments:integrated`. O laboratório abre PC proprietário QA e tablet recepção QA, em sessões independentes e mesma unidade fictícia, sem hashes na URL. Ativar Salão no filtro do tablet para o teste cruzado, pois Delivery ainda bloqueado. Confirmar pedido e receber parcialmente em dinheiro, conferir troco, corrigir forma no tablet, quitar com Pix/cartão fictícios, conferir sincronização e ausência de duplicidade. Editar no PC, conferir valores e salvar, comparar saldo; testar desconto, cancelamento e devolução fictícia autorizada, histórico, situação regularizada e prévia do Caixa. Encerrar com Ctrl+C; não usar dados ou dinheiro reais. Tablet físico somente gateway HTTPS com certificado validado e navegador autorizado (consultar instruções anteriores do gateway). Não publicar nem migrar base comercial.


## 37.4 — Backend financeiro

**27/12/2026 — 37.4 — candidata de backend financeiro, FoodManager 0.21.0.** Autorização expressa de Matheus Rodrigues. Base relatada: `a0e7aad0543db5ebf5a04e878a445c0b35ea0a86`, árvore limpa, referências remotas locais alinhadas (sem consulta remota). Reconstrução dos 395 caminhos por pacotes e hashes; reconstituição das duas correções locais de seletores Playwright. Preflight local obrigatório. A 37.3 foi aplicada, aprovada visualmente e commitada pelo responsável: 19 testes de modelo + 1 React/Playwright, build 609 ms; erros de localização de Maquininha e Produto corrigidos antes do aceite.

- Operações financeiras atômicas no documento `orders_v1`, com CAS da revisão, histórico e recibo idempotente no mesmo write; auditoria persistente recuperável. Valores em centavos calculados no servidor. Correção acrescenta evento sem substituir recebimento original. Devolução apenas registra operação externa já realizada e confirmada; não faz Pix nem estorno em adquirente. Modalidades e maquininhas vêm dos catálogos reais da unidade, sem defaults fictícios.
- Recepção: regra 54 substituída parcialmente conforme aprovação de 27/12/2026; corrigir classificação com caixa aberto, motivo, mesmo valor, registro anterior preservado. Direitos Pix e misto independentes. Proprietário e gestor mantêm direitos exclusivos de estorno, cortesia, descontos sem teto adicional e cancelamentos de pedidos pagos/prontos; gerente sem limite de desconto configurado continua bloqueado. Sem concessão implícita de direitos críticos.
- Edição usa comandos do carrinho em cópia isolada dos lotes do pedido; não altera rascunhos, conserva preços históricos e recebe novos preços do catálogo. Acréscimos e personalização de parte das unidades suportados no domínio; interface de divisão de unidades fica pendente. Motivo, estados financeiros e histórico preservados. Intenções de alteração/cancelamento não imprimem fisicamente. Cancelado com devolução pendente continua ativo; cancelado regularizado tem saldo zero e deve ser exibido como regularizado na futura integração, não como venda paga.
- Caixa: prévia de recebimentos por meio/equipamento, líquida de devoluções, com um pedido contado uma vez. Limite preventivo de 1.000 pedidos por consulta desta prévia; falhar sem total parcial acima do limite. Não é snapshot de fechamento, nem liquidação bancária. Fechamento concorrente com confirmação/recebimento, ajustes pós-fechamento e conciliação são requisitos futuros obrigatórios. Nenhuma integração financeira real nem operação comercial foi habilitada.
- QA de engenharia: Node 22.16.0 (projeto suporta 24/26), `npm run test:payments` 95/95, sendo 14 cenários novos e 81 regressões, com dublê de contrato Mongo nos testes de Pedidos. `npm run test:payments:mongodb` preparado para duas suítes/cenários HTTP, mas execução local interrompida antes dos casos por ausência de `mongodb`. Validação no Windows obrigatória antes de commit. Sem build React novo: frontend intacto. Sem alteração de versão ou dependências. Não implica homologação em produção.
- Próximos passos: aplicar, executar QA, confirmar commit 37.4; autorizar 37.5 para adaptar React, sincronização, rótulos financeiros, configuração de métodos e terminais, comunicação, recuperação de confirmação e integração Caixa. Registrar evidências da 36.3 ainda pendentes e validar tablet HTTPS. Meta: 100% do escopo principal, melhorias complementares podem ser adiadas; demonstração 04/01/2027 não equivale a produção.

### Contrato HTTP 37.4 (laboratório autenticado)

- `GET /api/v1/orders/:orderId/financial`: projeção financeira individual (saldo, recebimentos efetivos, ledger imutável, histórico e direitos). Escopo do servidor; caixa aberto; `order.current`, `order.financial`, `payment.view` e modalidade autorizada.
- `GET /api/v1/orders/:orderId/payment-options`: meios ativos da modalidade e maquininhas compatíveis; IDs reais do catálogo. Sem dados bancários ou credenciais.
- `POST /api/v1/orders/:orderId/financial`: `{operationId, expectedRevision, action, input}`; UUID e revisão inteira, objeto de entrada estrito. Mesma chave e corpo para recuperar resposta perdida; resposta `{order, appliedRevision}`. Em 409, consultar estado e conferir antes de nova operação; em 503 após envio, verificar resultado e repetir apenas a mesma operação, nunca criar um novo identificador para o mesmo recebimento.

| action | input (campos exatos) |
|---|---|
| receive | methodId, terminalId (null sem cartão), amountCents, tenderCents (null exceto dinheiro), confirmed (true após conferência/autorização externa) |
| correct | receiptId, methodId, terminalId, tenderCents, confirmed, reason |
| refund | receiptId, amountCents, confirmed, reason |
| discount | kind (`cents` ou `basisPoints`), value (inteiro, 10000 = 100%), reason |
| cancel | reason |
| edit | commands (até 100), note, reason |

Em `edit`, cada comando contém `action` e `input`; reutiliza `add` (productId, qty, extras, removal, note), `increase`/`decrease` (lineId, qty), `remove` (lineId), `personalize` (lineId, qty, extras, removal, note). Extras são `{id, qty}`. Não enviar preço, subtotal, unidade, ator ou rascunho. Identificadores de novas linhas são gerados pelo servidor; consultar retorno para nova edição. `GET /api/v1/cash/receipts/current`: prévia do expediente, exige `cash.read` e `sales.total`, retorna totais por forma/equipamento e saldos. Restrito à unidade sintética e banco `foodmanager_test_alpha`.


## 36.3 — Integração persistente PDV/Pedidos · entrega candidata

**27/12/2026 · FoodManager 0.21.0.** Autorização de Matheus Rodrigues após aceite 36.2: testes locais 14/14 e HTTP/MongoDB 1/1, HEAD confirmado por relatório Git `9aef5ddf5d5927865bbf8284624eed52146c216c`, árvore limpa e referências remotas locais alinhadas (sem consulta remota). Base reconstruída de 382 caminhos, confrontada com inventário e payload anteriores; equivalência no Windows depende do preflight do aplicador. A interface aprovada 36.1 e seu CSS permanecem preservados; não há alteração de dependências ou versão do produto.

**Candidata 36.3:** confirmação a partir de rascunho persistente temporário, preservação de outros rascunhos, observação geral opcional no pedido (contrato anterior aceito), valor autoritativo no servidor, consulta paginada completa e atualização por polling de 3 segundos enquanto navegador visível e conectado, sem consultas concorrentes, atualização imediata após confirmação/ação local. Conservar identidade da confirmação enquanto incerta; consultar recibo pelo UUID do rascunho, sem repetição automática de gravação. Ações operacionais por revisão e direitos recebidos da API; pagamento, edição de pedido confirmado, cancelamento, Delivery e impressão física bloqueados. Indicadores, relógio com referência do servidor, filtro, rolagem, layouts e preferência local de visualização/ordenação mantidos. Falhas e revogação não autorizam exibir dados não confirmados nem operar. WebSocket adiado; REST permanece autoridade.

**QA isolado:** build específico `qa-orders-integrated`; backend limita a empresa/unidade sintética e banco de testes; duas sessões Playwright em contextos independentes (proprietário/recepção) compartilham os mesmos pedidos. Dados persistem durante a execução do laboratório, inclusive reinício HTTP na suíte; encerramento normal limpa somente os dados sintéticos desta execução. O laboratório estático anterior continua separado. Tablet físico depende de certificado TLS confiável com SAN do IP privado e chave correspondente, ambos fora do repositório. Ponte HTTPS opcional limitada a dois IPs privados da mesma sub-rede, rotas mínimas, autenticação e autorização de navegador; servidor original continua loopback. Não aceitar alertas de certificado, desabilitar firewall ou publicar portas na internet. Sem venda real ou autorização de produção.

**Evidências de engenharia:** 50/50 testes direcionados (16 novos; 34 regressões) no Node 22.16.0 disponível nesta cópia, `npm run check` aprovado. Versão de execução suportada pelo projeto continua Node 24/26. Suíte React/Playwright/HTTP/MongoDB preparada, tentativa bloqueada por ausência de Playwright instalado; build React e integração de dois navegadores ainda pendentes no Windows. Validação tablet físico depende do TLS e aceite local; não afirmar homologação. Aplicação, commit e validação local pendentes.

**Próximo:** aplicar 36.3, QA direcionado e teste de duas sessões; validar tablet físico após configurar TLS; commit específico da integração, consolidação das Fontes, depois etapa 37 mediante aprovação. Pendências prévias: barreira concorrente durável com fechamento futuro, pagamentos/estornos/cancelamentos, alterações após confirmação, impressão física, Delivery, histórico de expedientes anteriores e homologação/produção.

### Comandos da candidata 36.3 (PowerShell, pasta `backend`)

```powershell
npm run test:orders:integrated
npm run test:orders:integrated:ui
npm run lab:qa:orders:integrated
```

Os dois primeiros são testes direcionados; o segundo compila a interface QA temporária e valida dois contextos autenticados com MongoDB de testes, confirmação, recuperação de resposta perdida, estados compartilhados e reinício HTTP. O último abre duas janelas no computador, uma com dimensões de tablet simulado. Para tablet físico, somente com certificado já confiável no dispositivo e chave fora do repositório, usar `npm run lab:qa:orders:integrated -- --host <IP_PRIVADO_PC> --tablet <IP_PRIVADO_TABLET> --cert <ARQUIVO_CERTIFICADO> --key <ARQUIVO_CHAVE>`. Substituir os marcadores por caminhos e IPs reais; não contornar alertas TLS. Solicitar e aprovar acesso do navegador no laboratório, usando somente contas fictícias. Sem abertura de porta pública. `Ctrl+C` encerra e limpa o laboratório.


Histórico anterior do cabeçalho preservado:

```text
@history 2026-12-24 | 1.19.26 | Matheus Rodrigues | DOCS | Read-only PDV integration and QA / Integração do PDV em leitura e QA
```

## 36.2 — Backend de Pedidos · entrega candidata

**27/12/2026 · FoodManager 0.21.0.** Matheus Rodrigues autorizou a implementação da etapa 36.2 após o aceite visual e os testes finais da 36.1 (7/7 modelo, 1/1 React/Playwright, build temporário em 657 ms; zero falhas). O relatório Git confirma `8236dc4c03b28b2c6beef8658a3527a02beb74ae`, árvore limpa, referências locais main/origin/main/origin/HEAD alinhadas; não houve consulta remota. Base reconstruída de `fb75c84ea7e0f356ef7fdcb88c5c9b096d4ac73c` e os três pacotes 36.1, 376/376 caminhos confrontados com os hashes anteriores. Equivalência com os bytes locais depende do preflight. Nenhuma mudança no React aprovado, dependências, lockfiles ou versão do software. Novo backend restrito a unidade sintética `lab_...`, empresa de QA alpha e banco `foodmanager_test_alpha`; nunca habilitar venda comercial em 36.2. Os controles da interface continuam simulados até 36.3.

**Implementação:** API autenticada e coleção `orders_v1`; pedido usa UUID permanente do rascunho e número diário por empresa/unidade/escopo de teste/data operacional do Caixa. Índices únicos de número e operação de confirmação; disputa de número resolvida por nova leitura após chave duplicada, sem contador separado e sem repetir gravação incerta. Confirmação reaproveita o workspace existente, valida revisão, disponibilidade, modo, permissões e Caixa aberto; preserva centavos, produtos, adicionais, observações e lotes de preço. Nenhum total vindo do cliente. Consome apenas o rascunho escolhido após confirmação durável. Repetir a mesma identidade e corpo recupera o registro; resposta incerta exige consulta pelo UUID e repetição da mesma operação, nunca nova venda para resolver a dúvida. Sem exclusão de pedidos confirmados. Tamanho de documento inicial limitado a 256 KiB em JSON; consulta paginada de 50 por número no expediente atual. Duas intenções duráveis independentes de impressão (cozinha/cliente) na mesma inserção, `pendingIntegration`, sem emissão física/fiscal, fila executora ou reimpressão. Auditoria existente stage/publish com fila recuperável e histórico de ator/dispositivo/instante/revisão. Transições `awaiting → preparing → ready → completed` (direto de awaiting a ready permitido), CAS por revisão e recibo persistido com histórico; atendimento concluído e não pago continua ativo; situação financeira independente, sem receber valores. Salão/Viagem permitidos em QA; Delivery bloqueado até taxa/endereço completos na etapa 43. Alterações de itens confirmados, cancelamento/estorno e pagamento pertencem à 37. Histórico de expedientes anteriores e reversão de status não liberados nesta candidata.

**Permissões:** IDs 48, 72 e 73 da matriz; configurar por função, sem migração ou concessão automática a contas gerenciadas. `order.financial` é direito técnico separado para leitura de valores individuais do pedido, sem inventar ID da matriz ou conceder acesso aos totais do Caixa; proprietários/gestores/gerentes/recepção nos perfis de referência. Atendente sem esse direito vê dados operacionais e situação financeira, não preços individuais/total. Iniciar preparo usa a autorização de marcar pronto; concluir atendimento exige direito próprio e permissão da modalidade. Essas granularidades técnicas são candidatas à revisão na integração; não concedem recebimentos. Auth, empresa/unidade, sessão e dispositivo verificados no servidor. O Caixa atual não possui fechamento concorrente; revalidar seu estado/revisão e o cardápio imediatamente antes da gravação não equivale a transação entre coleções. Antes de 48–50 e de qualquer uso comercial, exigir barreira concorrente durável entre fechamento, confirmação e pagamento; preservar histórico, recuperação e autorização. Validação de preços segue snapshots do 35; sem alterar preço de pedido confirmado.

**QA de engenharia em Node 22.16.0:** 14/14 novos testes com dublê de contrato Mongo (unicidade, CAS, resposta perdida, data/escopo, 51 pedidos, preservação de outros rascunhos, permissões, proteção financeira e intenções); 106/106 regressões direcionadas de Carrinho, Caixa, Autorizações, Catálogos, Auditoria e criação de contas, total 120/120. `npm run check` aprovado. Durante desenvolvimento corrigidos relógio incoerente do dublê e retorno de histórico da transição; bateria final sem falhas. Suíte HTTP/MongoDB nova escrita com dois dispositivos/sessões, reinício do HTTP, consulta de recibo, inspeção de pedidos/intenção/auditoria e limpeza exclusiva da unidade sintética. Tentativa de execução local bloqueada na carga por `ERR_MODULE_NOT_FOUND` do pacote `mongodb`; não há resultado de integração real. Build React não repetido (sem mudança frontend), lint de frontend não aplicável a esta entrega. Testar com Node 24/26 e MongoDB de QA no Windows antes de comitar: `npm run test:orders` e `npm run test:orders:mongodb` em backend. Sem homologação comercial. Aplicação, testes locais e commit pendentes.

**Próximo:** após QA local e commit independente `feat(pedidos): implementa persistencia e controle operacional`, 36.3 para ligar a Central aprovada ao carrinho e à API, preservar rascunhos e preferências, recuperar confirmações incertas e testar comunicação real PC/tablet no mesmo servidor de testes (o laboratório visual atual usa memória independente e não comprova isso). A política HTTP atual é loopback/mesma origem; planejar acesso autenticado e delimitado do tablet sem relaxar proteção ou expor dados reais. Etapa 37 Pagamentos/correções; 0.22.0 após consolidação 36/37. Preservar roadmap 38–71, adiamentos e pendências anteriores. Apresentação 04/01/2027 permanece meta, risco alto, sem autorização de implantação. Consolidar Fontes do ChatGPT no fechamento da etapa 36.

### Contrato HTTP (somente laboratório sintético)

Todas as rotas usam sessão autenticada, dispositivo autorizado, origem local e escopo interno. JSON sem campos extras; identificadores UUID; revisão inteira não negativa. Não chamar as rotas diretamente a partir de um cliente comercial até aprovação de integração.

| Método | Caminho | Contrato |
|---|---|---|
| POST | `/api/v1/orders/confirm` | `{workspaceId,draftId,expectedRevision,operationId,customerName}`. `customerName` string opcional de negócio (enviar `""` quando ausente; até 128 caracteres). Resposta 201 `{order}`. Não enviar preços. |
| GET | `/api/v1/orders/confirmation/:draftId` | Recupera pedido pelo criador autorizado, inclusive após reiniciar servidor. 404 não autoriza recriar pedido sob nova identidade; conciliar antes. |
| GET | `/api/v1/orders/current/:after` | Expediente aberto, ordem de número crescente; iniciar `after=0`, continuar pelo `next` até null. `{shift,date,orders,next}`. |
| GET | `/api/v1/orders/:orderId` | Detalhe no expediente corrente, autorização de consulta. |
| POST | `/api/v1/orders/:orderId/commands` | `{operationId,expectedRevision,action}`; `start`, `ready` ou `complete`. Resposta `{order,appliedRevision}`. |

Os dados ficam dentro de `{success:true,data:...}`. Repetições de confirmação retornam a situação atual do pedido e não uma nova venda; repetir comando aplicado retorna o recibo da revisão aplicada com a situação atual. 409 exige atualização/reconciliação, 503 pode indicar resultado incerto; 401/403 bloqueiam sessão/direitos, 422 entrada inválida. O campo `active` é derivado de situação operacional e financeira; `startedAt`, `readyAt`, `completedAt` são instantes reais ou null. Nenhum endpoint de pagamento, cancelamento, mudança de preço ou impressão executora nesta etapa. O modelo `orders_v1` conserva `confirmation`, `history`, `receipts`, `printIntent`, `auditPending` e snapshots de lotes internamente; esses campos não são projetados diretamente no cliente. A API não recebe IDs de empresa/unidade, caixa, preço ou número do navegador. A etapa 36.3 deve mapear a resposta ao modelo React aprovado sem alterar os layouts.

### Aplicar e reverter

Executar `node "$env:USERPROFILE\Downloads\FoodManager_36.2_Aplicar.cjs"` na raiz em HEAD `8236dc4c03b28b2c6beef8658a3527a02beb74ae`, árvore limpa. O aplicador valida todos os 376 arquivos antes de escrever, preserva backup fora do repositório e reverte a própria gravação se falhar. Nenhuma operação Mongo é feita pelo aplicador. Em caso de divergência, não forçar aplicação. Para reversão posterior antes do commit, conferir `git status --short`, comparar o backup, restaurar somente caminhos modificados da entrega e remover somente arquivos novos da entrega após preservar mudanças próprias; não usar `git reset --hard` nem `git clean` genéricos. Os testes de Mongo criam índices na coleção e registros sintéticos temporários; a limpeza limita-se à unidade fictícia da execução, não elimina índices ou dados reais.



## Atualização R73 — Retorno visual estável do carrinho (35.2)

**24/12/2026 · 0.21.0.** R72 aplicada e aprovada visualmente com ressalva de deslocamento durante confirmação. QA Windows R72: 95/95 direcionados, 1/1 PDV integrado, 2/2 Caixa/sessão, total 98/98 execuções; build aprovado, lint zero erros e dois avisos de dependências dos hooks `restore` e `lock` em AuthContext (pendentes de avaliação separada). Preservar log original. R73 expressamente autorizada para ajuste visual e QA direcionado.

**Escopo:** comandos normais em trânsito não exibem faixa de confirmação. Indicador discreto após 600 ms, com espaço reservado no status do catálogo e cabeçalho do painel estreito. Sem animação de dimensões. Avisos reais, resultado incerto, consulta explícita e descarte permanecem acessíveis, inclusive no painel aberto. Não alterar controlador, API, autenticação, permissões, bloqueio de comandos, preços, dados, dependências ou backend funcional. Valores só mudam mediante resposta confirmada. A desabilitação transitória de controles permanece. Teste browser retém uma requisição real para conferir geometria, indicador e bloqueio; regressão de recuperação por GET preservada. Tablet físico e homologação complementar pendentes.

**QA local direcionado:** após aplicar, na pasta backend: `npm run --prefix ../frontend lint`; `npm run --prefix ../frontend build`; `node --test integration/pdvIntegratedUi.test.js`. Usar laboratório fictício; para inspeção visual após build, `node integration/labQa.js --cash-integrated`. Não repetir motor/autenticação ou suítes não afetadas sem motivo. A candidata R73 e o QA local não equivalem a homologação comercial. Segundo commit da etapa 35 após aceite; última base Git confirmada `6c2128e3e0964793bce433c8ae6bf7cc76ea97df`. Etapa 36 depois; pagamentos 37. R37 e demais pendências preservadas.

---

## Atualização R72 — Carrinho integrado (candidata 35.2)

**24/12/2026 · 0.21.0.** R69/R70 aplicadas e QA local 91/91, commit 1/2 `6c2128e3e0964793bce433c8ae6bf7cc76ea97df` confirmado; fechamento R71, correção exclusivamente EOF de FILE_REGISTRY, 365/365 hashes na candidata consolidada. Matheus autorizou avançar diretamente no carrinho e dispensou o verificador isolado repetitivo. Candidata R71 conferida integralmente; HEAD/árvore limpa, inventário e hashes locais continuam obrigatórios no próprio aplicador, antes de gravar, com backup. Não houve conferência local R72 ainda, nem acesso remoto.

**Escopo R72:** controlador do carrinho temporário, transporte same-origin e validação da projeção recebida; comandos/recibos do servidor existente, sem enviar preço ou total, sem replay automático. Novo pedido explícito cria rascunho; inclusão, personalização parcial, acréscimos, ajuste de quantidade, remoção, limpeza, descarte, múltiplos rascunhos, modalidades autorizadas, contatos e observação geral na RAM da UI. Subtotal e snapshots devolvidos pelo servidor; taxa Delivery pendente. Catálogo, painel estreito, tela cheia e prévias QA preservados. AuthGate mantém apenas a memória temporária da mesma sessão durante suspensão; a tela de autenticação existente continua fechada quando offline, os dados não são exibidos novamente antes de GET autorizado do workspace. Logout/recusa/expiração/troca de escopo limpam ou bloqueiam a apresentação; recarga não recupera, referências abandonadas expiram no servidor. Limites e arquitetura R68/R71 preservados. Não alterar backend funcional, permissões, schema, dependências, lockfiles, versão global ou outros módulos. Confirmação, pedidos oficiais, pagamentos, impressão e produção seguem bloqueados.

**QA de engenharia:** 81/81 execuções direcionadas disponíveis (10 novos contratos/controlador, 66 regressões PDV/Caixa/tablet, 5 regras de acesso), sintaxe JS/JSX conferida. A tentativa incluindo auth-api teve 81 aprovadas e uma falha de importação por ausência de React; lint e Vite indisponíveis, integração browser bloqueada por ausência de Playwright Node; Node 22.16.0 fora da faixa aprovada. Não equivale a QA completo. No Windows, laboratório sintético: `npm run test:pdv:cart:ui:qa` na pasta backend, um build e regressões direcionadas de autenticação/Caixa; não repetir 91/91 backend inalterado ou 893/893 anteriores indiscriminadamente. Depois do QA, laboratório visual `npm run lab:qa:cash:integrated` (comando existente, recompila por padrão) ou `node integration/labQa.js --cash-integrated` se build acabado de validar e sem alterações. Homologação manual/Tablet físico, D01–D12, B01–B13, memória/cluster, R37 e demais pendências preservadas. Commit 2/2 só após aprovação: `feat(pdv): integra carrinho e personalizacao ao atendimento`. Etapa 36 pedidos, 37 pagamentos, release 0.22.0, etapas 38–71. Prazo 04/01/2027 risco alto.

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

### Contratos R69 (somente backend)

- `POST /api/v1/pdv/workspaces`: `{correlationId}` (UUID), 201; deduplicação enquanto registro válido. `GET /api/v1/pdv/workspaces/creation/:correlationId` recupera criação existente; não cria.
- `GET /api/v1/pdv/workspaces/:workspaceId`: projeção atual. `GET .../operations/:operationId`: recibo com revisão aplicada e workspace revalidado; 409 se perdido, não repetir POST automaticamente.
- `POST .../commands`: `{operationId,expectedRevision,action,input}`. Campos exatos: `createDraft {mode}`; `deleteDraft {draftId}`; `changeMode {draftId,mode}`; `clear {draftId}`; `add {draftId,productId,qty,extras,removal,note}`; `increase/decrease {draftId,lineId,qty}`; `remove {draftId,lineId}`; `personalize {draftId,lineId,qty,extras,removal,note}`; `close {}`. `extras` lista de `{id,qty}` por unidade; textos até 500 unidades UTF-16 sem controles ou Unicode malformado. Modos `dineIn`, `takeaway`, `delivery`.
- Resposta `receipt {operationId,appliedRevision}, workspace`; projeção `drafts`, `allowedModes`, `invalidatedDrafts`, `revision`, `catalogRevision`, `closed`, `salesEnabled:false`; linhas `unitCents`, `lineCents`, `baseCents`, `priceChanged`, `blocked`; subtotal `itemsSubtotalCents`, `deliveryFeeCents:null`. Redução retira primeiro inclusões mais antigas do grupo equivalente, personalização preserva proveniência e preços retidos.
- 401 sessão, 403 direitos/escopo, 409 conflito/estado perdido/limites espaço e recibos, 422 entrada/limites conteúdo, 503 indisponibilidade/saturação. Nunca aceitar preço do cliente ou expor escopo interno. Revalidação não é transação entre coleções; Cardápio pode conciliar marcador autorizado de abertura. Nenhuma recuperação persistente. Expiração segue última validade de sessão observada pelo workspace. UI 35.2 deverá recuperar resposta perdida por GET, congelar offline, avisar descarte/expediente, selecionar modalidade permitida e não exibir subtotal Delivery como total final.

### QA local direcionado

```powershell
Set-Location C:\Projetos\FoodManager\backend
npm run test:pdv:cart:qa
```

Executar exclusivamente no laboratório MongoDB sintético configurado (Node 24/26). Sem Playwright, build ou servidor manual. `test:pdv:cart:auth` filtra casos de autenticação afetados; demais casos não reexecutados. `test:pdv:cart:mongodb` usa `startLab(null,{cashQa:true})`, sem UI, limpeza restrita ao laboratório. Preservar saídas em caso de falha.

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


### Comandos R49 (Windows)

No backend, `npm run test:pdv:tablet` (modelo e servidor) e `npm run test:pdv:tablet:ui` (build e Chromium real). Para iniciar: `npm run lab:qa:pdv:tablet -- --host IPV4_PC --tablet IPV4_TABLET` substituindo os endereços locais; opção `--port 8085`. Abrir a URL impressa no Chrome. Nenhuma API ou login; não inserir dados reais. Ctrl+C encerra. A regra de firewall, se necessária, deve ser temporária, privada, restrita à interface Wi-Fi, IP local, IP do tablet e porta, criada/removida por administrador autorizado. Não desligar o firewall. IP pode mudar por DHCP; repetir a consulta e reiniciar o laboratório se necessário.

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

**Comandos 34.1 (Windows, Node 24/26, ambiente sintético):** `npm run check`, `npm run test:pdv:ui`, `npm run test:pdv:ui:mongodb` (build normal/QA e três testes de navegador/bundle), `npm run lab:qa:pdv` (terminal interativo, login automático). Fechar o laboratório antes da aplicação; usar Ctrl+C ou fechar Chromium ao terminar. Em falha, enviar log e não fazer commit. Não inserir dados reais nem efetuar cobrança para testar.

---


## Atualização R42 — estado vigente

**R42 — 23/12/2026 — candidata 0.21.0, etapa 33.5 autorizada.** Última versão confirmada 0.20.0; HEAD informado `91127d39b66fb1d288aaf05e13fa3ff8287cab8a` (`test(caixa): consolida homologacao integrada`), main, árvore limpa e referências locais do remoto alinhadas. Base de 337 arquivos reconstruída do Git archive `1f7d3d4` + R38 + R40; CRC e SHA-256 dos manifestos conferidos. Equivalência integral ao HEAD local exige preflight; R40 foi aplicada manualmente e a saída dos nove hashes não foi enviada. Matheus autorizou 33.5. Frontend e backend candidatos 0.21.0, manifests e lockfiles gerados por `npm version` sem tag, scripts de ciclo de vida ou atualização de dependências; identidade de todas as demais propriedades JSON conferida. Nenhuma alteração de código comercial, scripts npm, dependências resolvidas, layout, schema, coleção, índice, migração ou produção.

**Estado e QA:** 33.1 prévia visual, 33.2 backend e sessão compartilhada (`1f7d3d4`), 33.3 integração com Cardápio (`ce0551d`) e 33.4 QA integrado (`91127d3`) tecnicamente encerradas. R39: 833/833 execuções locais sobrepostas, sintaxe/lint/build e MongoDB/navegador aprovados. R41: 36/36 execuções locais (23 Caixa, 6 Lab, 7 integradas), sintaxe e build aprovados; aceite rápido 5/5 confirmado, incluindo abertura, restauração de produto/acréscimo, bloqueios preservados, recarga e navegação. Não somar suítes. Homologação manual integral C01–C15, tablet físico, limpeza do Lab e aceite de cliente não comprovados; não marcar como aprovados. Build anterior Vite 8.4.1 com aviso de bundle 751,93 kB, não bloqueante. Falhas antes/depois da inserção e recriação HTTP aprovadas em MongoDB isolado; não equivalem a failover físico do banco, desligamento do SO ou recuperação agendada em produção. Medição BSON: 1.951 bytes para dois itens reais; 5.648.617 bytes para 10.000 itens sintéticos (33,67% de 16 MiB), não é teste de carga. Preservar R38–R41 e evidências originais.

**Fronteira funcional:** um expediente operacional por unidade, login individual, direitos 77/78/81 e veto efetivo, solicitação pela recepção, abertura por autorização explícita, data operacional permanece após meia-noite, sem valor inicial nem reforços/retiradas genéricos no MVP. Abertura persistida restaura somente ativos `next` bloqueados antes do instante de abertura, com revisão e marcador idempotente; não restaura manual, pending, inativos ou bloqueios no mesmo expediente. Duas gravações distintas, sem atomicidade entre Caixa e catálogo; recuperação por consulta, nunca repetir POST incerto. Não retroagir restauração a expedientes legados. Não usar versão antiga sobre eventos novos sem compatibilidade e estratégia aprovada. Venda, pagamentos, impressão comercial, encerramento/conferência e integração financeira ainda não disponíveis neste escopo. Sem nova autorização de produção.

**Continuidade:** 33.5 candidata, aplicação, QA da versão e commit pendentes; 80% técnico (4/5), não percentual de prontidão comercial. Após fechamento, planejar 34 (PDV PC/tablet, Salão/Viagem/Delivery), 35 (carrinho, adicionais e cálculo no servidor), 36 (pedidos e numeração), 37 (pagamentos e alterações); revalidar disponibilidade e preservar snapshots por inclusão, conciliar restauração antes de venda/fechamento e resolver consistência da intenção de impressão antes de 36. Preservar 38–71, R29, pendências Equipe/28.2, histórico de preços, agendamentos e gestão coletiva adiados. Meta 04/01/2027, risco alto. R37 documental externo não recuperado; não substituir Fontes integrais mais novas por cópias antigas. Histórico abaixo preservado e superado apenas quanto ao estado corrente.

**QA da candidata:** Node 24/26 no ambiente local, `npm run check`, `npm test` e `npm run test:cash:integrated:mongodb` (inclui build do frontend, sete cenários) em ambiente isolado. Preservar os logs. Não é necessário reinstalar bibliotecas se os node_modules compatíveis já estiverem presentes; não executar comandos de atualização. Em falha, interromper e revisar antes do commit. Nenhuma alteração de dependência.

---


## Atualização R40

**R40 — 23/12/2026.** 33.3 fechada tecnicamente em `ce0551df6e448d37703db85bd38099fca9380cc5`, main e árvore limpa conforme relato local R39; QA local R38 833/833 execuções sobrepostas, 17/17 hashes positivos por relato, sintaxe/lint/build e Lab aprovados no escopo registrado. Aceite manual agrupado pendente. Matheus autorizou 33.4. Base de desenvolvimento reconstruída do ZIP integral 1f7d3d4 e incremental R38 com CRC e hashes 335+17 conferidos; equivalência integral ao novo HEAD depende de preflight local. Candidata QA 33.4: três novos cenários integrados e extensão do cenário existente de permissões, um teste de unidade do decorador de falhas, recriação HTTP e recuperação explícita da auditoria em laboratório isolado, sem alteração em `src/` comercial, frontend, versão global, dependência, lockfile, coleção, índice ou produção. 93/93 execuções direcionadas (23 Caixa, 34 Produtos, 30 UI/fixtures, 6 Lab), sintaxe aprovada em Node 22.16.0; não somar aos QA anteriores. Vite/Playwright indisponíveis nesta cópia, testes MongoDB/navegador, medição BSON, aplicação, checklist manual e commit ainda pendentes. Medir catálogos sintéticos sem gravar lotes grandes; nenhuma prova de capacidade de produção. 33.5 0.21.0 somente após homologação e autorização. Manter roadmap 34–71, R29, Equipe/28.2, demais adiamentos e prazo 04/01/2027 de risco alto. R37 externo ainda não recuperado.

### QA complementar 33.4

- Executar sequencialmente em Node 24/26 e MongoDB de teste. `npm run check`, `npm run test:cash`, `npm run test:lab:qa`; `npm run test:cash:integrated:mongodb` recompila a interface e executa sete casos (quatro anteriores, um deles ampliado, mais três novos). Repetição da suíte integrada justificada pela alteração do laboratório comum; não repetir automaticamente as 833 execuções. `npm run test:cash:qa:mongodb` é o recorte dos três novos e do cenário de permissões ampliado, não substitui regressão do Lab quando houver alteração do fixture.
- O decorador `cashQaControls.js` é usado apenas por `startLab(undefined,{cashQa:true})` dentro dos testes. Simula indisponibilidade na inserção de restauração antes da gravação ou após confirmação real do MongoDB. Sem desligar MongoDB, failpoint de servidor, privilégio administrativo, mudança global de driver ou rota de injeção; restrito à unidade sintética alpha e banco `foodmanager_test_alpha`. A recriação do servidor HTTP preserva banco e porta/cookies; não equivale à reinicialização de processo do SO ou failover de cluster. O teste chama explicitamente o recuperador de auditoria existente, sem alterar agendador comercial.
- Teste de navegador: `setOffline`, perda controlada da resposta de POST já confirmado, nenhuma repetição, retorno por consulta, cinco viewports, retirada de permissão de função e revogação de dispositivo durante expediente; vendas continuam bloqueadas. A homologação física em PC/tablet e checklist manual são separados.
- Medição `BSON pre-insert` registra tamanho do documento real de dois itens incluindo fila de auditoria e extrapola a forma do documento para 100/1.000/10.000 itens fictícios em memória (sem escrever lotes). Limite MongoDB de 16 MiB; não representa capacidade máxima, duração, vazão ou garantia de implantação. Cenários de queda de processo e indisponibilidade física de banco permanecem para ambiente dedicado, se necessários.
- Em caso de falha, preservar o log e a árvore; não repetir POST incerto, não forçar aplicação, não mexer no banco comercial. Encerrar laboratório com Ctrl+C. Antes do commit, checklist agrupado e revisão de todas as evidências. Nenhuma mudança de regra de negócio nesta candidata.


---

## Atualização R38

**R38 — 23/12/2026.** Base comercial 0.20.0, HEAD `1f7d3d42a6b4157df27a3381570f310c9fb2097d`, 335/335 caminhos e zero divergências no relatório local; ZIP Git archive recebido e CRC/comentário conferidos. Etapa 33.3 previamente autorizada. Candidata de integração: abertura persistida dispara restauração somente de produtos/acréscimos ativos `next` cujo bloqueio antecede o instante real de abertura; revisão única de catálogo, marcador por expediente (inclusive vazio), trilha de auditoria por item e recuperação por consulta autenticada, sem novo endpoint ou concessão de direitos. Sessões antigas sem marcador não são reprocessadas. Lab de Caixa passa a semear 53 produtos e 4 acréscimos fictícios, com um produto e um acréscimo em `next`. Sem mudanças de versão global, dependência, coleção, índice, migração ou dados comerciais. Aplicação, QA real MongoDB/Chromium, lint/build, aceite e commit pendentes; 33.4 QA integrado e 33.5 consolidação 0.21.0 permanecem. Preservar 34–71, R29 e pendências anteriores; meta 04/01/2027, risco alto. R37 foi informado na conversa mas o ZIP documental R37 não foi recuperado neste chat; nenhum registro intermediário de QA inventado.

### Validação e recuperação

- Na pasta backend, `npm run test:cash`, `npm run test:products`, `npm run test:products:ui`, `npm run check`. Após lint e build, `npm run test:cash:integrated:mongodb` executa quatro cenários integrados, incluindo a abertura e sincronização do Cardápio; também executar `npm run test:products:mongodb` e `npm run test:products:ui:mongodb`. Executar um build por vez.
- `npm run lab:qa:cash:integrated`: login automático e semeadura de equipe, produtos e acréscimos no banco sintético. Abra Produtos → Cardápio antes de abrir o Caixa. O laboratório separado de Produtos mantém as fixtures anteriores.
- A confirmação de abertura só retorna após conciliação. Se a abertura foi persistida mas o catálogo falhou, consultar o Caixa/Cardápio com sessão autorizada: o servidor continua o evento de abertura original, não cria outro expediente. Não repetir POST incerto. O marcador `menu_shift_restoration` em `catalogs_v1` guarda ID/instante do expediente e mudanças individuais na revisão atômica; as consultas não concedem direito de mutação manual. Sem fechamento comercial nesta etapa; futuras operações de encerramento/PDV devem exigir conciliação do expediente.
- Não misturar binários de versões diferentes. Depois que houver eventos novos no banco, não reverter somente o código: versão antiga não interpreta o marcador. Antes de qualquer uso real, testar compatibilidade, recuperação e estratégia de reversão; no laboratório use apenas a limpeza sintética existente. O limite BSON de documento e o tempo de repetição sob alta concorrência exigem validação em catálogos excepcionalmente grandes.


---

## Atualização R35

**R35 — 23/12/2026.** 33.1 commitada em `6e395a7da1b1780abd14c92769e24aef6cade265`; conferência local 327/327, zero divergências, 219 CRLF/LF. Matheus autorizou 33.2 e confirmou direitos 77/78/81 explicitamente por função, sem abertura padrão pela recepção (possibilidade adiada), sem inferir permissões pelo nome. Candidata 33.2 integra `/vendas`, persistência por revisão atômica em `cash_sessions_v1`, solicitação e abertura, auditoria, consulta e sincronização 10 s; prévia isolada preservada. Sem faturamento fictício no integrado, vendas/pagamentos/impressão bloqueados, sem fechamento real e sem restauração `next` nesta etapa. QA direcionado aprovado; aplicação, QA MongoDB/Chromium, lint/build local, aceite e commit pendentes. Software 0.20.0; 33.3 Cardápio, 33.4 QA, 33.5 0.21.0. Preservar 34–71, R29 e pendências anteriores.

Na pasta backend: `npm run test:cash`, `npm run check`, `npm run test:cash:integrated:mongodb` (build normal + navegador/MongoDB sintético), `npm run test:cash:ui:mongodb` (prévia e isolamento), `npm run lab:qa:cash:integrated` (login automático e banco sintético). O modo `lab:qa:cash` continua em memória. Use Node 24/26 conforme engines. Não executar builds simultaneamente. Não executar contra produção. A alteração de função é explícita pela interface de permissões de Equipe/Configurações; o direito de acesso ao PDV continua independente.

---


## Atualização R31

**R31 — 23/12/2026.** Base confirmada pelo relatório local R28: 0.20.0, `fb04f9c`. R30 aprovado e implementação 33.1 autorizada. Prévia de Caixa em memória produzida para QA, aplicação, testes integrados, aceite visual e commit pendentes. Sem nova dependência, alteração comercial, banco de Caixa ou produção. 33.2 backend após aceite e autorização; 33.3 Cardápio; 33.4 QA; 33.5 consolidação 0.21.0. Preservar R29, 34–71 e pendências. Conteúdo anterior abaixo é histórico.

No backend, `npm run test:cash:ui`, `npm run check`, `npm run test:cash:ui:mongodb` (builds normal/QA e Chromium autenticado, banco sintético) e `npm run lab:qa:cash` (interativo, loopback). Node 24/26 e MongoDB de teste conforme configuração existente. Não usar credenciais ou dados de produção.

---

# Backend local — estado vigente R27

**ERP Company · FoodManager | Versão documental 1.19.3 | 22/12/2026**

Produtos, Acréscimos, Preços e Cardápio: 31.1–32.2 commitados; aceite funcional do Cardápio e atualização das Fontes R26 confirmados pelo responsável em 22/12/2026. QA local da base 0.19.1: 814/814 execuções aprovadas, com sobreposição; frontend 364, backend 336, MongoDB 26, QA rápido 76, fixtures Lab 6, MongoDB Produtos 3 e navegador integrado 3. Lint, build e Lab aprovados; aviso de bundle 750,94 kB não bloqueante. Não somar resultados de outras revisões.

32.3 autorizado: versão do produto 0.20.0 preparada nesta entrega candidata a QA. Frontend e backend devem ser aplicados juntos. A versão 0.19.1 continua sendo a última confirmada no Git até a aplicação, validação e novo commit. Base informada `a4708b67d2aa92ac66a59085a0a4edb72e546104`; reconstrução ZIP 6bba665 + R21 + 32.1 + 32.2, hashes dos manifestos conferidos e 321 caminhos coincidentes com a cópia de trabalho. Preflight obrigatório; não equivale a conferir HEAD integral do PC. Sem consulta remota, mudança de lógica, dependências, schema, migração ou implantação.

No ambiente local autorizado Node 24/26, use somente MongoDB de testes e dados fictícios. Em `backend/`, execute `npm run check`, `npm run test:products`, `npm run test:products:ui`, `npm run test:products:mongodb` e `npm run test:products:ui:mongodb`. Build normal do frontend antes da integração de navegador. `npm run lab:qa:products:integrated` prepara 53 produtos e 4 acréscimos via API em unidade sintética; fechar encerra a unidade de laboratório. Não confundir com produção.

Próximo: 33 — abertura e sessão compartilhada do Caixa, data operacional e bloqueios. Restaurar `next` somente por abertura real posterior, confiável e idempotente; não restaurar `manual`, `pending`, inativos nem no mesmo expediente. 34–37: PDV, carrinho, pedidos e pagamentos; revalidar disponibilidade no servidor e preservar snapshots de preço por inclusão. Sem bloqueio de venda real ou restauração automática já integrados. Manter 38–71 e prazo operacional 04/01/2027 (risco alto); sem autorização de produção. Pendências de Equipe e 21 cenários 28.2, agendamentos 30.5.6, gestão coletiva 30.6 e consulta visual de histórico de preços, gráfico e reajuste coletivo mantidos; não cancelados.

---

## Documento anterior integral preservado (histórico)

# FoodManager — Backend local

**Guia 1.18.0 · 30.4.3 · 0.18.0-rc.3**

## 30.5.1 · Equipe e funções acumuladas · 0.19.0-rc.1

Publique frontend e backend juntos. O perfil usa uma lista de funções sem ordem de prioridade. A conta gerenciada recebe a união das permissões das funções ativas da unidade, respeitando vetos e controles de sessão. Atribuir funções não cria login. Remover todas as funções retira as permissões profissionais e mantém a conta cadastrada.

Em vínculos antigos com várias funções, confira as permissões na aba Profissional antes de confirmar a nova regra. Até a confirmação, vale o acesso anterior. O histórico mantém os campos antigos para leitura compatível. As seções anteriores descrevem o comportamento de cada versão.

No frontend execute `npm run build`. No backend, com MongoDB de testes Alpha e Beta configurado, execute `npm run lab:30.5.1`. Use somente dados fictícios em janela privativa.

## 30.4.3 · Perfil individual e aba Acesso

Somente sincronização de versão e documentação. Nenhuma alteração de código de autenticação, APIs, banco, permissões ou dependências. A interface utiliza a consulta existente de catálogo e o contrato de contas do 30.4.2.

Validação local completa, homologação integrada e implantação pendentes nesta entrega.

---


## 30.4.2 · Consolidação técnica de contas — 0.18.0-rc.2

Base Git: 38e987a (30.4.1), com coleta local de 19/12/2026 16:07. Desenvolvimento autorizado após revisão. Esta revisão não confirma homologação ou publicação.

Contas marcadas como gerenciadas (`managedAccount: true`) resolvem os direitos da função principal ativa no servidor a cada verificação de sessão/autorização. Funções adicionais são profissionais; a prévia acumulada não concede acesso. Os `grants` armazenados são preservados como dados compatíveis, mas não determinam autoridade da conta gerenciada. Vetos existentes permanecem; nenhum editor de exceções novo. A situação e a operação de gestão usam a mesma política de autoridade sobre os direitos atuais. Contas antigas sem marcador, administrativas e multiunidade mantêm a proteção anterior; não há migração automática.

A mudança de função principal de conta gerenciada ativa ou suspensa exige autoridade sobre a função anterior e a nova, além de impedir autoalteração. O servidor revalida a autorização antes de gravar, e a revisão do catálogo impede perda de atualização. Uma fila local por empresa/pessoa serializa criação de conta, gestão e alteração profissional neste processo; ela não é uma trava distribuída. Antes de executar com vários processos, validar coordenação persistente. O laboratório e o catálogo são explicitamente separados pelo escopo `labUnit`.

POST `/api/v1/people/account/manage` aceita as operações comerciais suspend, reactivate, revokeSessions e terminate. A solicitação legada resetPassword é recusada pelo serviço com HTTP 403 para usuário autenticado. A emissão inicial permanece no fluxo de criação e a redefinição de senha esquecida permanece exclusiva do mecanismo técnico de autorização de uso único/MFA. Não existe rota pública nova para redefinição. Suspensão preserva o vínculo profissional, reativação exige novo login, encerramento conserva registro e remove credenciais; recontratação permanece no 30.5.

Verificação: usar Node 24 ou 26 e as versões dos lockfiles; executar `npm run check`, `npm test` e, somente no MongoDB isolado alpha/beta, `npm run test:mongodb` depois do build normal do frontend. O resolvedor novo e a política compartilhada devem acompanhar o commit. Executar `npm run lab:30.4.2` para revisão manual após configurar o ambiente de testes. Verificar promoção durante sessão, vetos, escopo e revogação. Não executar migração ou teste em produção. Preservar os dois pacotes juntos. Em recuo, guardar os arquivos atuais e dados de laboratório; não apagar eventos ou credenciais para resolver conflitos.

---

## Referências anteriores preservadas

## 30.3.4 · Menus e permissões por função

Em Configurações → Funções e cargos, use Editar → Permissões. Pesquise uma ação, marque as desejadas, confira os menus previstos e confirme o resumo ao salvar. A seleção em grupo age sobre as opções visíveis e editáveis do grupo. Limpar seleção atinge todas as editáveis. Para uma função inativa, salve a reativação antes de editar permissões. Em Histórico, consulte versões da função, operador, data, campos alterados e ações incluídas ou retiradas.

Em Simular combinação de funções, selecione funções ativas já salvas. A simulação calcula a união das ações na unidade da sessão. Uma ação presente em duas funções conta uma vez. Ao desmarcar uma, são retiradas apenas as ações que perderam sua última origem. Não há alteração das contas ou dos menus de quem já está conectado. A autorização inicial por conta pertence ao 30.4. O cadastro de uma função não habilita login.

### Contrato e limites

O catálogo recebe actions na propriedade value da função. Omitir o campo preserva as escolhas da versão anterior. Uma lista vazia remove todas as escolhas se o operador tiver autoridade. Entradas antigas sem o campo representam conjunto vazio. A sequência de revisões compartilhada em catalogs_v1 protege a edição simultânea. Em conflito, anote as mudanças, cancele, atualize e revise. A trilha usa eventos catalog.created e catalog.edited nas respectivas operações.

O servidor exige settings.read, catalog.functions e perfil de gestão com direito de administrar acessos sem veto. Mudanças só podem atingir ações delegáveis permitidas ao operador. A lista inicial contém staff.create, order.dineIn, order.takeaway, order.delivery e sales.total. As quatro primeiras indicam os menus Pessoas ou Vendas / PDV. Consultar o faturamento não abre uma tela financeira completa e segue sujeito às regras de conferência cega. A lista de modelos não implementa o PDV. Não usar a simulação para autorizar requisições.

POST /api/v1/catalogs/jobs/preview recebe ids. POST /api/v1/catalogs/jobs/history exige também settings.history e recebe id e before. Comece com before nulo e repita com next até receber null. São 20 registros por página, com uma versão adicional interna para comparar a última linha. A configuração é por função e unidade. Nunca aceitar a unidade informada pelo cliente.

### Verificação e recuperação

Aplicar sobre o 30.3.3. No frontend, executar npm test, npm run lint e npm run build. No backend, executar npm run check e npm test. Reservar npm run test:mongodb ao banco isolado. Reiniciar o servidor e recarregar o navegador. Confirmar a combinação de duas funções com uma ação comum, remover uma, recarregar e consultar o histórico. Para desfazer uma escolha, salve novamente a seleção anterior. Para recuar o software, reverta o commit em uma cópia, recompile e reinicie. O 30.3.3 não preserva actions em novas edições. Suspenda edições de funções durante o recuo e restaure a versão compatível antes de retomá-las. Não apagar o histórico.

## Histórico de entregas anteriores

Os comandos de exclusão do 30.3.3 são históricos. O 30.3.4 não exige exclusões.


## 30.3.3 · Funções e cargos

Em Configurações → Funções e cargos, cadastre ou edite funções. A aba, o atalho, a rota e a API da antiga central foram retirados. O catálogo não recebe nem exibe o perfil sugerido. O servidor preserva o valor antigo em edições, sem usá-lo para conceder acesso. O histórico de vínculos continua disponível em Pessoas → Profissional.

Aplique os dois pacotes juntos, recompile o frontend com npm run build, reinicie o servidor e recarregue as abas. Clientes antigos podem receber HTTP 422 ao enviar o campo profile. O GET e os dois POST da antiga API de parâmetros devem responder 404. A lista de exclusões a seguir complementa o ZIP. Confira a base d418c99 antes de executar na raiz.

```powershell
git rm -- backend/src/parameters/model.js backend/src/parameters/routes.js backend/tests/parameters.test.js backend/integration/parameters.test.js frontend/src/features/settings/components/ParameterPanel.jsx frontend/src/features/settings/components/parameters.css frontend/src/features/settings/services/parameters.js frontend/tests/parameters.test.mjs
```

Confira git status --short. Execute npm run check e npm test no backend, npm test, npm run lint e npm run build no frontend. No laboratório isolado, rode npm run test:mongodb. Valide uma função com vínculo ativo, edite o nome e confira contagens e histórico. Nenhuma migração é necessária. Para recuar após o commit, reverta apenas o commit 30.3.3 com git revert, recompile e reinicie a versão anterior em ambiente de teste. Preserve o banco.

Os direitos efetivos permanecem como estavam. A próxima proposta é administrar menus e ações por função na unidade. Parâmetros técnicos e personalizações por usuário foram adiados.

## Histórico dos incrementos retirados

As orientações dos itens 30.3.2 e 30.3.1 abaixo são apenas históricas.


## 30.3.2 · Central de parâmetros

Com o build normal, acesse Configurações → Parâmetros, em `/configuracoes/parametros`. A rota também aceita `?funcao=ID` para consultar uma única função da unidade. Em Funções e cargos, clique em Editar e depois em Parâmetros. Salve alterações de cadastro antes de mudar de tela. Uma função precisa estar cadastrada para ter um atalho.

A central apresenta o perfil sugerido. Pesquise por função ou perfil e alterne entre ativas, inativas e todas. Para remover a sugestão, use Restaurar padrão e Salvar. O relógio abre o histórico quando autorizado. Cada versão corresponde a uma edição da função. O perfil pode permanecer igual entre duas versões. A sugestão não cria conta nem concede acesso.

A API e os direitos são os mesmos do 30.3.1. A consulta de funções inativas na central é somente para leitura. Um conflito bloqueia nova gravação. Anote o valor escolhido, descarte o rascunho e atualize antes de tentar de novo. Na demonstração, as áreas integradas de funções e parâmetros permanecem ocultas.

Para testar, edite uma função fictícia nos dois caminhos e confirme o valor ao reabrir. Verifique o histórico, a restauração, o descarte de rascunho e o conflito em duas abas. Para recuar, restaure os nove arquivos alterados do 30.3.1 e retire somente os quatro arquivos novos do 30.3.2 em uma cópia de trabalho. Recompile o frontend e reinicie o servidor. Os valores persistidos continuam no catálogo. Não há migração.


## 30.3.1 · Perfil sugerido por função

A API usa os dados da unidade autenticada. Esta entrega mantém a tela de funções. O 30.3.2 acrescentou a aba da central. O perfil sugerido não concede login, direitos ou acesso a outra unidade. A versão de pré-lançamento mantém os pacotes alinhados. Não há dependência nova.

### Contrato e manutenção

| Operação | Dados |
|---|---|
| GET /api/v1/parameters | Definição, opções, revisão do catálogo, funções da unidade e indicação de acesso ao histórico |
| POST /api/v1/parameters | Enviar somente key, id, revision e value |
| POST /api/v1/parameters/history | Enviar key, id e before. Começar com null e continuar com nextBefore até receber null |

Usar a sessão e o dispositivo autorizados. A chave é `people.suggestedProfile`. Copiar o id da função e a revisão do GET. Valores possíveis são `reception`, `attendant`, `production`, `courier` e a string vazia para remover a sugestão. Funções inativas ficam disponíveis para consulta. Uma escrita idêntica não gera nova revisão. Os direitos são `settings.read` e `catalog.functions`. O histórico exige também `settings.history`.

O histórico mostra até 20 versões da função por página, incluindo edições em que o perfil permaneceu igual. Cada linha contém valor anterior, valor registrado, autor, instante e revisão. Não confundir o autor da última edição da função com o da última mudança do perfil. Não há cópia dos outros campos na resposta de histórico.

O módulo em `src/parameters` reutiliza a validação e a sequência de `catalogs_v1`. A auditoria guarda o evento `catalog.edited`. Uma edição concorrente de categoria, vínculo ou função pode causar HTTP 409. Recarregar os dados e revisar a intenção antes de reenviar. Após falha de comunicação, consultar a versão salva. Para desfazer uma mudança, gravar o valor anterior com a revisão atual, preservando as evidências. Para recuar o software, restaurar os arquivos do 30.2 e remover apenas os quatro arquivos novos desta entrega em uma cópia de trabalho. Não apagar eventos nem restaurar o banco.

Executar `npm run check` e `npm test` no backend. Para `npm run test:mongodb`, usar exclusivamente a infraestrutura isolada de testes descrita neste guia, com build normal do frontend. Os testes novos ficam em `tests/parameters.test.js` e `integration/parameters.test.js`. Ainda não existem herança por usuário, concessões ou limites operacionais nesta API.

## Vínculos e funções por unidade

O laboratório cria 11 contas temporárias. Ative o navegador em janela privativa com o proprietário e o código exibido no terminal. Entre na mesma janela. Mantenha as credenciais somente na sessão de laboratório. Ctrl+C encerra o laboratório e limpa os dados da execução.

1. Cadastre duas funções em Configurações → Funções e cargos. Crie uma pessoa fictícia em Pessoas.
2. No perfil, abra Profissional. Informe tipo, data e função principal. Escolha uma adicional e salve. A conta de acesso permanece independente.
3. Promova a adicional e escolha se deseja manter a anterior. Confira o histórico, os totais em Funções e cargos e o filtro Ver pessoas. A função em uso deve recusar inativação.
4. Em outra sessão autorizada, confira a restrição para gerente e o conflito de versões. Se houver conflito, recarregue e revise os dados antes de repetir a alteração.
5. Com autoridade sobre duas unidades da mesma empresa, use Vincular pessoa de outra unidade na unidade de destino e consulte o código. A pessoa compartilhada mantém o mesmo código. Edite seus dados pessoais na origem. O laboratório interativo padrão fornece uma unidade por execução. Os testes de integração cobrem a segunda unidade no repositório.

A API usa POST em /api/v1/people/work, /source e /assign sob o mesmo prefixo de pessoas. Cada alteração grava um evento assignment em catalogs_v1 no fluxo de categorias e funções. A chave única da revisão serializa alterações concorrentes e pode gerar conflito também se uma categoria mudar. A projeção mais recente por pessoa define o vínculo ativo. O histórico preserva os nomes das funções na data da alteração. Os tipos digitados por gestores autorizados ficam disponíveis na empresa. Use somente nomes de tipos, sem dados pessoais.

Para investigar divergências, compare a revisão do catálogo, o último evento de cada pessoa e o histórico de atribuições. Não altere eventos diretamente. Antes de voltar à versão anterior, interrompa escritas de catálogo e vínculos. A anterior desconhece os bloqueios e contagens. Preserve o banco e use uma cópia isolada para validar qualquer recuperação. Não há migração, modificação de credenciais ou dependência nova.


O serviço Node.js atende à interface web, autentica operadores e separa os dados de cada empresa e unidade. O ambiente atual é local, voltado ao desenvolvimento e aos testes. Use apenas dados sintéticos. Consulte também o [guia do frontend](../frontend/README.md).

**Já usa o laboratório do 29.2?** Mantenha o ambiente existente e siga o roteiro abaixo. O 30.1 acrescenta duas coleções no primeiro acesso autorizado e não migra cadastros antigos. **Primeiro acesso?** Comece por [Instalação e bancos de teste](#instalação-e-bancos-de-teste).

## Abrir o FoodManager em laboratório

Para testar a aplicação com login, API e dados fictícios, use o PowerShell na raiz do projeto. O caminho abaixo corresponde à instalação de desenvolvimento no Windows. Na primeira instalação, prepare as dependências e o MongoDB antes de prosseguir.

```powershell
Set-Location C:\Projetos\FoodManager
Set-Location .\frontend
npm run build
if ($LASTEXITCODE -ne 0) { throw "Falha ao compilar a interface." }
Set-Location ..\backend
npm run lab:30.2
```

1. Mantenha aberto o terminal interativo. O laboratório escolhe uma **porta livre a cada execução**. Use os links desta execução.
2. Em uma janela privativa nova, abra a segunda URL, terminada em `/configurar`. Use a conta de proprietário com o sufixo exibido, os dados temporários e o código de ativação daquela execução. O código vale por 30 minutos. Não compartilhe nem grave a saída do laboratório.
3. Após ativar o navegador, entre com a mesma conta. Se necessário, abra a primeira URL na mesma janela. Para trocar de operador, use **Sair do Sistema**.
4. Abra **Pessoas** no menu principal para testar o cadastro sem login. Em **Configurações**, confira **Categorias**, **Funções e cargos**, **Meios de pagamento** e **Maquininhas**. O acesso depende das permissões do perfil.
5. Para encerrar, pressione Ctrl+C no terminal do laboratório. O encerramento normal limpa os dados do cenário gerado. Uma nova execução cria outra unidade de teste.

A compilação normal grava os arquivos em `frontend/dist`. Repita o build após modificar a interface. Os comandos `npm run lab:27.2` e `npm run lab:29.2` apontam para o mesmo laboratório. Use `npm run lab:30.2` para identificar a entrega vigente.

## Escolher o comando certo

| Objetivo | Pasta e comando | Como acessar |
|---|---|---|
| Testar a aplicação completa com contas temporárias | backend · `npm run lab:30.2` | URLs dinâmicas impressas pelo laboratório |
| Abrir um ambiente local já provisionado | backend · `npm run start:web` | [Abrir a interface na porta padrão](http://127.0.0.1:3001/). Se PORT mudou, ajuste o endereço |
| Executar somente a API | backend · `npm start` ou `npm run dev` | O segundo comando observa alterações no código do servidor |
| Trabalhar no cliente Vite | frontend · `npm run dev` | URL exibida pelo Vite. O servidor isolado não inicia a API nem configura o login integrado |
| Inspecionar a compilação estática | frontend · `npm run preview` | URL exibida pelo Vite após o build |

**Se o terminal mostrar apenas `/api/v1/health`**, o link é de diagnóstico. Com `start:web`, abra a raiz do mesmo endereço. Com `npm start`, encerre o processo antes de iniciar `start:web` na mesma porta. Sem empresa, unidade, contas e dispositivo provisionados, prefira o laboratório.

## Instalação e bancos de teste

Use Node 24 como referência. O manifesto aceita versões principais 24 e 26. A validação desta revisão utilizou Node 24.24.0, npm 11.21.3 e MongoDB 7.0.22 em ambiente isolado. O backend usa Express 5.3.0 e o driver MongoDB 7.10.1.

Na primeira instalação, com os arquivos de lock presentes, execute a partir da raiz do FoodManager. O comando `npm ci` reinstala as dependências da pasta indicada.

```powershell
node --version
npm --version
npm ci --prefix frontend
npm ci --prefix backend
Set-Location .\backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

O backend lê o arquivo local `backend/.env`. Variáveis já definidas no processo prevalecem. Não versione o arquivo, registros de acesso, tokens, segredos ou saídas do laboratório.

| Variável | Uso |
|---|---|
| `NODE_ENV` | Aceita development ou test. Padrão development |
| `HOST` e `PORT` | Host fixo 127.0.0.1. Porta HTTP padrão 3001. O laboratório usa porta livre |
| `FOODMANAGER_DB_REGISTRY` | Lista JSON privada. Cada entrada contém exclusivamente id, username e password. Use valores distintos entre empresas |
| `FOODMANAGER_AUTH_COMPANY` e `FOODMANAGER_AUTH_UNIT` | Contexto local previamente provisionado. Informar ambos ou omitir ambos. O laboratório cria seu próprio contexto |
| `FOODMANAGER_TECHNICAL_KEY` | Recurso técnico interno opcional. Manter fora do repositório |

### Isolamento do MongoDB

- A conexão de desenvolvimento usa uma instância dedicada em `127.0.0.1:27018` com autenticação. A porta do MongoDB é independente da porta HTTP.
- Para o laboratório e os testes de integração, o registro deve conter exatamente as empresas sintéticas alpha e beta. Os bancos são `foodmanager_test_alpha` e `foodmanager_test_beta`. Cada conta de serviço recebe somente readWrite no banco correspondente.
- Se a instância já está configurada, preserve o conteúdo e pule a criação de usuários. Para uma instalação nova, siga o procedimento abaixo, com MongoDB Community e mongosh. Não reaproveite um banco de clientes.

<details>
<summary>Primeira instalação no Windows · provisionar uma instância de teste vazia</summary>

Antes de iniciar, confirme que a porta 27018 não está em uso e que a pasta abaixo ainda não existe. Se já existir, preserve seus dados. Use uma pasta nova e vazia dedicada ao teste. Em um PowerShell exclusivo:

```powershell
New-Item -ItemType Directory -Path C:\Projetos\FoodManager-Mongo-Test
mongod --dbpath C:\Projetos\FoodManager-Mongo-Test --bind_ip 127.0.0.1 --port 27018 --auth
```

Mantenha o terminal aberto. Em outro PowerShell, somente para o primeiro provisionamento de uma instância nova:

```powershell
mongosh --host 127.0.0.1 --port 27018
```

No shell do MongoDB:

```javascript
use admin
db.createUser({user:"foodmanager_test_admin",pwd:passwordPrompt(),roles:[{role:"userAdminAnyDatabase",db:"admin"}]})
exit
```

A exceção localhost permite criar o primeiro usuário somente se a instância ainda não tiver usuários/roles. Esse administrador é exclusivo de provisionamento, jamais usado pelo backend. Reconecte usando a senha no prompt:

```powershell
mongosh --host 127.0.0.1 --port 27018 --authenticationDatabase admin --username foodmanager_test_admin --password
```

No shell, crie duas credenciais distintas, cada qual com permissão readWrite somente no próprio banco:

```javascript
use foodmanager_test_alpha
db.createUser({user:"fm_alpha",pwd:passwordPrompt(),roles:[{role:"readWrite",db:"foodmanager_test_alpha"}]})
use foodmanager_test_beta
db.createUser({user:"fm_beta",pwd:passwordPrompt(),roles:[{role:"readWrite",db:"foodmanager_test_beta"}]})
exit
```


Configure `FOODMANAGER_DB_REGISTRY` no arquivo local com os dois registros descritos na tabela. Use uma lista JSON de objetos, com uma entrada por empresa, em uma única linha. Mantenha os valores reais somente no ambiente local. Volte à pasta backend para executar os testes.

</details>

### Como confirmar que o ambiente está pronto

Na pasta backend, execute `npm run test:mongodb` com a instância dedicada ativa. A suíte inclui testes de isolamento, autenticação, auditoria, dispositivos, concessões técnicas, configurações e catálogos. Aplique o build normal da interface antes de abrir o navegador.

Com `npm run start:web`, a tela inicial usa a raiz do servidor. O processo não cria contas. Somente se o ambiente local já tiver conta e prova de ativação válidas, use `npm run start:web -- --setup` para habilitar a tela de ativação inicial. Encerre esse modo e reinicie com `npm run start:web` após a configuração.

Em outro PowerShell, com o servidor na porta padrão, confira os diagnósticos.

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:3001/api/v1/health
Invoke-RestMethod -Uri http://127.0.0.1:3001/api/v1/ready
```

O primeiro confirma que o processo HTTP responde. O segundo retorna 200 quando há empresas configuradas e todos os bancos respondem ao ping. Um 503 indica indisponibilidade ou registro vazio. Nenhuma dessas respostas comprova o login do operador.

## Índice da API local

Todos os caminhos abaixo incluem o prefixo `/api/v1` na requisição real. As ações protegidas exigem a sessão ou a autorização específica da etapa. O servidor confere a origem de chamadas POST, valida o navegador e aplica os direitos do vínculo. Não inclua parâmetros de consulta nas rotas protegidas.

| Método | Caminho após o prefixo | Operação |
|---|---|---|
| GET | `/health`, `/ready` | Processo HTTP e disponibilidade dos bancos |
| POST | `/auth/login`, `/auth/activity`, `/auth/logout` | Iniciar sessão, registrar atividade e sair |
| GET | `/auth/session`, `/auth/pages/:page` | Consultar sessão e acesso a uma tela |
| POST | `/auth/password/first`, `/auth/password/change` | Troca inicial ou alteração pessoal |
| GET | `/auth/devices` | Consultar dispositivos autorizados conforme o escopo |
| POST | `/auth/devices/request`, `/auth/devices/activate` | Solicitar e ativar navegador |
| POST | `/auth/devices/approve`, `/auth/devices/suspend`, `/auth/devices/resume`, `/auth/devices/revoke`, `/auth/devices/history` | Administração de dispositivos |
| POST | `/auth/audit` | Consulta empresarial restrita de eventos |
| GET e POST | `/settings` | Ler preferências permitidas e salvar um grupo por revisão |
| POST | `/settings/history`, `/settings/cep` | Consultar versão e consultar CEP com oito dígitos |
| GET e POST | `/catalogs` | Categorias e funções profissionais |
| GET e POST | `/catalogs/payments`, `/catalogs/terminals` | Meios de pagamento e maquininhas |
| POST | `/catalogs/payments/history`, `/catalogs/terminals/history` | Até 20 versões do item identificado pelo campo id |
| GET | `/people` | Resumo da unidade, direitos e definições autorizadas |
| POST | `/people` | Cadastrar ou atualizar sem criar usuário |
| POST | `/people/detail` | Buscar ficha por id, limitado ao escopo |
| POST | `/people/search` | Buscar CPF exato em corpo JSON, sem identificadores pessoais na URL |
| POST | `/people/fields` | Adicionar campo de texto à empresa pelo rótulo label |
| POST | `/people/cep` | Consulta de oito dígitos em zip, sem abrir permissões de Configurações |

### Pessoas · contrato e manutenção do 30.1

No POST de pessoa, informar `id` nulo, `revision` zero e `value` com `name` e `phone` para criar. Para editar, usar o id e a revisão do detalhe. O backend define empresa, unidade, código, situação inicial e autor da operação. Os campos básicos adicionais são preferred e email. O grupo privado admite CPF, RG, data de nascimento, endereço, contato de emergência, foto, observações e custom. Consulte `src/people/model.js` para as chaves e limites. Metadados de acesso, unidade ou perfil no corpo são rejeitados.

- Ação 15, staff.create, cobre o cadastro sem login. A ação 17 fica para o cadastro profissional. A ação 37, staff.read, libera consulta básica. Ação 18, staff.edit, exige também leitura. Gerentes permanecem limitados aos dados básicos. Uma concessão isolada de criação não dá direito à lista.
- As capacidades internas staff.private e staff.fields separam dados complementares e criação de definições para proprietário e gestor autorizados. A edição limitada altera somente campos recebidos e preserva os dados privados. Não há atribuição automática de função ou acesso.
- A API mantém as fichas no escopo da unidade que as criou até o trabalho de vínculos do 30.2. Os campos adicionais e a unicidade do CPF abrangem a empresa. Cada laboratório tem um escopo sintético independente.
- No primeiro acesso autorizado são criados índices nas duas coleções novas. A conta do banco de teste precisa poder criar índices. O próximo código usa o maior número da empresa mais um, com índice único e novas tentativas em caso de concorrência. O CPF é normalizado e o índice único parcial ignora documentos sem CPF. A atualização compara revisão e alvo no mesmo comando. CPF duplicado e versão desatualizada retornam 409.
- A trilha recebe identificador, ator, dispositivo e revisão nas alterações. Os campos pessoais não são serializados no evento. Intenção e publicação seguem a recuperação da auditoria existente. O 30.1 não disponibiliza um histórico completo dos valores anteriores. Não há exclusão nem inativação nesta etapa.
- Falha de índice ou banco exige inspeção do ambiente de teste. Não apague dados nem enfraqueça a restrição de unicidade. Se precisar reverter o incremento após aprovação, preserve as novas coleções, encerre o laboratório, restaure o par compatível anterior, recompile e valide os dois projetos. Não execute migração ou limpeza de dados de negócio.

### Contratos e permissões dos novos cadastros

O cliente lê o grupo antes de salvar. Para pagamentos e maquininhas, envie somente `id`, `revision` e `value`. Na criação, o identificador é nulo. Na edição, conserve o identificador permanente devolvido pelo servidor. Use sempre a revisão lida daquele grupo. O cadastro legado de categorias e funções exige também `type`. A empresa, a unidade, o operador e a data são definidos pelo serviço.

| Recurso | Campos de value e regras |
|---|---|
| Meios de pagamento | `name`, `active`, `method`, `position`, `channels`. Tipos permanentes cash, pix, credit e debit. Posição inteira de 1 a 9999. Canais dineIn, takeaway e delivery |
| Maquininhas | `name`, `active`, `code`, `operator`, `model`, `serial`, `notes`, `accepted`, `uses`. Enviar texto vazio nos três campos opcionais ausentes. Meios credit e debit. Uso counter, delivery ou ambos |

A criação começa ativa. Códigos de máquinas são únicos na unidade, inclusive os inativos e os substituídos. O código aceita até 32 caracteres, começa com letra ou número e admite letras latinas sem acento, números, ponto, hífen e sublinhado. A API normaliza para maiúsculas. A disponibilidade combina os canais habilitados, os meios ativos e a configuração do equipamento. O resultado serve para conferir a configuração. A autorização de venda e a custódia serão tratadas nos módulos de origem.

- Configuração de meios exige 485. Para inativar, exigir também 486.
- Criação de terminal exige 241, edição e reativação exigem 242. Inativação exige 242 e 243.
- A consulta de histórico exige adicionalmente 484. Sem esse direito, o resumo omite operador e horário da alteração.
- Esses direitos são reservados ao proprietário e gestor autorizados, sujeitos à leitura de configurações e aos vetos do vínculo. A atribuição de uma função profissional não concede login.
- A sessão comum expira após 30 minutos sem atividade ou 12 horas desde o início, o que ocorrer primeiro. A autorização de troca inicial tem ciclo próprio.

## Estrutura e persistência

| Caminho no backend | Função |
|---|---|
| `src/index.js` e `src/app.js` | Ciclo do servidor, API e arquivos compilados quando habilitados |
| `src/config/`, `src/core/tenancy/`, `src/core/database/` | Ambiente, cadastro permitido de empresas e conexões isoladas |
| `src/core/http/` | Política de requisições, validação e tratamento de falhas |
| `src/auth/` | Contas, sessões, dispositivos, páginas e permissões |
| `src/core/audit/` e `src/core/technical/` | Auditoria, recuperação de eventos e operações técnicas internas |
| `src/settings/` | Preferências, histórico e consulta de CEP |
| `src/people/` | Validação de dados pessoais, autorização por operação e persistência |
| `src/catalogs/` | Validação, rotas e persistência dos catálogos |
| `tests/` e `integration/` | Testes locais, integração MongoDB e cenário de laboratório |

Cada banco empresarial reúne as coleções abaixo. A unidade é determinada no servidor. O backend confere a sessão e os direitos novamente antes de gravar.

| Coleções | Responsabilidade |
|---|---|
| `auth_accounts_v1`, `auth_devices_v1` | Contas, sessões e dispositivos |
| `security_audit_v1`, `security_pending_v1` | Registro de eventos e pendências da trilha |
| `technical_identities_v1`, `technical_grants_v1` | Identidades técnicas e autorizações de uso restrito |
| `company_settings_v1`, `unit_settings_v1` | Dados empresariais compartilhados e preferências da unidade. O grupo de áudio também distingue o navegador |
| `people_v1`, `people_fields_v1` | Fichas, revisões atuais e definições de campos adicionais |
| `catalogs_v1` | Revisões imutáveis por escopo. Categorias e funções compartilham a sequência original. Pagamentos e terminais têm sequências próprias |

### Diagnóstico e recuperação

| Indício | Como proceder |
|---|---|
| Porta ocupada | Identifique o processo. Encerre apenas a instância que você iniciou ou ajuste PORT |
| 401 ou 403 | Confira sessão, dispositivo, origem, perfil e unidade. Não remova os controles para testar |
| 409 | Confira código, nome ou tipo duplicado e possível edição concorrente. Preserve o rascunho e releia a revisão antes de salvar |
| 422 | Confira estrutura, tipos, campos extras, listas repetidas e campos obrigatórios |
| 503 | Confira registro, conexão, contexto, auditoria e sequência de revisões. Verifique a gravação antes de repetir uma operação |
| CEP indisponível | Preserve as correções do operador e use o endereço manual |
| Encerramento anormal do laboratório | Confira apenas os registros da execução afetada. Preserve a auditoria e os bancos |

O servidor com contexto de autenticação tenta recuperar a trilha na inicialização e a cada 60 segundos. Não edite revisões, autorizações ou coleções para contornar uma falha. Preserve evidências sanitizadas. Para recuperação de versão funcional, avalie o par compatível de cliente e servidor, o estado do banco e a autorização antes de qualquer reversão. Preserve os índices e os dados novos no retorno à versão anterior.

## Verificações do 30.1

Na pasta backend, com MongoDB dedicado para o último comando, execute:

```powershell
npm run check
npm test
npm run test:mongodb
```

O primeiro comando verifica a sintaxe dos arquivos enumerados no manifesto. O backend não declara scripts próprios de lint ou build. `npm run test:unit` e `npm run test:http` exercitam subconjuntos e não substituem a suíte completa.

| Execução em 18/12/2026 | Resultado |
|---|---|
| Frontend · npm test | 250 aprovações |
| Frontend · lint e builds normal e de demonstração | Concluídos |
| Backend · npm run check | Concluído |
| Backend · npm test | 165 aprovações |
| Backend · npm run test:mongodb | 14 aprovações |
| **Total automatizado** | **429 aprovações, zero falhas e zero ignorados** |

Foram reutilizadas dependências locais da base 29.3 em uma cópia isolada. O Vite informou um pacote acima de 500 kB e o npm avisou sobre a configuração de ambiente http-proxy. Nenhum desses avisos interrompeu a execução.

## Histórico recente e próximos passos

| Entrega | Referência e resultado funcional |
|---|---|
| 27.1 · 88a17f8 | Menus e rotas condicionados ao acesso |
| 27.2 · 42753db | Atividade, expiração de sessão e autorização de navegadores |
| 28.1 · 9f91e05 | Demonstração de estabelecimento e preferências |
| 28.2 · 4ba6186 | Persistência das configurações, auditoria e consulta de CEP |
| 29.1 · 6eac0dd | Categorias e funções. A mensagem do Git mencionava pagamentos, mas os 23 arquivos conferidos pertencem à primeira parte |
| 29.2 | Meios de pagamento e maquininhas. Aplicação confirmada pelo responsável. Hash Git ainda não informado |
| 29.3 | Atualização dos dois README. Versões funcionais e dependências preservadas |
| 30.1 | Cadastro sem login, consulta e edição de pessoas, navegação e campos adicionais. Entrega de laboratório · aplicação local e Git a confirmar |
| 30.2 | Vínculo profissional, funções, filtros, contagens e histórico em 0.16.0 |
| 30.1.1 | Alinhamento dos pacotes em 0.15.0, sem mudanças de funcionalidades, scripts ou dependências |

O próximo incremento planejado é o 30.2. O restante do 30 inclui vínculos, parâmetros, permissões, ciclo profissional e operações coletivas. A homologação manual integrada de 28.2, 29 e 30 está programada para depois do 30, incluindo ViaCEP real, entrada manual, permissões, conflitos de edição e tablet físico. Os testes automatizados não encerram essa etapa.

### Versão comum dos pacotes

A partir do 30.1.1, frontend e backend compartilham a versão de entrega. A numeração do roteiro e as versões editoriais dos README continuam independentes. O pacote 30.1.1 alinha o frontend à versão 0.15.0 já usada pelo backend. O laboratório continua com `npm run lab:30.2`.

Antes de cada entrega, confira os dois manifestos e os dois arquivos de lock. Se houver nova versão funcional, alinhe os dois pacotes e os metadados de raiz dos respectivos locks. Preserve dependências fora do escopo. Na raiz do projeto, use este comando de leitura para detectar divergências.

```powershell
node -e "const versions = ['frontend','backend'].flatMap(d => { const p = require('./'+d+'/package.json'), l = require('./'+d+'/package-lock.json'); return [p.version,l.version,l.packages[''].version] }); console.log(versions); if (!versions[0] || new Set(versions).size !== 1) process.exit(1)"
```

O resultado esperado para o 30.2 é uma lista com seis valores iguais a `0.16.0`. Se houver diferenças, confira os arquivos da entrega antes de instalar ou atualizar qualquer dependência.

### Revisão documental em cada entrega

Conferir os dois README em cada incremento. Atualizar os arquivos afetados quando mudarem comandos, requisitos, rotas, contratos, dados, permissões, manutenção ou testes. Registrar versão documental e histórico, separar resultados de laboratório e aplicação local, incluir apenas os documentos alterados no pacote e indicar o impacto nas Fontes. Manter credenciais, tokens, arquivos de ambiente e dados reais fora da documentação.

## Arquivo técnico até o 27.1

<details>
<summary>Consultar decisões históricas e procedimentos anteriores do backend</summary>

**Material histórico.** Os comandos de versões anteriores, números de testes e instruções de implantação abaixo documentam a evolução do projeto. Para executar a versão atual, siga o guia no início deste arquivo. O exemplo antigo de registro local foi substituído pela referência à configuração segura.


Backend 0.10.0. Autenticação local com dados sintéticos e sessões por empresa. Sem dados de negócio, ERP Master ou migração. Não é produção. Drivers Express 5.3.0 e MongoDB 7.10.1 fixados. Node 24 LTS de referência; Node 26 admitido, revalidar no Windows.

### Commit 27.1 · Rotas e menus

Base informada em `b5842de` após `d946f0b` e `95451f3`. Referência de época do 27.1. Sem nova dependência, migração ou serviço externo. Use o frontend e o backend desta versão juntos. A API devolve a lista de telas permitidas em `data.pages` somente na sessão comum. A autorização de troca obrigatória continua sem esse acesso.

#### Executar em laboratório

Da raiz do projeto, com Node 24 ou 26 e o MongoDB dedicado a testes configurado conforme as seções 2 e 3, execute cada comando no PowerShell. Não use dados de clientes.

```powershell
Push-Location frontend
npm test
npm run lint
npm run build
Pop-Location
Push-Location backend
npm run check
npm test
npm run test:mongodb
npm run lab:27.1
```

Mantenha o terminal interativo aberto. Em uma janela privativa nova abra a segunda URL terminada em `/configurar`. Use **proprietario** com o sufixo, senha e código da execução atual. A conta gestor agora representa o gestor, sem titularidade. O comando anterior lab:27 também executa o laboratório atualizado. Ative apenas uma vez e use o menu Sair do Sistema antes de trocar de usuário. Não compartilhe o terminal. Ctrl+C encerra o cenário e limpa os registros sintéticos. Volte à raiz com Pop-Location.

| Prefixo | Acesso de teste |
|---|---|
| proprietario, gestor | Painel demonstrativo, todas as páginas comerciais atuais, sem portal pessoal de motoboy |
| gerente | Início operacional, cadastros, vendas e pedidos |
| recepcao, atendente | Início operacional, vendas e pedidos |
| producao | Início e página reservada de pedidos, sem leitura geral de pedidos reais |
| motoboy | Início e página reservada Minhas entregas, sem acesso geral a pedidos |
| personalizado | Atendimento com veto em pedidos, salão e viagem. Cadastro por concessão direta e vendas por função personalizada de delivery |
| restrito | Gestor com vetos ao faturamento e à renomeação de categoria, sem painel financeiro, Financeiro, Relatórios ou Configurações |
| primeiro, cancelar | Atendentes com troca obrigatória de senha |

#### Contrato e manutenção

A aplicação usa createBrowserRouter. A camada HTTP devolve index.html nas navegações HTML de páginas locais com segmentos alfanuméricos ou hífen. API, arquivos e configuração permanecem separados. A raiz aceita links antigos conhecidos com hash. O endereço /financeiro redireciona para a primeira aba disponível. Rota desconhecida após autenticação mostra a tela 404. O servidor local não publica a aplicação na rede.

O cliente aguarda a consulta GET `/api/v1/auth/pages/:page` ao navegar. O servidor confere cookie, dispositivo, vínculo e regras da unidade. Um 401 exige login, salvo a troca obrigatória. Um 403 registra a recusa e permite atualizar o menu sem abrir a tela. O frontend consulta novamente ao receber foco e a cada minuto, sem renovar o prazo. Uma mudança já vale no servidor na próxima requisição. Não há envio instantâneo de alterações para uma aba parada. O controle de atividade e o aviso de inatividade pertencem ao 27.2.

As chaves screen.* só controlam páginas. Não autorizam operações comerciais. Regras em permissions.js e authorization.js devem ser revistas junto à matriz antes de incluir novas telas. A visão financeira é composta e bloqueia totais derivados diante de um veto. A página de configurações atual trata categorias financeiras. As telas usam dados fictícios. Qualquer integração futura de dados precisa autorizar cada operação e recurso no servidor. As listas de contas, categorias e lançamentos simulados são reiniciadas ao sair ou mudar de operador. A recarga também perde os dados em memória. O funcionamento offline do 27 foi mantido. Não houve mudança na oferta de salvar credenciais do Edge.

Para recuperar a versão anterior, pare o laboratório e preserve as alterações locais antes de restaurar os arquivos modificados para b5842de. Retire apenas os arquivos novos listados no roteiro, depois de conferir edições. Recompile o frontend e reteste o login com o backend correspondente. Não altere coleções.

### Histórico · Commit 27 · Login web local

Base informada em `95451f3`. Esta seção prevalece sobre os registros históricos. As telas usam a API real. O painel ainda apresenta dados fictícios. O serviço antigo authDemo permanece isolado para regressão e não participa do login. BrowserRouter, proteção específica por permissão e menus pertencem ao 27.1. A interface consulta a sessão ao iniciar, ao recuperar foco e a cada minuto. A consulta não renova a sessão. Até o 27.2, mesmo com interação, a interface encerra o acesso após 30 minutos sem renovação por atividade. O aviso de dois minutos também fica para o 27.2.

#### Correção de QA do 27 · 17/12/2026

Aplicar sobre o pacote inicial 0.9.0, após registrar sua base. A revisão trata o olho duplicado do Edge, a validação da troca, a disponibilidade da sessão e a separação da ativação. O relato de QA original registra 17 testes aprovados, com ressalvas. Os passos 16.03 e 16.04 não confirmaram a saída offline. O aceite da correção depende do reteste.

O login comum não oferece ativação. O laboratório fornece duas URLs locais. Para configuração inicial fora do laboratório, somente em desenvolvimento com dados já provisionados, execute `npm run start:web -- --setup` e acesse /configurar na mesma origem. Após configurar, encerre o processo e reinicie com `npm run start:web`. O caminho deve retornar 404 nesse modo. A separação é de interface. A API continua exigindo a prova de ativação existente e as credenciais do proprietário.

A perda da rede durante a sessão oculta o painel, mantendo a rota. Ao reconectar, o cliente consulta a sessão antes de montar a página. Alterações de formulário não salvas podem ser perdidas. A saída pendente tem prioridade. Se a rede não disparar o evento de retorno, clique em **Tentar reconectar** ou **Tentar encerrar novamente**. Não permita a troca de operador enquanto a saída estiver pendente. O timeout da interface continua sem renovação por atividade nesta etapa.

O aplicativo solicita que o navegador não memorize os campos. Essa preferência pode ser ignorada. Para estações compartilhadas, configure o perfil dedicado do Edge para desativar a oferta de salvamento no gerenciador de senhas e valide o comportamento no equipamento. Não altere perfis pessoais. Registre apenas se o aviso apareceu. Os indicadores da troca usam as mesmas regras estruturais do backend. A senha anterior continua sendo verificada no servidor.

Para reverter apenas esta correção, encerre o laboratório, preserve alterações locais, restaure os arquivos modificados da base do 27 e retire somente os dois arquivos novos da correção, após conferir o diff. Recompile a interface. Não há migração.

#### Exercício local com contas descartáveis

Use Node 24, as dependências já instaladas e o MongoDB dedicado a testes na porta 27018 com o registro alpha e beta das seções 2 e 3. Execute da raiz no PowerShell, conferindo o resultado de cada comando antes de continuar.

```powershell
Push-Location frontend
npm test
npm run lint
npm run build
Pop-Location
Push-Location backend
npm run check
npm test
npm run test:mongodb
npm run lab:27
```

O laboratório exige terminal interativo. Abra o endereço impresso em uma janela privativa nova. Use apenas dados sintéticos. Não grave, redirecione ou compartilhe a saída do laboratório. O terminal mostra três usuários com sufixos aleatórios e credenciais descartáveis. A conta gestor representa o proprietário de teste. Na mesma janela privativa, abra o segundo endereço impresso, terminado em `/configurar`. Use os dados do gestor e o código válido por 30 minutos. Clique em **Ativar**. A ativação não inicia sessão. Entre com o gestor e saia pelo menu do usuário. Use a conta primeiro para concluir a troca e a conta cancelar para verificar a inutilização da provisória. A provisória de laboratório dura uma hora. A autorização de troca dura até 30 minutos, limitada ao prazo restante. Se cancelar ou perder a autorização, reinicie o laboratório para gerar outro cenário.

O script cria uma unidade aleatória exclusiva em foodmanager_test_alpha e prepara o registro inicial de ativação apenas nessa unidade. Não exercita a emissão técnica privilegiada do 26.2. Os endpoints normais validam dispositivo, conta e sessão. A aplicação não recebe rotas extras de configuração. Finalize com Ctrl+C e aguarde a confirmação. O script remove apenas contas, dispositivos e registros sintéticos da própria execução. Uma interrupção forçada pode deixar resíduos no banco de teste. Não apague coleções. Feche a janela privativa e execute `Pop-Location`.

#### Servidor sem dados descartáveis

Com contexto, usuários e dispositivo de teste já provisionados, `npm run start:web` no backend serve o build em `frontend/dist` na mesma origem local da API. Abra a raiz da URL, sem /api/v1/health. O comando `npm start` continua exclusivo da API. O servidor Vite isolado não fornece a integração. O build exige nova compilação após mudanças. Somente a página, o ícone e os JS/CSS compilados são servidos. A política de conteúdo da API não foi relaxada.

O cookie de sessão continua HttpOnly. Os indicadores no navegador guardam somente prazo da tela de troca e pedido de saída pendente. Sem confirmação de saída, restaure a conexão e tente encerrar novamente antes de trocar de operador. A validação HTTP automatizada importa o cliente do frontend e usa o MongoDB real, sem renderizar React. A conferência de tela é separada.

#### Recuperação

Preserve o trabalho local antes de aplicar o ZIP. Se precisar voltar, encerre o laboratório, restaure exclusivamente os caminhos modificados a partir da cópia de 95451f3 e retire apenas os novos arquivos do 27 após confirmar que não há edições locais. Recompile o frontend. Não há mudança de esquema ou dependências.

### Commit 26.2 · Autorizações e recuperação assistida

Base 26.1 em `aac8ed8` conforme o log fornecido. Os 13 arquivos da entrega anterior foram comparados byte a byte com o ZIP 26.1. Não foi feita consulta ao remoto. Esta seção prevalece sobre as descrições históricas das versões anteriores.

#### Validar no laboratório

Use Node 24 e bancos locais de teste alpha e beta, com as credenciais de teste separadas conforme a configuração deste documento. Execute no backend `npm run check` (44 arquivos), `npm test` (139 testes) e `npm run test:mongodb` (6 testes). No frontend execute `npm test`, `npm run lint` e `npm run build`. Os testes geram chaves temporárias. Não use chaves reais. Não aponte testes para bancos de clientes.

#### Uso interno

O servidor HTTP permanece isolado. O ponto de entrada administrativo é `operationsFor(connections, { company, unit }, env, ownerKey)` em `src/core/technical/operations.js`. Um processo interno confiável fornece o contexto fixo, as conexões e o ambiente. Sem a chave técnica do 26.1, a fábrica retorna null. Nenhuma rota, CLI, tela ou sessão técnica é criada. A separação evita disponibilizar operações administrativas ao login comercial.

1. Identifique o operador e o destinatário por canal confiável. Chame `issue({ actor, password, code }, { action, name, deviceId, reason })`. O nome de login é resolvido no servidor para o identificador opaco do destinatário. Use a senha técnica e um TOTP novo. Códigos de recuperação de MFA não autorizam operações. A resposta contém actor, token, expiresAt e, para recuperação, challenge. Mantenha o token restrito ao operador. Nunca encaminhe o objeto completo ao proprietário.
2. Para desistir, use `revoke({ actor, token })` antes do consumo. Para executar, informe o operador do contexto interno e o token em `execute({ actor, token }, { action, name, deviceId, challenge, signature })`. Nunca derive a identidade do operador de campos enviados por navegador. Omitir campos que não se aplicam. A autorização vale cinco minutos, inclusive durante a revisão. Sincronize os relógios do servidor e do MongoDB.
3. A ação `setup` emite o código inicial somente para titular elegível. A ativação segue o fluxo de 30 minutos do 25. A ação `reset` emite senha provisória de 24 horas e invalida as sessões da conta. Entregue esses valores somente ao destinatário por canal seguro. Os prazos desses valores independem do prazo da autorização.

#### Perda dos acessos administrativos

O proprietário solicita acesso no novo navegador pelo fluxo existente, preservando o cookie pendente. Confirme a identidade e o ID da solicitação por um canal independente. Para `recover`, informe o login do proprietário, deviceId pendente solicitado por ele e um motivo fechado, `lost` para perda, `damaged` para dano ou `unavailable` para indisponibilidade. O motivo fechado reduz o risco de incluir dados pessoais nos eventos.

O adaptador confiável ownerKey recebe company, unit e owner e devolve a chave pública Ed25519 do proprietário como KeyObject, obtida de cadastro independente previamente verificado. Não aceitar chaves da própria solicitação. Sem esse cadastro, interrompa o procedimento. A distribuição e custódia das chaves e a ferramenta de assinatura do titular dependem de definição operacional antes do uso real. Os testes simulam o titular com um par efêmero.

Encaminhe apenas challenge ao titular. O JSON contém domínio, empresa, unidade, operador, titular, dispositivo, motivo, identificador único, vencimento e lista de dispositivos com ID, estado, revisão e validade. O titular deve conferir os campos e os dispositivos, e assinar os bytes UTF-8 exatos desse texto com sua chave privada em ambiente independente. Devolva o texto original e a assinatura em base64url sem preenchimento ao executar. Mudanças na lista exigem nova conferência. O serviço verifica o vínculo do titular e a revisão do navegador pendente, sem conceder sessão. Após entrar, revise os dispositivos e revogue imediatamente os perdidos ou desconhecidos pelo módulo de dispositivos. Os demais permanecem inalterados.

#### Persistência e recuperação de falhas

A coleção por empresa `technical_grants_v1` usa SHA-256 do token aleatório de 32 bytes como _id. Guarda empresa, unidade, operador, ação, alvo, dispositivo, motivo, nonce, tempos em milissegundos, estado, hash da revisão assinável quando aplicável e fila auditPending. A consulta usa o índice de _id. A expiração é lógica. Sem expurgo, índices adicionais ou migração. Eventos técnicos grant.issued, grant.used, grant.revoked e device.recovered passam pela auditoria do 26. O nonce associa os eventos. Nenhum token, assinatura ou justificativa livre é registrado.

A escrita condicional no MongoDB permite uma única transição de open para used ou revoked. A intenção crítica precisa ser persistida antes da mudança. O resultado é gravado com o documento e reenviado pela fila existente se necessário. Consumo e efeito na conta ou dispositivo são escritas distintas. Uma falha após o consumo pode deixar a autorização usada sem concluir a ação. Confira o evento de resultado e o estado do alvo antes de emitir outra. Nunca reabra uma autorização. Para voltar ao 26.1 em laboratório, pare os processos, preserve evidências e restaure a cópia anterior do código e o ponto de teste correspondente. Não exclua a coleção nem reutilize autorizações antigas.

### Histórico · Commit 26.1 · Identidade técnica e MFA

Base conferida em `5396d1e` pelos caminhos do Git informados e pela cópia do pacote 26. Para validar, rode `npm run check` (39 arquivos), `npm test` (133 testes) e `npm run test:mongodb` (5 testes nos bancos dedicados alpha e beta). Os totais anteriores neste documento são históricos. Não é preciso instalar aplicativo, cadastrar usuário ou alterar o .env para os testes de MFA. Eles criam chaves e contas sintéticas temporárias.

#### Integração interna

O serviço `technicalFor(connections, contexto, ambiente)` em `src/core/technical/service.js` recebe o contexto confiável do servidor. Sem FOODMANAGER_TECHNICAL_KEY retorna null. A inicialização valida o formato quando a variável estiver presente. A chave deve conter 32 bytes aleatórios em 64 caracteres hexadecimais, guardada fora do banco, em gerenciador de segredos. Nunca usar valores de teste em operação real. Não gravar URIs de ativação, chaves, senhas ou códigos em logs, documentos, Git ou capturas.

1. Somente em contexto administrativo confiável, provision(actor, password) cria um registro pendente por empresa, unidade e identificador técnico opaco. Nunca usar e-mail, senha ou código como identificador. A URI otpauth retornada uma vez contém o segredo. A ativação vence em dez minutos. Novo provisionamento só substitui pendência expirada.
2. activate(actor, password, code) confirma a senha e o TOTP, consome o intervalo e devolve dez códigos uma vez. A senha usa scrypt. O TOTP usa HMAC-SHA1, seis dígitos, período de 30 segundos, apenas o intervalo atual e relógio sincronizado. Vetores de referência em RFC 6238, apêndice B.
3. verify exige senha e TOTP novo. recover exige senha e um código de recuperação ainda disponível. renew exige senha e TOTP novo e invalida toda a lista anterior. Os três recebem os mesmos argumentos de activate. Cinco falhas consecutivas de fatores bloqueiam por 15 minutos. Passados os 15 minutos, tentar novamente. Esses parâmetros técnicos são locais e não alteram o login comercial.
4. O resultado identifica ator, empresa, unidade e método. Não é token, sessão ou concessão de privilégios. Não aceitar esse objeto vindo do cliente. Não há rotas públicas, painel de cadastro, recuperação excepcional, substituição do autenticador perdido ou emissão privilegiada nesta versão. Não conectar provision a uma rota sem controle de acesso. A integração com ações privilegiadas fica para o 26.2.

#### Persistência e recuperação

A coleção technical_identities_v1 no banco empresarial usa _id composto serializado de empresa, unidade e ator técnico. Guarda estado, vencimento, hash da senha, segredo cifrado com AES-256-GCM vinculado ao _id, último intervalo, hashes SHA-256 de códigos aleatórios de 128 bits, falhas, bloqueio, revisão e fila auditPending. A identidade é local ao escopo. Não há identidade global do ERP Master. Escrita condicional impede consumo simultâneo duplo. O registro prévio é obrigatório para mutações. O canal técnico registra tentativas e resultados sem incluir os fatores. A recuperação da fila usa o ciclo do 26.

Na perda da chave, interromper a autenticação técnica e restaurar a chave original de uma cópia protegida. Não gerar outra sobre os dados existentes. Rotação e recuperação excepcional exigem procedimento separado. Se perder a resposta de renovação, aguardar um novo intervalo e renovar com senha e autenticador. Sem estes fatores, não remover o registro manualmente. Em reversão, suspender o uso técnico, conferir as filas antes de voltar ao código do 26 e preservar a coleção e a chave. O 26 não processa a fila técnica nova.

### Histórico do Commit 26 · Fundação da auditoria persistente

Base do Commit 25 conferida em `aead2d2`. A entrega 0.8.0 cobre a fundação de auditoria. A identidade técnica, o MFA e os códigos de recuperação estão previstos no 26.1. A integração de autorizações privilegiadas e recuperação assistida está prevista no 26.2. A emissão técnica real segue bloqueada. A interface permanece demonstrativa até o 27.

#### Onde ficam os registros

O serviço de inicialização exige um contexto empresarial válido para ativar a autenticação. O serviço de auditoria grava em `security_audit_v1` no banco da empresa. A unidade também é conferida no servidor. As entradas usam UUID, tempo Unix em milissegundos, canal empresarial ou técnico, ação, resultado e identificadores internos disponíveis. Funções reconhecidas, estados anterior e posterior e referência ao histórico do dispositivo são projetados quando aplicáveis. A justificativa permanece no histórico de origem, referenciado pelo ID e índice, sem copiar texto livre para o registro central.

Os eventos cobrem login, recusas, bloqueios, expiração constatada, saída, primeiro acesso, alterações de senha, revogações, decisões negadas de acesso e ciclo de dispositivos. Não há varredura de sessões inativas nem importação retroativa. O sucesso de login indica que a sessão foi gravada, mesmo se houver uma revogação imediata antes da resposta. Uma tentativa técnica sem resultado correlacionado exige conferência e não comprova execução.

#### Escrita, indisponibilidade e recuperação

1. A emissão de senha e de código, as trocas de senha, a ativação, a aprovação e a retomada de dispositivo exigem gravação prévia da intenção técnica. Se a gravação falhar, o servidor responde 503 antes de alterar o recurso. Uma nova disputa de revisão pode gerar outra intenção.
2. A alteração e seu evento são gravados juntos em uma única conta ou dispositivo, no campo auditPending. Essa abordagem funciona no MongoDB local sem depender de transações entre coleções. O resultado é encaminhado com confirmação de maioria e journal. A fila de origem só é limpa após confirmação. Se o registro prévio foi aceito e a publicação final falhar, o resultado fica pendente na origem.
3. Logout, suspensão, revogação e expiração dispensam a gravação prévia. A proteção depende de o banco de origem aceitar a alteração. Recusas sem alteração tentam primeiro o histórico e depois a fila security_pending_v1. Se as duas gravações falharem, o aviso audit.unavailable sinaliza possível perda dessa recusa. A indisponibilidade total do banco impede confirmar mutações.
4. O servidor tenta recuperar pendências ao iniciar e a cada 60 segundos no escopo configurado. O reenvio tolera duplicação apenas se o ID e o conteúdo persistido forem idênticos. Não apagar filas manualmente. Ao observar o aviso, verificar a disponibilidade e as permissões da base, restabelecer a gravação, aguardar o ciclo e conferir as filas da unidade. Uma divergência de conteúdo exige investigação.
5. O histórico não tem rotas de edição ou exclusão e não há descarte automático. A credencial local readWrite não oferece imutabilidade contra administração direta do banco. Antes da produção, validar retenção, permissões de infraestrutura, índices, capacidade das filas e alertas. Evitar indisponibilidade prolongada, pois a fila embutida cresce com o documento.

#### Consulta empresarial

POST `/api/v1/auth/audit` usa os dois cookies e as restrições de origem das demais rotas. O servidor exige as permissões 535 e 587 de proprietário ou gestor e relê o vínculo antes da resposta. A própria leitura exige registro técnico. Não há rota de consulta técnica nesta etapa.

```json
{"limit":25,"cursor":null,"result":null}
```

O limite aceita inteiros de 1 a 100. O filtro result aceita null, success ou denied. Use data.next como cursor da próxima página até receber null. A ordenação decresce por horário e ID. O corpo recusa campos adicionais, inclusive empresa e unidade. O catálogo soma 29 ações. Os registros técnicos ficam fora da resposta empresarial.

#### Validação e retorno em laboratório

Use Node 24 e as dependências do 25. Execute npm run check, npm test e npm run test:mongodb nos bancos dedicados alpha e beta. A suíte anterior de contas isola a auditoria com adaptadores de teste. As integrações de dispositivos e auditoria usam persistência real, injeção de falhas de publicação e reconexão. Verifique também a regressão do frontend. Não use dados de produção. Para retornar à referência do 25 em laboratório, interrompa o serviço, preserve os registros, confirme a recuperação de pendências e restaure a cópia de teste correspondente à base. A versão anterior não processa as filas.

### Histórico · Commit 25 · Autorização de navegadores

O servidor exige um navegador autorizado inclusive para o primeiro login. As sessões anteriores sem geração são recusadas. A tela continua demonstrativa até o 27. A emissão inicial real depende do MFA do 26. Neste pacote, teste o fluxo completo com a suíte de integração isolada.

#### Decisões D1 a D6 aprovadas em 17/12/2026

- D1. Identificação da instalação do navegador por cookie HttpOnly e SameSite Strict com duração solicitada de 365 dias. O banco guarda o hash SHA-256 de 32 bytes aleatórios. O reconhecimento termina com a perda do cookie. O vínculo não comprova posse do hardware. Um cookie copiado pode ser reutilizado. O ambiente atual só aceita HTTP local. Exigir HTTPS e Secure antes da exposição externa.
- D2. A emissão interna devices.issue recebe o identificador do proprietário e a identidade técnica autenticada. Por padrão a emissão é negada e não existe rota pública para emitir códigos. Somente os testes injetam uma autorização técnica. O código de uso único vale 30 minutos, vinculado à empresa, unidade e proprietário. Reemissão antes da ativação invalida o anterior. A revisão do registro inicial impede ativações simultâneas.
- D3. Pendente, autorizado, suspenso, revogado e expirado. A suspensão mantém o reconhecimento, a retomada exige novo login. Revogação e expiração removem o hash. Solicitar novamente gera outra credencial. A configuração de impressoras permanece independente.
- D4. O servidor recebe o instante final em milissegundos Unix, futuro e até 30 dias. A tela poderá calcular 1, 4, 8, 12 e 24 horas, 7 dias ou uma data personalizada. O acesso vence no instante definido. A primeira verificação ou listagem posterior registra o vencimento e limpa as sessões, sem cron. O evento registra o momento da constatação e conserva o prazo original.
- D5. Suspender e revogar exigem justificativa. A mudança da geração impede reutilizar sessões antigas mesmo após retomada. A revisão condicional protege alterações concorrentes. A remoção das sessões e dos primeiros acessos daquela geração ocorre após a mudança de estado. Se a limpeza falhar, o estado do dispositivo continua prevalecendo na próxima verificação. Conferir o histórico antes de repetir a operação. A política não desfaz operações já autorizadas nem modifica o caixa.
- D6. Múltiplos dispositivos sem limite comercial. A autorização do navegador não adiciona direitos. Proprietário e gestor administram conforme o vínculo vigente e os vetos da unidade. A solicitação requer conta ativa com vínculo válido. A aprovação deve ser feita de um navegador já autorizado, após validar a identidade e o ID da solicitação por canal independente.

#### API local

Prefixo `/api/v1/auth/devices`. As mesmas restrições de origem e corpo das rotas de sessão continuam valendo. Campos adicionais são recusados. A empresa e a unidade vêm do servidor. Solicitar e ativar exigem identificação, preservam a senha provisória e nunca emitem sessão. Depois da aprovação, realizar novo login.

| Método e caminho | Campos ou condição | Resultado |
|---|---|---|
| POST /request | username, password | Credencial de navegador e ID pendente |
| POST /activate | username, password, code | Primeiro navegador autorizado |
| GET no prefixo | Sessão administrativa e navegador autorizado | Lista da unidade, último uso conforme permissão |
| POST /approve | id, name, purpose, confirm true, expiresAt inteiro ou null | Nomeação, finalidade, vínculo e aprovação |
| POST /suspend | id, reason | Suspensão e perda das sessões |
| POST /resume | id | Retomada dentro do prazo original |
| POST /revoke | id, reason, confirm true | Revogação definitiva da credencial |
| POST /history | id | Eventos com autor, data, estado e justificativa aplicável |

Para todas as operações administrativas, enviar os dois cookies. Erros 401 indicam falha de autenticação ou vínculo de navegador, 403 recusa de autorização, 404 registro ausente no escopo, 409 conflito de estado ou revisão, 422 entrada inválida e 503 indisponibilidade. Os registros de auth_devices_v1 guardam histórico por dispositivo. Não escrever informações pessoais ou credenciais nas justificativas. A auditoria central foi integrada no 26.

#### Validação e recuperação

Execute npm run check, npm test e npm run test:mongodb conforme a configuração isolada abaixo. Os testes antigos de conta usam um navegador simulado. A suíte integration/devices.test.js utiliza HTTP, cookies, políticas reais e MongoDB com dados sintéticos e aprovação técnica simulada. Verifica troca inicial, aprovação, isolamento, tentativa de trocar cookies, disputa entre login e revogação, expiração e preservação da outra sessão.

Mantenha outro navegador administrativo disponível antes de suspender ou revogar o último acesso. A recuperação após perda de todos os acessos exigirá procedimento técnico autenticado, ainda indisponível. Não editar registros manualmente. A perda do primeiro acesso durante a troca exige nova emissão de senha provisória. Para retornar à base em laboratório, interrompa o serviço e restaure juntos código e banco de teste do ponto anterior. Nunca execute a versão 0.6.0 contra sessões do 25, pois ela não valida o vínculo. Antes da produção, testar recuperação assistida, controles contra excesso de solicitações, retenção, índices e desempenho com o volume real.

### Permissões por ação, empresa e unidade

D1 a D5 e o núcleo do Commit 24 foram aprovados em 17/12/2026. O catálogo inicial em src/auth/permissions.js cobria 15 ações e recebeu 12 de dispositivos e duas de auditoria. Cada regra aponta para o ID da matriz 1.0.0. Demais ações ficam negadas. O Commit 26 acrescenta a consulta empresarial de auditoria. Os testes usam contas fictícias.

**Contrato interno.** Chame auth.authorize(token, action, resource, device) apenas no servidor. Use ação fixa por operação e recurso resolvido pelo servidor com company e unit. Para consultas por chave, auth.authorizeById(token, action, id, lookup, device) passa company, unit e id ao repositório. Filtre pelos três na consulta. O serviço confere o retorno e relê a sessão após a consulta. Nunca copie dados de autoridade, valores apurados ou classificações do corpo HTTP. Sessão inválida gera 401. Compare sempre pela igualdade estrita com 'allow'. As strings 'deny' e 'request' também são verdadeiras em condições booleanas. Recuse ambas para execução. Não exponha ao cliente a existência de registros de terceiros.

**Vínculo.** O documento da conta mantém access como lista de vínculos, um por unidade. Exemplo de vínculo fictício:

```json
{"unit":"loja","roles":["attendant"],"custom":[["order.delivery"]],"grants":[],"denials":[]}
```

owner = proprietário, manager = gestor, supervisor = gerente, reception = recepção, attendant = atendente. technicalAdmin isolado não concede acesso comercial. custom contém listas de ações delegáveis por função personalizada. grants e denials são exceções pessoais. Um veto prevalece. Conta sem access não solicita dispositivos nem exerce ações protegidas. Não há migração. Recalcule funções no servidor e grave toda alteração com revisão nova e comparação da anterior. O repositório existente já lê a conta completa. Nunca reutilize uma decisão entre operações.

**Restrições e limites.**

- D1. manager.disable é uma pré-verificação. Exige alvo gestor distinto, proprietário ativo com administração de acessos remanescente, confirmação de senha e auditoria disponível. O módulo administrativo futuro deverá apurar esses fatos e serializar alterações de responsáveis da empresa em uma única operação atômica. A revisão individual não impede disputas entre duas contas. Não habilitar inativação com esta verificação isolada.
- D2. Listas explícitas preservam poderes exclusivos. access.edit exige actor diferente, kind ordinary e grant delegável. Não habilita gestão de titulares ou acesso técnico.
- D3. request indica apenas a possibilidade de solicitar. Autorizações futuras deverão estar vinculadas à operação e valores e ser consumidas uma vez. A confirmação da interface nunca substitui os direitos do operador.
- D4. Para recepção, aplique a mesma ação às telas, consultas e exportações equivalentes. Sem blind falso ou firstCount verdadeiro, bloqueie totais, salvo proprietário ou gestor. A permissão de exportar jamais substitui a autorização sobre os dados.
- D5. delivery.fee exige cents inteiro não negativo e reason. Zero passa também por delivery.free. Calcular no servidor o valor final. Não há emissão de gratuidade neste núcleo.

Antes de qualquer escrita futura, revalide o vínculo e as condições do recurso na própria transação. Em erro de leitura, recuse a operação. Para incluir uma ação, associe o ID da matriz, limite a delegação, trate condições específicas e teste casos positivos, negativos e concorrentes.

### Senhas e primeiro acesso

Base de referência 976806a. Conferir a árvore antes de aplicar os nove arquivos na raiz. Preservar alterações locais. Nenhuma exclusão, nova dependência ou migração. Validar apenas em ambiente isolado. A tela demonstrativa não chama esta API.

**Emissão interna.** Para uma conta já existente, ativa e vinculada à unidade, issueTemporary(name, principal) gera uma senha aleatória individual com 144 bits aleatórios. Entregar por canal privado apenas uma vez. O método devolve a senha e expiresAt somente após gravação confirmada. Uma reemissão substitui a anterior e revoga todas as sessões e autorizações de troca da conta naquela empresa. Preserva bloqueios em andamento. O acesso de outras empresas e o caixa compartilhado permanecem independentes.

A aplicação padrão nega a emissão. Não existe rota administrativa. O adaptador confiável authorizeReset deve validar o operador no servidor e devolver actor opaco, role igual a technicalAdmin, mfa verdadeiro, company, unit, name do destinatário e expiresAt em milissegundos. Nunca repassar informações de autorização recebidas do navegador. Apenas os testes simulam essa autorização. O núcleo do 24 não substitui o MFA técnico previsto no 26. O gerenciador de contas ainda não faz parte desta versão.

**Primeiro acesso.** A provisória vence em 24 horas. O primeiro login correto consome a senha e emite um cookie restrito. A resposta traz mustChangePassword, expiresAt e serverTime. A autorização dura até 30 minutos, limitada ao vencimento original. Não permite consultar sessão nem registrar atividade. A confirmação inválida permite corrigir os campos dentro desse prazo. Cancelar por logout, perder o cookie ou deixar o prazo vencer exige nova emissão técnica. Tratar a perda da resposta de emissão como motivo para reemitir. Não recuperar a senha no banco.

**Troca.** A nova senha deve ter de 8 a 128 pontos de código Unicode, um dígito de 0 a 9 e um sinal de pontuação ou símbolo. Preservar espaços e comparar a confirmação integralmente. A nova senha deve diferir da credencial apresentada. A troca pessoal exige a senha atual e compartilha o limite de tentativas do login. As duas modalidades encerram as sessões anteriores e abrem uma nova sessão para o dispositivo que concluiu a troca.

**Persistência.** A mesma revisão protege temporary, firstGrant e sessions. A troca condicional do documento impede uso duplo. Apenas os resumos são gravados. firstGrant.previous guarda a derivação da provisória para impedir sua reutilização na troca. Os campos temporários vencidos ficam inertes até reemissão ou revogação. Contas antigas com passwordHash continuam válidas. Não executar versões diferentes do backend simultaneamente.

### Autenticação do Commit 23

Para repetir a validação, use a instalação de teste das seções 1 a 3. As dependências permanecem iguais. Com node_modules compatível, não é preciso reinstalar. Execute `npm run check`, `npm test` e `npm run test:mongodb` em backend. O último comando exige o registro das empresas fictícias alpha e beta e a instância dedicada na porta 27018. Espere 114 testes padrão e 2 de integração. Não use bancos de produção.

**Inicialização local.** As sondas continuam independentes. Sem as duas variáveis abaixo, as rotas de autenticação respondem 503. Configuração parcial ou empresa não registrada interrompe o início do servidor. A suíte cria seus próprios contextos e contas aleatórias temporárias. Nenhuma conta demonstrativa do frontend é importada. Para iniciar manualmente o serviço de uma empresa já configurada no registro, use na sessão do PowerShell:

```powershell
$env:FOODMANAGER_AUTH_COMPANY = "alpha"
$env:FOODMANAGER_AUTH_UNIT = "loja"
npm start
```

Para beta, use outro processo com empresa beta e outra porta, como 3002. O servidor escolhe empresa e unidade. O navegador não escolhe banco. A conexão é restrita ao loopback. Não use esse HTTP local em rede ou produção. Antes de disponibilizar externamente, validar HTTPS, cookie Secure, origens, limites de tráfego, permissões, MFA técnico e auditoria persistente. Não há cadastro por HTTP. O teste integration/auth.test.js mostra o ciclo completo de uma conta temporária, removida no fim. Em caso de interrupção, verifique o identificador de teste antes de qualquer limpeza.

#### Contrato de sessão

Prefixo `/api/v1/auth`. POST exige Origin HTTP da mesma origem e porta. GET e POST recusam parâmetros na URL. O cookie de sessão HttpOnly, SameSite Strict, sem Max-Age, tem nome por porta e caminho /api/v1. Sair explicitamente antes de trocar o operador, pois o navegador pode restaurar cookies ao reabrir. As portas locais não constituem uma fronteira de segurança entre aplicações.

| Método e rota | Entrada | Resultado |
|---|---|---|
| POST /login | JSON com apenas username e password | 200 e cookie novo |
| POST /password/first | Cookie restrito, newPassword e confirmation | 200 e nova sessão |
| POST /password/change | Cookie de sessão, currentPassword, newPassword e confirmation | 200 e nova sessão |
| GET /session | Cookie, sem corpo | 200 sem renovar o prazo |
| POST /activity | Cookie, sem corpo | 200 e renovação por atividade efetiva |
| POST /logout | Cookie, sem corpo | 204, revogação individual e remoção do cookie |

As respostas 200 de sessão normal trazem em data o usuário, empresa, unidade e os horários serverTime, expiresAt e warnAt em milissegundos Unix. A integração futura deve avisar em warnAt, dois minutos antes do primeiro limite, e sinalizar atividade somente após interação real. A tela continua demonstrativa até o Commit 27. Consultas automáticas não renovam o acesso. Inatividade de 30 minutos ou duração total de 12 horas expiram a sessão. Encerrar o login não altera o caixa.

**Tentativas.** A sexta senha incorreta em uma janela móvel de 15 minutos bloqueia novas entradas por 15 minutos a partir dessa falha. Tentativas durante o bloqueio não ampliam o prazo. Sucesso zera o contador. O bloqueio não encerra sessões já válidas. Usuário inexistente, senha incorreta, conta inativa e bloqueio retornam o mesmo 401. Serviço sem banco responde 503. Até oito verificações de senha simultâneas por processo limitam o uso local de memória. O limite de concorrência não substitui a proteção de rede em produção.

#### Manutenção e recuperação

- src/auth/password.js deriva a senha por scrypt com sal individual. O identificador aleatório de sessão fica no cookie e apenas seu resumo SHA-256 é gravado.
- src/auth/repository.js guarda as sessões e tentativas no documento empresarial auth_accounts_v1. A revisão é trocada em escrita condicional para impedir que ações concorrentes restaurem sessões revogadas ou percam falhas. A conta usa o nome em minúsculas sem espaços nas pontas como _id e um identificador interno actor para os eventos. Não reutilizar nomes sem avaliar o histórico. Sessões vencidas são recusadas imediatamente e removidas na próxima entrada bem-sucedida. Avaliar índices, retenção e volume antes da produção.
- src/auth/service.js valida empresa, unidade, conta ativa e vínculo. revoke admite inactive, membership e all. O caminho antigo de substituição direta de hash foi desativado. Eventos de acesso vão para a saída estruturada sem senha, cookie ou hash.
- src/auth/routes.js aplica o contexto, valida campos e controla o cookie. Não registrar corpos HTTP. Para diagnosticar, conferir health, ready, contexto e resultados das suítes. Não enviar .env ou registros com segredos.
- Para reverter, interrompa o serviço e preserve alterações locais. Restaure as seis versões anteriores de README.md, package.json, package-lock.json, src/auth/service.js, tests/auth.test.js e integration/auth.test.js. Retire apenas os três arquivos novos deste pacote, src/auth/permissions.js, src/auth/authorization.js e tests/authorization.test.js. Repita os testes do 23. Não restaure dados nem sessões.

### 1. Pré-requisitos e instalação

- Aplicar somente o ZIP incremental na raiz do FoodManager após verificar branch, HEAD e alterações locais. Referência informada para 23 em main, 976806a.
- Não sobrescrever o arquivo .env real nem copiar segredos para documentação, chat ou Git.
- Não conectar, alterar ou reutilizar o banco, cluster, porta ou credenciais do DanceManager.
- Instalar dependências conforme lockfile:

```powershell
cd C:\Projetos\FoodManager\backend
node -v
npm -v
npm ci
npm run check
npm test
npm audit --omit=dev
```

Resultado esperado: 23 arquivos JS verificados, 114 testes padrão aprovados (105 anteriores e 9 novos). O teste real MongoDB é separado e obrigatório para aceite do isolamento.

### 2. Ambiente local MongoDB exclusivamente de teste

**Para quem já validou o Commit 20** — preserve o ambiente de teste existente. Pule o provisionamento e siga para a seção 3 após conferir que a instância é a de teste dedicada. Os passos de criação abaixo são exclusivos de uma instalação nova.

Use MongoDB Community e mongosh instalados em sua máquina, compatíveis com o driver. Se não estiverem disponíveis, interrompa esta etapa e informe; não contrate serviço nem use Atlas/produção existentes. A aplicação só se conecta ao IPv4 loopback 127.0.0.1, porta 27018, em conexão direta. Este limite é intencional e provisório, não é configuração de produção.

Antes de iniciar, confirme que a porta 27018 não está em uso e que a pasta abaixo não existe; se existir, NÃO reaproveite seus dados. Use uma pasta nova e vazia dedicada ao teste. Em um PowerShell exclusivo:

```powershell
New-Item -ItemType Directory -Path C:\Projetos\FoodManager-Mongo-Test
mongod --dbpath C:\Projetos\FoodManager-Mongo-Test --bind_ip 127.0.0.1 --port 27018 --auth
```

Mantenha o terminal aberto. Em outro PowerShell, somente para o primeiro provisionamento de uma instância nova:

```powershell
mongosh --host 127.0.0.1 --port 27018
```

No shell do MongoDB:

```javascript
use admin
db.createUser({user:"foodmanager_test_admin",pwd:passwordPrompt(),roles:[{role:"userAdminAnyDatabase",db:"admin"}]})
exit
```

A exceção localhost permite criar o primeiro usuário somente se a instância ainda não tiver usuários/roles. Esse administrador é exclusivo de provisionamento, jamais usado pelo backend. Reconecte usando a senha no prompt:

```powershell
mongosh --host 127.0.0.1 --port 27018 --authenticationDatabase admin --username foodmanager_test_admin --password
```

No shell, crie duas credenciais distintas, cada qual com permissão readWrite somente no próprio banco:

```javascript
use foodmanager_test_alpha
db.createUser({user:"fm_alpha",pwd:passwordPrompt(),roles:[{role:"readWrite",db:"foodmanager_test_alpha"}]})
use foodmanager_test_beta
db.createUser({user:"fm_beta",pwd:passwordPrompt(),roles:[{role:"readWrite",db:"foodmanager_test_beta"}]})
exit
```

Escolha senhas distintas para os dois usuários e o administrador. Não envie as senhas. Em backend/.env local, mantenha NODE_ENV=development, HOST=127.0.0.1 e PORT=3001 e acrescente uma linha de registro, com valores fictícios abaixo substituídos localmente (usar JSON válido; aspas e barras em senhas devem ser escapadas conforme JSON):

Consulte a tabela de variáveis no início deste guia. O registro admite de zero a oito empresas, IDs simples, nomes de usuário e senhas distintos, bancos derivados somente de IDs registrados com prefixo foodmanager_test_. O ambiente é local e sintético; configuração de produção requer outro escopo. Não imprimir o registro no terminal ou logs.

### 3. Validar isolamento real

```powershell
npm run test:mongodb
```

O teste requer exatamente alpha e beta. Cada credencial precisa ter apenas readWrite no seu banco. Ele verifica readiness, escrita/leitura própria, leitura e tentativa de atualização cruzadas negadas pelo MongoDB (código 13). A suíte executa duas provas. Cada prova insere um registro sintético com identificador aleatório em cada banco e remove somente seus próprios registros no encerramento. Não apaga bancos ou coleções. Se falhar, enviar mensagem sanitizada (sem URI, senha ou .env); não alterar permissões para liberar acesso cruzado.

```powershell
npm start
```

Em outro terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:3001/api/v1/health | ConvertTo-Json
Invoke-RestMethod http://127.0.0.1:3001/api/v1/ready | ConvertTo-Json
```

- Health: HTTP 200, vitalidade, não depende do banco.
- Ready: HTTP 200 e status ready somente se todos os bancos registrados responderem ao ping. HTTP 503 e status unavailable sem cadastro, com banco indisponível ou erro. Ping não prova privilégios; exige teste real de autorização separado.
- Nenhuma rota aceita ID de empresa para operar banco. O gerenciador é interno; a futura camada de autorização deve entregar a identidade empresarial confiável. Nenhuma seleção por cabeçalho ou query.
- Ctrl+C encerra backend e fecha conexões; depois, encerre exclusivamente a instância de teste iniciada manualmente. Não encerrar processos desconhecidos.

### 4. Validação frontend e Git

Após parar backend, executar npm test, npm run lint e npm run build em frontend. Sem alteração do frontend. Na raiz, conferir git status --short, git log -1 --oneline, git diff --stat, revisar apenas arquivos previstos no manifesto e excluir .env e ZIPs locais do staging. Não usar git add . e não publicar sem autorização. Mensagem proposta:
feat(auth): valida permissões por ação, empresa e unidade

Após aprovação local e confirmação do commit, atualizar roadmap, changelog e status. Não promover software para 1.0.0; não iniciar Commit 25 automaticamente.

### 5. Manutenção

- src/core/tenancy/registry.js: registro local validado e imutável, sem origem HTTP.
- src/core/database/connections.js: pool por empresa, autenticação restrita, falha segura e encerramento.
- src/app.js: readiness separada de health, sem detalhes internos.
- src/index.js: ciclo do servidor e conexões.
- tests/database.test.js: unidades com clientes simulados; não comprova autorização do MongoDB.
- integration/mongodb.test.js: prova com driver e MongoDB reais, opt-in.
- Acesso de produção, TLS, provisionamento automatizado, cofre de segredos, limites por operação, replicação, backup, recuperação, permissões detalhadas por unidade e observabilidade são pendências futuras; não devem ser inferidos como implementados.

Referências oficiais:
- https://www.mongodb.com/docs/drivers/node/current/connect/connection-options/
- https://www.mongodb.com/docs/manual/core/localhost-exception/
- https://www.mongodb.com/docs/drivers/node/current/reference/release-notes/

---

### 6. Contrato HTTP do Commit 21

O servidor continua restrito a loopback. As únicas rotas publicadas são as sondas GET e HEAD da seção 3. Seus corpos permanecem inalterados. O identificador UUID gerado a cada tentativa é devolvido em X-Request-Id. Em caso de falha, informar somente horário, identificador e status.

**Política local.** O navegador deve usar a mesma origem HTTP (127.0.0.1 ou localhost, nome e porta iguais aos da requisição local). Origin externo ou nulo recebe 403. Requisições sem esse cabeçalho continuam permitidas. Nenhuma permissão CORS é anunciada. O frontend em outra porta exigirá integração explícita. Isso não autentica o solicitante. Mantêm-se cache desativado, bloqueio de enquadramento, de detecção de tipo e de envio de referência. Os limites valem para requisições que chegam ao Express.

**Rotas de negócio futuras.** Registrar antes de notFound. Usar requireIdempotencyKey nas operações que precisam de repetição segura, validateBody com uma função síncrona por campo obrigatório e sendData com um DTO público. Exemplo de corpo de sucesso em 201, apenas para ilustrar o contrato:

```json
{"success":true,"data":{"orderNumber":125}}
```

Enviar application/json sem compressão até 65.536 bytes inclusive. GET, HEAD e OPTIONS devem vir sem corpo. Cada verificador deve retornar true e validar também campos aninhados. O congelamento de res.locals.input é superficial. Recusar campos extras ou ausentes. Nunca usar empresa, unidade ou permissões provenientes do corpo como fonte de autorização. Rotas futuras devem receber o contexto autenticado no servidor.

Erros seguem application/problem+json com type, title e status. Use HttpProblem para 400 (sintaxe, corpo obrigatório ou chave), 401 (autenticação), 403 (acesso), 404 (rota), 409 (conflito), 413 (limite), 415 (formato), 422 (campos) e 503 (indisponibilidade). Falhas imprevistas recebem 500 genérico. A sonda ready mantém o corpo histórico em 503.

**Diagnóstico.** O encerramento da resposta gera uma linha JSON com timestamp UTC, requestId, método, operação cadastrada, status, desfecho e duração em ms. Interrupção recebe status nulo. Para adicionar operação, cadastrar o modelo fixo da rota em policy.js. Nunca registrar URL livre, consulta, cabeçalhos, corpo ou exceção. O log de console não substitui auditoria persistente.

### 7. Idempotência e eventos — contrato para implementação futura

1. Gerar uma chave aleatória por intenção comercial e reutilizá-la nas tentativas da mesma operação. O middleware valida apenas o formato de Idempotency-Key (16 a 128 letras ASCII, dígitos, hífen ou sublinhado). requestId muda a cada tentativa.
2. Após autenticar e autorizar, reservar chave por empresa, unidade, ator e operação com índice único no banco empresarial. Associar resumo canônico dos dados validados e versão do contrato. Mesma chave com dados divergentes gera 409. Para operação em andamento, retornar conflito temporário e permitir nova consulta. Para operação concluída, revalidar acesso e devolver o resultado original.
3. Gravar mudança comercial, resultado e intenções pendentes de forma atômica. Evento mínimo inclui eventId, versão, empresa, unidade, tipo, recurso, instante UTC, correlação, estado e tentativas. Usar documento único quando couber ou transação em topologia compatível. A instância standalone local não comprova transações multidocumento.
4. Antes de liberar o pedido no 36, garantir intenção de impressão durável. Consumidor registra tentativas por evento e destino. Resultado físico incerto exige conferência antes de reimprimir. Antes ou junto do 50, conciliar a aprovação de caixa com lançamento único por evento de origem, valor em centavos e moeda. Não criar lançamento definitivo apenas por receber pedido.
5. Homologar concorrência, repetição após queda, conflito de conteúdo, segregação, recuperação de fila e conciliação de efeitos. Definir retenção antes da implantação. Nenhuma fila, gravação comercial, cobrança ou impressão foi ativada aqui.

### 8. Aplicação e recuperação

O pacote contém cinco alterações (README.md, package.json, package-lock.json, src/app.js e src/core/http/problem.js) e três adições (src/core/http/contract.js, src/core/http/policy.js e tests/policy.test.js), todas sob backend/. Sem exclusões. Antes de extrair, verificar HEAD, preservar alterações locais e guardar cópia dos cinco originais. Se houver conflito, comparar antes de aplicar. Para reverter antes do commit, parar o servidor, recuperar os cinco originais e retirar apenas os três novos, preservando edições posteriores. Após o commit, revisar a reversão pelo hash real. Repetir check e testes da base 0.2.0 (53 testes). Não alterar .env ou bancos.

### Histórico: instruções do Commit 19 (superadas pela configuração acima)

Versão inicial do pacote backend 0.1.0. Entrega parcial, pendente de instalação, lockfile e testes de integração reais. Não é versão de produção. O frontend continua independente, com dados demonstrativos. Não há banco, autenticação, CORS, parser de payload comercial, auditoria completa ou integração de impressão nesta etapa.

### Autenticação do Commit 22.2

Para repetir a validação, use a instalação de teste das seções 1 a 3. As dependências permanecem iguais. Com node_modules compatível, não é preciso reinstalar. Execute `npm run check`, `npm test` e `npm run test:mongodb` em backend. O último comando exige o registro das empresas fictícias alpha e beta e a instância dedicada na porta 27018. Espere 95 testes padrão e 2 de integração. Não use bancos de produção.

**Inicialização local.** As sondas continuam independentes. Sem as duas variáveis abaixo, as rotas de autenticação respondem 503. Configuração parcial ou empresa não registrada interrompe o início do servidor. A suíte cria seus próprios contextos e contas aleatórias temporárias. Nenhuma conta demonstrativa do frontend é importada. Para iniciar manualmente o serviço de uma empresa já configurada no registro, use na sessão do PowerShell:

```powershell
$env:FOODMANAGER_AUTH_COMPANY = "alpha"
$env:FOODMANAGER_AUTH_UNIT = "loja"
npm start
```

Para beta, use outro processo com empresa beta e outra porta, como 3002. O servidor escolhe empresa e unidade. O navegador não escolhe banco. A conexão é restrita ao loopback. Não use esse HTTP local em rede ou produção. Antes de disponibilizar externamente, validar HTTPS, cookie Secure, origens, limites de tráfego, permissões, MFA técnico e auditoria persistente. Não há cadastro por HTTP. O teste integration/auth.test.js mostra o ciclo completo de uma conta temporária, removida no fim. Em caso de interrupção, verifique o identificador de teste antes de qualquer limpeza.

#### Contrato de sessão

Prefixo `/api/v1/auth`. POST exige Origin HTTP da mesma origem e porta. GET e POST recusam parâmetros na URL. O cookie de sessão HttpOnly, SameSite Strict, sem Max-Age, tem nome por porta e caminho /api/v1. Sair explicitamente antes de trocar o operador, pois o navegador pode restaurar cookies ao reabrir. As portas locais não constituem uma fronteira de segurança entre aplicações.

| Método e rota | Entrada | Resultado |
|---|---|---|
| POST /login | JSON com apenas username e password | 200 e cookie novo |
| GET /session | Cookie, sem corpo | 200 sem renovar o prazo |
| POST /activity | Cookie, sem corpo | 200 e renovação por atividade efetiva |
| POST /logout | Cookie, sem corpo | 204, revogação individual e remoção do cookie |

As respostas 200 trazem em data o usuário, empresa, unidade e os horários serverTime, expiresAt e warnAt em milissegundos Unix. A integração futura deve avisar em warnAt, dois minutos antes do primeiro limite, e sinalizar atividade somente após interação real. A tela continua demonstrativa até o Commit 27. Consultas automáticas não renovam o acesso. Inatividade de 30 minutos ou duração total de 12 horas expiram a sessão. Encerrar o login não altera o caixa.

**Tentativas.** A sexta senha incorreta em uma janela móvel de 15 minutos bloqueia novas entradas por 15 minutos a partir dessa falha. Tentativas durante o bloqueio não ampliam o prazo. Sucesso zera o contador. O bloqueio não encerra sessões já válidas. Usuário inexistente, senha incorreta, conta inativa e bloqueio retornam o mesmo 401. Serviço sem banco responde 503. Até oito verificações de senha simultâneas por processo limitam o uso local de memória. O limite de concorrência não substitui a proteção de rede em produção.

#### Manutenção e recuperação

- src/auth/password.js deriva a senha por scrypt com sal individual. O identificador aleatório de sessão fica no cookie e apenas seu resumo SHA-256 é gravado.
- src/auth/repository.js guarda as sessões e tentativas no documento empresarial auth_accounts_v1. A revisão é trocada em escrita condicional para impedir que ações concorrentes restaurem sessões revogadas ou percam falhas. A conta usa o nome em minúsculas sem espaços nas pontas como _id e um identificador interno actor para os eventos. Não reutilizar nomes sem avaliar o histórico. Sessões vencidas são recusadas imediatamente e removidas na próxima entrada bem-sucedida. Avaliar índices, retenção e volume antes da produção.
- src/auth/service.js valida empresa, unidade, conta ativa e vínculo. A função interna revoke invalida todas as sessões da conta empresarial ao inativar, remover vínculo ou substituir o hash de senha. Usar essa função nas futuras rotinas administrativas. O fluxo público de redefinição e senhas provisórias pertence ao 23. Eventos de acesso vão para a saída estruturada sem senha, cookie ou hash.
- src/auth/routes.js aplica o contexto, valida campos e controla o cookie. Não registrar corpos HTTP. Para diagnosticar, conferir health, ready, contexto e resultados das suítes. Não enviar .env ou registros com segredos.
- Para voltar à base anterior, interromper apenas este backend, preservar o trabalho local e restaurar a cópia anterior dos seis arquivos modificados. Retirar da cópia de execução apenas os seis arquivos novos desta entrega. Preservar o banco e o ambiente. Antes de reativar esta versão, revogar as sessões antigas ou aguardar o limite absoluto desde a última entrada. Nenhuma migração faz parte do pacote.

### 1. Pré-requisitos

Node 24 LTS é a referência aprovada. O package.json admite também a série 26 (ambiente do responsável, compatibilidade a verificar); os testes unitários isolados desta entrega executaram em Node 22.16.0, fora das séries-alvo. npm 10.9.2 no ambiente de testes; npm 11.20.0 informado localmente. Express 5.3.0 fixado como única dependência direta (referência pública: https://www.npmjs.com/package/express/v/5.3.0). Não atualizar o frontend, instalar dependências globalmente ou trocar Node automaticamente.

### 2. Instalação Windows/PowerShell

Extrair o ZIP na raiz `C:\Projetos\FoodManager`, após conferir se não há backend existente ou alterações documentais locais a preservar. O arquivo `.env` é opcional; somente criar se não existir. O modelo não tem credenciais. As variáveis do processo prevalecem sobre `.env`.

```powershell
cd C:\Projetos\FoodManager\backend
node -v
npm -v
npm install
```

A instalação deve gerar `package-lock.json`. O registro npm não estava acessível no ambiente da entrega (EAI_AGAIN); o lockfile não foi fabricado. Se a instalação falhar, parar e enviar a saída, sem `npm audit fix --force`, sem desativar TLS e sem alterar versões. Depois de gerar e revisar o lockfile, usar `npm ci` nas instalações seguintes. Se `npm install` terminar com êxito:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run check
npm test
npm audit --omit=dev
npm start
```

`check` é sintaxe, não ESLint. `test:unit` executa 24 testes sem Express; `test:http` executa 8 testes com Express real. A suíte completa deve obter 32 aprovados, sem falhas. Auditoria de dependências e instalação precisam ocorrer localmente. Se houver falha, não registrar o commit antes de corrigir ou aprovar uma exceção. Não há etapa de build do backend JS nesta entrega. `npm run dev` usa watch nativo para desenvolvimento.

### 3. Verificação de funcionamento

Com o servidor ativo, em outro PowerShell:

```powershell
Invoke-RestMethod http://127.0.0.1:3001/api/v1/health | ConvertTo-Json
```

Resposta esperada HTTP 200:

```json
{"status":"ok","service":"foodmanager-backend"}
```

Abrir http://127.0.0.1:3001/api/v1/health no navegador é outra opção. Uma rota inexistente deve retornar HTTP 404 e `application/problem+json`; a resposta não revela URL fornecida ou pilha. A rota health verifica somente vitalidade do processo HTTP, não banco nem prontidão de operação. Para encerrar, usar Ctrl+C no terminal do servidor. Se a porta estiver ocupada, escolher outra porta válida em `.env` (ex.: 3002) e testar nela; nunca matar outro processo sem verificar.

### 4. Decisões locais e estrutura

- `src/config/environment.js`: configuração imutável, porta 1–65535, ambiente development/test, endereço IPv4 loopback 127.0.0.1. Recusa explicitamente produção, rede pública e dados inválidos; essas restrições são temporárias até a fundação de segurança aprovada.
- `src/core/http/problem.js`: erros 404/500 genéricos, Problem Details; quando headers enviados, delega ao Express. Logging estruturado, validação de payload, autenticação e demais controles ficam para commits posteriores.
- `src/app.js`: compõe aplicação sem socket, rota `/api/v1/health`, cache desabilitado, sem X-Powered-By, roteamento sensível a maiúsculas e barra final, trust proxy desativado.
- `src/index.js`: servidor HTTP local; limites de tempo e tratamento de porta ocupada; tenta encerramento gracioso em SIGINT/SIGTERM. Encerramento e start ainda precisam de teste local real.
- `tests/`: unitários e integração HTTP com Express. Sem mocks de Express para integração. Sem banco ou dados de cliente.
- `.gitignore`: exclui `.env`, dependências e artefatos locais. `package.json`: JS ESM, Express 5.3.0, scripts; lockfile pendente. Não criar pastas vazias.

### 5. Registro, regressão e próximo passo

Depois de validar backend, parar servidor e executar `npm test`, `npm run lint`, `npm run build` dentro de `frontend/`. Retornar à raiz, verificar `git status --short`, `git diff --cached --name-status` e enviar evidências. Não usar `git add .`: os ZIPs locais anteriores estão fora do escopo. Selecionar somente caminhos listados no manifesto e `backend/package-lock.json` gerado localmente; conferir staged antes de commitar. Não publicar. Mensagem prevista: `feat: implementa a estrutura inicial do backend do FoodManager`. Commit 20 exige aprovação independente e plano MongoDB/isolamento; não conectar produção.

</details>


## 31.1 — Fundação de Produtos (desenvolvimento; 21/12/2026)

Produto 0.19.1. Usar somente o registro local e as bases sintéticas `foodmanager_test_alpha` e `foodmanager_test_beta`. O frontend normal permanece com página reservada; `lab:qa:products` mantém a prévia em memória. Não importar cardápio real.

| Rota | Corpo JSON | Autorização e comportamento |
|---|---|---|
| `GET /api/v1/products` | Sem corpo ou query | `product.read`; retorna revisão da unidade, produtos, categorias/recheios e direitos efetivos. Ordenado por código; filtros da interface no 31.2. |
| `POST /api/v1/products` | `{revision,value}` | Leitura administrativa + 127 e 139; cria código/UUID no servidor; 201. |
| `PATCH /api/v1/products/:id` | `{revision,value}` | Leitura administrativa e 128 para detalhes e/ou 133 para classificação, conforme campos alterados; origem local exata obrigatória. |
| `POST /api/v1/products/:id/status` | `{revision,active}` | 135 para inativar, 136 para reativar; preserva código e histórico. |
| `POST /api/v1/products/fillings` | `{revision,id,value:{name,active}}` | 132; `id:null` cria, UUID existente edita; bloqueia inativação com produto ativo. |

Exemplo de `value` de criação (UUIDs ilustrativos, substituir pelos IDs ativos da unidade de teste):

```json
{
  "name": "Pastel QA",
  "description": "Exemplo fictício",
  "categoryId": "00000000-0000-4000-8000-000000000001",
  "subcategoryId": null,
  "fillingId": null,
  "kind": "prepared",
  "beverage": null,
  "priceCents": 1400
}
```

Na edição, enviar os mesmos campos cadastrais sem `priceCents`. Tipos: `prepared` (recheio opcional), `beverage` (sem recheio; exige `beverage:{brand,flavor,volume}`), `other` (sem recheio/dados de bebida). Unidade de venda inicial `unit`, definida no servidor. A revisão externa é a revisão compartilhada de `catalogs_v1`; não usar a revisão individual do produto como substituto. Categorias vêm da API existente. Nenhuma rota DELETE. Não aceitar código, identidade, escopo, preço na edição, autor ou disponibilidade no corpo.

A sequência de `product_sequences_v1` é atômica por empresa/laboratório. Pode haver lacunas em conflitos/falhas; não reutilizar números. Índice parcial de unicidade em eventos de criação do `catalogs_v1`. Preservar contador e eventos no backup; não executar backend antigo em paralelo com novo backend. O estado técnico `pending` não permite inferir disponibilidade de venda; a política definitiva é 32.2. Não há alteração de preço (32.1), cardápio operacional ou direito 152 (32.2), acréscimos (31.3), nem alteração do catálogo de ações delegáveis. `product.read` é direito interno de leitura administrativa (proprietário/gestor, com veto). Não confundir com consulta operacional.

Executar `npm run test:products`, `npm run check`, `npm run test:products:mongodb` (exige build normal do frontend, driver e MongoDB de testes configurado). As suítes gerais `npm test` e `npm run test:mongodb` também incorporam os novos arquivos. Em 409, reler a revisão; em falha após escrita, consultar antes de repetir, nunca reenviar automaticamente. Não alterar arquivos de configuração/segredos.
