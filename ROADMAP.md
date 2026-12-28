<!-- ERP COMPANY — FOODMANAGER
@file ROADMAP.md
@module Documentation
@layer Documentation
@description EN: Complete implementation and maintenance roadmap / PT: Roadmap permanente — FoodManager
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-28
@modifiedBy Matheus Rodrigues
@version 1.0.60
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-28 | 1.0.60 | Matheus Rodrigues | FEAT | Controlled independent native proof / Prova nativa independente controlada
@history 2026-12-28 | 1.0.59 | Matheus Rodrigues | FEAT | Simulated independent dispatch / Despacho independente simulado
@history 2026-12-28 | 1.0.58 | Matheus Rodrigues | FEAT | Agent read-only foundation and history recovery / Base de leitura do agente e recuperação histórica
@history 2026-12-28 | 1.0.57 | Matheus Rodrigues | FIX | Kitchen receipt typography / Tipografia da via de produção
@history 2026-12-28 | 1.0.56 | Matheus Rodrigues | TEST | Controlled physical lab / Laboratório físico controlado
@history 2026-12-28 | 1.0.55 | Matheus Rodrigues | FEAT | Integrated print simulation / Simulação de impressão integrada
@history 2026-12-28 | 1.0.54 | Matheus Rodrigues | FEAT | Native transport candidate / Candidata transporte nativo
@history 2026-12-28 | 1.0.53 | Matheus Rodrigues | FEAT | Dispatch-blocked reconciliation / Conciliação com envio bloqueado
-->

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

Histórico deslocado do cabeçalho de `ROADMAP.md` (preservado):

- @history 2026-12-28 | 1.0.52 | Matheus Rodrigues | FIX | Protected lab PKI / PKI de laboratório protegida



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


## 37.4 — Backend financeiro

**27/12/2026 — 37.4 — candidata de backend financeiro, FoodManager 0.21.0.** Autorização expressa de Matheus Rodrigues. Base relatada: `a0e7aad0543db5ebf5a04e878a445c0b35ea0a86`, árvore limpa, referências remotas locais alinhadas (sem consulta remota). Reconstrução dos 395 caminhos por pacotes e hashes; reconstituição das duas correções locais de seletores Playwright. Preflight local obrigatório. A 37.3 foi aplicada, aprovada visualmente e commitada pelo responsável: 19 testes de modelo + 1 React/Playwright, build 609 ms; erros de localização de Maquininha e Produto corrigidos antes do aceite.

- Operações financeiras atômicas no documento `orders_v1`, com CAS da revisão, histórico e recibo idempotente no mesmo write; auditoria persistente recuperável. Valores em centavos calculados no servidor. Correção acrescenta evento sem substituir recebimento original. Devolução apenas registra operação externa já realizada e confirmada; não faz Pix nem estorno em adquirente. Modalidades e maquininhas vêm dos catálogos reais da unidade, sem defaults fictícios.
- Recepção: regra 54 substituída parcialmente conforme aprovação de 27/12/2026; corrigir classificação com caixa aberto, motivo, mesmo valor, registro anterior preservado. Direitos Pix e misto independentes. Proprietário e gestor mantêm direitos exclusivos de estorno, cortesia, descontos sem teto adicional e cancelamentos de pedidos pagos/prontos; gerente sem limite de desconto configurado continua bloqueado. Sem concessão implícita de direitos críticos.
- Edição usa comandos do carrinho em cópia isolada dos lotes do pedido; não altera rascunhos, conserva preços históricos e recebe novos preços do catálogo. Acréscimos e personalização de parte das unidades suportados no domínio; interface de divisão de unidades fica pendente. Motivo, estados financeiros e histórico preservados. Intenções de alteração/cancelamento não imprimem fisicamente. Cancelado com devolução pendente continua ativo; cancelado regularizado tem saldo zero e deve ser exibido como regularizado na futura integração, não como venda paga.
- Caixa: prévia de recebimentos por meio/equipamento, líquida de devoluções, com um pedido contado uma vez. Limite preventivo de 1.000 pedidos por consulta desta prévia; falhar sem total parcial acima do limite. Não é snapshot de fechamento, nem liquidação bancária. Fechamento concorrente com confirmação/recebimento, ajustes pós-fechamento e conciliação são requisitos futuros obrigatórios. Nenhuma integração financeira real nem operação comercial foi habilitada.
- QA de engenharia: Node 22.16.0 (projeto suporta 24/26), `npm run test:payments` 95/95, sendo 14 cenários novos e 81 regressões, com dublê de contrato Mongo nos testes de Pedidos. `npm run test:payments:mongodb` preparado para duas suítes/cenários HTTP, mas execução local interrompida antes dos casos por ausência de `mongodb`. Validação no Windows obrigatória antes de commit. Sem build React novo: frontend intacto. Sem alteração de versão ou dependências. Não implica homologação em produção.
- Próximos passos: aplicar, executar QA, confirmar commit 37.4; autorizar 37.5 para adaptar React, sincronização, rótulos financeiros, configuração de métodos e terminais, comunicação, recuperação de confirmação e integração Caixa. Registrar evidências da 36.3 ainda pendentes e validar tablet HTTPS. Meta: 100% do escopo principal, melhorias complementares podem ser adiadas; demonstração 04/01/2027 não equivale a produção.


## 37.3 — Consolidação do laboratório visual e edição de itens

**27/12/2026 · FoodManager 0.21.0.** Matheus Rodrigues aprovou preferências iniciais por dispositivo e a edição completa dentro de Pedidos. O laboratório visual abre o PDV diretamente, com Central de Pedidos e Pagamentos disponíveis, sem fragmento obrigatório na URL. Os cenários legados são reservados às regressões automatizadas; o laboratório persistente 36.3 não é modificado. Computador: Salão e Viagem selecionados; tablet: Delivery. Seleção múltipla reversível, contadores e avisos simulados conforme seleção, restauração do padrão do perfil e preservação ao redimensionar. Preferência de visualização, não permissão; o cadastro administrativo definitivo de dispositivos foi adiado. No laboratório, o perfil é explícito na entrada do PC/tablet e no controle simulado, sem inferência por largura/IP.

Editor mantém duas colunas quando há espaço, cabeçalho e ações fixos, conteúdo central rolável. Reutiliza a personalização do PDV para alterar acréscimos, retiradas e observações de itens existentes e novos; nesta candidata personaliza todas as unidades da linha (divisão de uma linha existente em subgrupos fica pendente). Quantidade, snapshots, recebimentos e rascunhos protegidos; alterações locais exigem motivo e não executam cobrança, impressão ou devolução real. Backend financeiro e integração permanecem pendentes.

**Evidências:** 110 testes de modelo/regressão aprovados; sintaxe JSX e JS dos arquivos técnicos conferida; Chromium com HTML representativo e CSS real em oito resoluções, sem overflow horizontal nos cenários, 20 combinações de cores. Suíte React/Playwright não iniciou por dependência ausente; build, aceite no Windows e tablet, commit e integração pendentes. Preservar pendências de QA da etapa 36.3.



## 37.3 — Ajuste visual de situações e editor de pedidos

**27/12/2026 · FoodManager 0.21.0.** Autorização de Matheus Rodrigues para alinhar os detalhes de Pedidos e o editor à prévia aprovada. Candidata incremental sobre os 395 caminhos da 37.3 com edição já aplicada e ainda sem commit, HEAD `58ce538b8777e51cf4d8b7fbe045c4c631d410d5`. Não altera modelo, API, permissões, valores, persistência nem grade, filtros ou regras de atendimento. Nos detalhes, situação operacional com texto e cor próprios, independente do pagamento; pagamento parcial em âmbar e devolução pendente em vermelho, inclusive com estilos gerais de botão. No editor financeiro do laboratório `#pagamentos`, cabeçalho contextual, itens e resumo em duas colunas quando há espaço (acima de 720 px), uma coluna em largura menor, controles de quantidade/remover e rodapé, saldo e justificativa destacados. A simulação continua sem movimentação financeira; edição de pedidos persistentes segue bloqueada até a integração. Personalização de novos itens e demais pendências anteriores permanecem abertas.

**Evidências da candidata:** 103/103 testes de modelo/regressão direcionados (Pagamentos, Pedidos, integração de Pedidos, PDV, carrinho e tablet); análise sintática de dois JSX e do teste de navegador; Chromium com estrutura HTML representativa e CSS real da candidata: 20 combinações de cores independentes e 8 resoluções de editor, sem transbordamento horizontal nos cenários. Teste React/Playwright não iniciou por dependência ausente. Build React, aceite no Windows e tablet e commit pendentes. A suíte de Pagamentos passa a verificar cores computadas e colunas do modal. Aplicação com preflight e backup; preservar evidências locais e pendências da etapa 36.3.



## 37.3 — Complemento visual: edição de pedidos na Central de Pedidos

**27/12/2026 · FoodManager 0.21.0.** Matheus Rodrigues aprovou a substituição do fluxo de edição de pedido confirmado que navegava ao PDV pela janela própria dentro de Pedidos, conforme prévia `FoodManager_37_Pedidos_Previa_Edicao.html`. O PDV permanece responsável pelos rascunhos. A candidata parte dos 395 caminhos da etapa 37.3 aplicada e ainda sem commit (HEAD `58ce538b8777e51cf4d8b7fbe045c4c631d410d5`); preflight exige exclusivamente as alterações anteriores esperadas, verificando os hashes e backup. Sem acesso remoto.

No laboratório `#pagamentos`, a janela permite alterar quantidades, remover linhas, pesquisar e acrescentar produtos simples disponíveis, editar observação geral e justificar. Preserva identificador, numeração, situação, instante de confirmação, preços históricos e personalizações existentes, pagamentos, rascunhos, filtros e visualização. Recalcula subtotal, desconto existente, total, saldo a receber ou devolução pendente; não executa recebimento, devolução ou impressão. Alteração vazia, item indisponível (nova inclusão ou aumento), desconto incompatível, motivo ausente e operações não autorizadas são bloqueados. Preço não é editável; novos itens usam catálogo atual. Auditoria em memória inclui linhas e observação antes/depois. O modo antigo `#pedidos` também edita sem navegar ao PDV, mantendo seu escopo de quantidade. Personalização de novos itens (acréscimos/retiradas/observações individuais) continua pendente; as existentes são preservadas. Nenhuma API comercial ou persistência foi alterada; permissões e concorrência reais serão implementadas na etapa 37.4/37.5.

**Evidências:** 94/94 testes de modelo e regressão (15 do modelo de pagamentos, incluindo 3 novos; 79 demais); análise sintática dos quatro JSX modificados e dos testes JS. Teste Playwright iniciado, bloqueado por dependência ausente nesta cópia; QA de navegador, build React, aceite local e commit pendentes. Testes direcionados de navegador de Pagamentos e Pedidos incluem edição sem sair da central e regressões de layout. Persistem pendências 36.3 (evidências de QA automatizado e tablet integrado), limite de desconto do gerente e demais restrições registradas. A aprovação do HTML não substitui aceite React. Próximo: aplicar, conferir a edição no computador/tablet, executar QA e commit único do frontend 37.3.



## 37.3 — Pagamentos · frontend em laboratório (entrega candidata)

**27/12/2026 · FoodManager 0.21.0.** Autorização explícita de Matheus Rodrigues após aprovação das duas rodadas funcionais (16/16) e prévia HTML completa. HEAD local informado `58ce538b8777e51cf4d8b7fbe045c4c631d410d5`, árvore limpa; 36.3 commitado e laboratório integrado aceito pelo usuário; resultados finais das suítes 36.3 e tablet integrado HTTPS ainda não recebidos. Reconstrução dos 390 caminhos conferida com os hashes das entregas anteriores; aplicação local depende do preflight. Sem consulta remota.

**Decisões aprovadas 37.1:** (01) Confirmar pedido / Confirmar e receber; (02) pagamento antes ou depois do preparo; (03) receber pelo indicador; (04) painel compartilhado; (05) integral, parcial e misto; (06) cálculo simples de troco presencial, substituindo o adiamento de FM-04.05 somente quanto ao troco; divisão entre pessoas continua adiada; (07) conferência manual Pix; (08) identificação da maquininha. (09) edição auditada de pedidos confirmados; (10) diferenças depois do pagamento; (11) cancelamento por situação e perfil com motivo; (12) correção de classificação distinta de devolução efetiva; (13) descontos e cortesias autorizados, sem sobrescrita arbitrária de preço; (14) direitos financeiros por função; (15) Caixa e Financeiro sem duplicidade; (16) concorrência, idempotência e recuperação de falhas. Em 27/12, Matheus aprovou também a inclusão da recepção na ação 54 da Matriz: caixa aberto, motivo e histórico, sem alterar valor ou duplicar recebimento. Estorno/devolução continuam restritos a proprietário e gestor. Após aprovação do caixa, correção permanece restrita a proprietário/gestor. Fiado permanece bloqueado.

**Escopo entregue nesta candidata:** modo explícito `#pagamentos` no laboratório PDV autenticado e no laboratório estático tablet; mesmo carrinho e central, painel de recebimento, correção, desconto/cortesia, cancelamento e devolução simulados. Saldos em centavos, vínculos e auditoria em memória, permissões do cenário, motivos e conferências. Pagamento antecipado e posterior, cartão/terminal fictício, cálculo de troco e pagamento misto por registros sucessivos. A edição no QA altera quantidades dos itens existentes, não implementa catálogo completo de alterações. A operação financeira é isolada; a integração persistente 36.3, API, MongoDB, Caixa comercial e suas permissões não são modificados. Não utilizar dados reais. Os controles em memória não constituem autorização de servidor, nem persistência, segurança financeira real ou teste de concorrência real. A restauração de operações incertas é trabalho da integração financeira; o novo QA bloqueia mutações financeiras em cenários incertos/conflitantes. Sem execução de impressão, débito, transferência ou estorno real.

**Restrições provisórias:** gerente sem desconto até teto definido; correção de recebimento com devolução vinculada bloqueada; devolução em recebimento original e saldo devedor correspondente; Delivery apenas exemplo visual sem integração de taxa. A distinção entre autorização de cartão e liquidação permanece para a integração financeira. Preservar as pendências de fechamento concorrente, impressão e homologação.

**Evidências:** Node 22.16.0, 81/81 testes de modelo e regressões (12 novos, 69 anteriores); análise sintática dos cinco JSX pelo parser TypeScript e do teste JS. A suíte Playwright de recebimento e responsividade não iniciou nesta cópia (dependência Playwright ausente). Build React e QA de navegador no Windows, aceite da versão React no computador/tablet, aplicação e commit pendentes. Versão do produto permanece 0.21.0; 0.22.0 prevista após integração e validação. Próximo: validar frontend 37.3, commit exclusivo, planejar/autorizar backend 37.4, integrar 37.5 e consolidar as Fontes do projeto preservando histórico e evidências.



## 36.3 — Integração persistente PDV/Pedidos · entrega candidata

**27/12/2026 · FoodManager 0.21.0.** Autorização de Matheus Rodrigues após aceite 36.2: testes locais 14/14 e HTTP/MongoDB 1/1, HEAD confirmado por relatório Git `9aef5ddf5d5927865bbf8284624eed52146c216c`, árvore limpa e referências remotas locais alinhadas (sem consulta remota). Base reconstruída de 382 caminhos, confrontada com inventário e payload anteriores; equivalência no Windows depende do preflight do aplicador. A interface aprovada 36.1 e seu CSS permanecem preservados; não há alteração de dependências ou versão do produto.

**Candidata 36.3:** confirmação a partir de rascunho persistente temporário, preservação de outros rascunhos, observação geral opcional no pedido (contrato anterior aceito), valor autoritativo no servidor, consulta paginada completa e atualização por polling de 3 segundos enquanto navegador visível e conectado, sem consultas concorrentes, atualização imediata após confirmação/ação local. Conservar identidade da confirmação enquanto incerta; consultar recibo pelo UUID do rascunho, sem repetição automática de gravação. Ações operacionais por revisão e direitos recebidos da API; pagamento, edição de pedido confirmado, cancelamento, Delivery e impressão física bloqueados. Indicadores, relógio com referência do servidor, filtro, rolagem, layouts e preferência local de visualização/ordenação mantidos. Falhas e revogação não autorizam exibir dados não confirmados nem operar. WebSocket adiado; REST permanece autoridade.

**QA isolado:** build específico `qa-orders-integrated`; backend limita a empresa/unidade sintética e banco de testes; duas sessões Playwright em contextos independentes (proprietário/recepção) compartilham os mesmos pedidos. Dados persistem durante a execução do laboratório, inclusive reinício HTTP na suíte; encerramento normal limpa somente os dados sintéticos desta execução. O laboratório estático anterior continua separado. Tablet físico depende de certificado TLS confiável com SAN do IP privado e chave correspondente, ambos fora do repositório. Ponte HTTPS opcional limitada a dois IPs privados da mesma sub-rede, rotas mínimas, autenticação e autorização de navegador; servidor original continua loopback. Não aceitar alertas de certificado, desabilitar firewall ou publicar portas na internet. Sem venda real ou autorização de produção.

**Evidências de engenharia:** 50/50 testes direcionados (16 novos; 34 regressões) no Node 22.16.0 disponível nesta cópia, `npm run check` aprovado. Versão de execução suportada pelo projeto continua Node 24/26. Suíte React/Playwright/HTTP/MongoDB preparada, tentativa bloqueada por ausência de Playwright instalado; build React e integração de dois navegadores ainda pendentes no Windows. Validação tablet físico depende do TLS e aceite local; não afirmar homologação. Aplicação, commit e validação local pendentes.

**Próximo:** aplicar 36.3, QA direcionado e teste de duas sessões; validar tablet físico após configurar TLS; commit específico da integração, consolidação das Fontes, depois etapa 37 mediante aprovação. Pendências prévias: barreira concorrente durável com fechamento futuro, pagamentos/estornos/cancelamentos, alterações após confirmação, impressão física, Delivery, histórico de expedientes anteriores e homologação/produção.


Histórico anterior do cabeçalho preservado:

```text
@history 2026-12-24 | 1.0.29 | Matheus Rodrigues | DOCS | Integrated cart R72 / Carrinho integrado R72
```

## 36.2 — Backend de Pedidos · entrega candidata

**27/12/2026 · FoodManager 0.21.0.** Matheus Rodrigues autorizou a implementação da etapa 36.2 após o aceite visual e os testes finais da 36.1 (7/7 modelo, 1/1 React/Playwright, build temporário em 657 ms; zero falhas). O relatório Git confirma `8236dc4c03b28b2c6beef8658a3527a02beb74ae`, árvore limpa, referências locais main/origin/main/origin/HEAD alinhadas; não houve consulta remota. Base reconstruída de `fb75c84ea7e0f356ef7fdcb88c5c9b096d4ac73c` e os três pacotes 36.1, 376/376 caminhos confrontados com os hashes anteriores. Equivalência com os bytes locais depende do preflight. Nenhuma mudança no React aprovado, dependências, lockfiles ou versão do software. Novo backend restrito a unidade sintética `lab_...`, empresa de QA alpha e banco `foodmanager_test_alpha`; nunca habilitar venda comercial em 36.2. Os controles da interface continuam simulados até 36.3.

**Implementação:** API autenticada e coleção `orders_v1`; pedido usa UUID permanente do rascunho e número diário por empresa/unidade/escopo de teste/data operacional do Caixa. Índices únicos de número e operação de confirmação; disputa de número resolvida por nova leitura após chave duplicada, sem contador separado e sem repetir gravação incerta. Confirmação reaproveita o workspace existente, valida revisão, disponibilidade, modo, permissões e Caixa aberto; preserva centavos, produtos, adicionais, observações e lotes de preço. Nenhum total vindo do cliente. Consome apenas o rascunho escolhido após confirmação durável. Repetir a mesma identidade e corpo recupera o registro; resposta incerta exige consulta pelo UUID e repetição da mesma operação, nunca nova venda para resolver a dúvida. Sem exclusão de pedidos confirmados. Tamanho de documento inicial limitado a 256 KiB em JSON; consulta paginada de 50 por número no expediente atual. Duas intenções duráveis independentes de impressão (cozinha/cliente) na mesma inserção, `pendingIntegration`, sem emissão física/fiscal, fila executora ou reimpressão. Auditoria existente stage/publish com fila recuperável e histórico de ator/dispositivo/instante/revisão. Transições `awaiting → preparing → ready → completed` (direto de awaiting a ready permitido), CAS por revisão e recibo persistido com histórico; atendimento concluído e não pago continua ativo; situação financeira independente, sem receber valores. Salão/Viagem permitidos em QA; Delivery bloqueado até taxa/endereço completos na etapa 43. Alterações de itens confirmados, cancelamento/estorno e pagamento pertencem à 37. Histórico de expedientes anteriores e reversão de status não liberados nesta candidata.

**Permissões:** IDs 48, 72 e 73 da matriz; configurar por função, sem migração ou concessão automática a contas gerenciadas. `order.financial` é direito técnico separado para leitura de valores individuais do pedido, sem inventar ID da matriz ou conceder acesso aos totais do Caixa; proprietários/gestores/gerentes/recepção nos perfis de referência. Atendente sem esse direito vê dados operacionais e situação financeira, não preços individuais/total. Iniciar preparo usa a autorização de marcar pronto; concluir atendimento exige direito próprio e permissão da modalidade. Essas granularidades técnicas são candidatas à revisão na integração; não concedem recebimentos. Auth, empresa/unidade, sessão e dispositivo verificados no servidor. O Caixa atual não possui fechamento concorrente; revalidar seu estado/revisão e o cardápio imediatamente antes da gravação não equivale a transação entre coleções. Antes de 48–50 e de qualquer uso comercial, exigir barreira concorrente durável entre fechamento, confirmação e pagamento; preservar histórico, recuperação e autorização. Validação de preços segue snapshots do 35; sem alterar preço de pedido confirmado.

**QA de engenharia em Node 22.16.0:** 14/14 novos testes com dublê de contrato Mongo (unicidade, CAS, resposta perdida, data/escopo, 51 pedidos, preservação de outros rascunhos, permissões, proteção financeira e intenções); 106/106 regressões direcionadas de Carrinho, Caixa, Autorizações, Catálogos, Auditoria e criação de contas, total 120/120. `npm run check` aprovado. Durante desenvolvimento corrigidos relógio incoerente do dublê e retorno de histórico da transição; bateria final sem falhas. Suíte HTTP/MongoDB nova escrita com dois dispositivos/sessões, reinício do HTTP, consulta de recibo, inspeção de pedidos/intenção/auditoria e limpeza exclusiva da unidade sintética. Tentativa de execução local bloqueada na carga por `ERR_MODULE_NOT_FOUND` do pacote `mongodb`; não há resultado de integração real. Build React não repetido (sem mudança frontend), lint de frontend não aplicável a esta entrega. Testar com Node 24/26 e MongoDB de QA no Windows antes de comitar: `npm run test:orders` e `npm run test:orders:mongodb` em backend. Sem homologação comercial. Aplicação, testes locais e commit pendentes.

**Próximo:** após QA local e commit independente `feat(pedidos): implementa persistencia e controle operacional`, 36.3 para ligar a Central aprovada ao carrinho e à API, preservar rascunhos e preferências, recuperar confirmações incertas e testar comunicação real PC/tablet no mesmo servidor de testes (o laboratório visual atual usa memória independente e não comprova isso). A política HTTP atual é loopback/mesma origem; planejar acesso autenticado e delimitado do tablet sem relaxar proteção ou expor dados reais. Etapa 37 Pagamentos/correções; 0.22.0 após consolidação 36/37. Preservar roadmap 38–71, adiamentos e pendências anteriores. Apresentação 04/01/2027 permanece meta, risco alto, sem autorização de implantação. Consolidar Fontes do ChatGPT no fechamento da etapa 36.



## 36.1 — Central de Pedidos (frontend React em laboratório)

**27/12/2026 · FoodManager 0.21.0 · candidata autorizada.** Base `fb75c84ea7e0f356ef7fdcb88c5c9b096d4ac73c`, 369 caminhos, árvore limpa e commit do carrinho confirmados pelo responsável. Prévia visual responsiva aprovada. Implementação de frontend isolada do fluxo comercial: componente React reutilizável, adaptador exclusivamente fictício, integração com o mesmo estado da prévia do PDV, navegação e tela cheia nativa compartilhadas. A rota comercial e os bloqueios da versão anterior permanecem inalterados. Sem novas dependências, API comercial, alterações no MongoDB, pagamento real, impressão ou produção. Não confundir este commit visual com a conclusão da etapa 36.

Grade estável, Lista e Compacto, indicadores compactos, filtros combináveis e removíveis, pesquisa, ordenação, relógio, destaque de chegada, alerta sonoro opcional, detalhes sobrepostos, ações rápidas, histórico e retorno ao PDV. Em largura estreita, ocultar nomes de produtos na Lista e preservar informações no painel. A simulação de edição limita-se às quantidades de itens existentes em pedido não pago com justificativa; carrinho anterior preservado. Pagamento usa apenas o simulador existente. Preferências da central permanecem em memória da montagem; persistência individual, sincronização entre dispositivos, edição completa e validação comercial dependem de integração futura. Quadro Trello adiado. Nenhuma nova numeração de revisão intermediária.

**QA de engenharia:** Node 22.16.0, 58/58 testes direcionados (7 novos, 51 regressões PDV/tablet), sintaxe JS e transpile JSX conferidos; sem dependências React/Vite/Playwright locais para build/lint e teste browser. Suite browser preparada, não executada aqui. Usar Node 24/26 e lockfiles existentes no Windows. Na pasta backend: `node --test ../frontend/tests/ordersQa.test.mjs` e `node --test integration/ordersUi.test.js` (build tablet temporário + browser; sem MongoDB). Laboratório autenticado existente `npm run lab:qa:pdv`, acrescentar `#pedidos` à URL `/vendas` e recarregar. Laboratório tablet: `npm run lab:qa:pdv:tablet -- --host IP_PC --tablet IP_TABLET`, acessar endereço impresso acrescido de `#pedidos`. Apenas rede privada autorizada, dados fictícios, sem compartilhamento de estado entre dispositivos. Fechar laboratório após uso; não desativar firewall nem expor serviço. Build/lint local e teste físico pendentes. Após aprovação local, commit `feat(pdv): adiciona central de pedidos no laboratorio visual`.

**Complemento da mesma etapa 36.1 — fidelidade visual ao HTML aprovado (27/12/2026).** Build da primeira candidata no Windows aprovado (2.116 módulos, 6,05 s; aviso não impeditivo de tamanho de chunk). Laboratório do tablet acessado pelo responsável. A comparação física mostrou Cards e Compacto reduzidos a uma coluna e Lista empilhada, com densidade inferior à prévia aprovada. Causa encontrada: breakpoints de largura útil diferentes do HTML e hierarquia visual pouco distinta. Candidata corrigida: Cards e Compacto com duas colunas a partir de 470 px úteis, três no tablet horizontal quando há espaço, quatro/cinco em telas largas; Lista com duas áreas a partir de mais de 420 px, nomes dos produtos apenas acima de 900 px úteis. Cards mostram quantidade/total e detalhes por botão de reticências com nome acessível; Compacto esconde valores e nomes de cliente conforme HTML de referência; Lista mantém cliente informado e ações. Controles compactados, ações de toque preservadas, singular/plural corrigido. Os avisos e controles QA permanecem. Sem mudança em regras, PDV comercial, APIs, banco ou dependências. Nenhum commit novo confirmado.

QA desta correção: 7/7 testes do modelo de pedidos e análise de sintaxe JSX/JS/CSS aprovados; Chromium com fixture HTML que reproduz a estrutura dos cards e usa os estilos reais da candidata, 21/21 combinações (7 larguras × 3 modos, 50 pedidos) sem compressão, com colunas esperadas, ocultação responsiva dos produtos e acesso ao último pedido. Esse teste isolado não é execução do componente React. A suíte `backend/integration/ordersUi.test.js` agora exige quantidade de colunas, distinção de altura e campos, e divisão da Lista nas larguras intermediárias; execução React/Playwright local e nova validação no tablet físico pendentes. Não fechar 36.1 até validar. Aplicador de correção aceita a árvore esperada após a primeira entrega, sem commit intermediário; backup fora do projeto, verifica HEAD, inventário e hashes e recusa outras alterações. Aplicação, teste local e commit permanecem sob controle do responsável.

**Complemento da etapa 36.1 — indicadores e filtros (27/12/2026).** Responsável aprovou a aparência dos modos Cards e Compacto após teste físico; identificou etiqueta Indicador redundante e painel de opções parcialmente cortado. Preservar as grades, campos e ações dos três modos. Seleção do indicador permanece visível no botão superior; Ativos retorna ao total de ativos respeitando filtros manuais. Repetir indicador mantém seleção. Etiquetas e Limpar filtros exclusivos dos filtros adicionais (modalidade, situação, pagamento), sem limpar indicador ou pesquisa. Painel independente da barra, altura limitada e rolagem própria quando necessária; em janelas muito baixas fechar painel para navegar pelos resultados. Sem mudança comercial ou de dependências. QA: 7/7 testes do modelo e 7/7 larguras do painel em Chromium com fixture HTML representativa e CSS real; sintaxe conferida. Execução React completa, aplicação local e commit pendentes. Suíte de navegador ampliada para conferir ausência da etiqueta, combinação e limpeza seletiva, alcance da última opção.
Próximo: 36.2 backend autoritativo de pedidos (numeração por data operacional, persistência, idempotência, permissões e intenção durável de impressão); 36.3 integração; 37 pagamentos. Versão 0.22.0 prevista, apresentação 04/01/2027, risco alto. Acompanhar pendências anteriores de homologação. Não há autorização de produção.



## Atualização R74 — Correção e validação local do carrinho (35.2)

**27/12/2026 · 0.21.0.** R74 autorizada, aplicada no Windows e validada localmente. Este registro substitui apenas as pendências de aplicação e teste da R73/R74; os registros anteriores permanecem históricos. HEAD confirmado antes da aplicação: `6c2128e3e0964793bce433c8ae6bf7cc76ea97df` (35.1, motor de cálculos). Preflight R74 aprovado (HEAD, inventário de 365 caminhos, status, trechos e sintaxe). Correção exclusiva de `backend/integration/pdvIntegratedUi.test.js` (0.2.1 → 0.2.2): interceptação de uma chamada, aguardar a conclusão de fetch/fulfill antes de remover o handler, propagar erros e verificar uma interceptação. Preservadas as asserções de geometria, indicador, valores, rascunhos, recuperação, autorização e bloqueio comercial. A falha anterior `route.fulfill: Route is already handled!` não se reproduziu nesta execução; não inferir garantia contra toda condição de corrida. Nenhuma mudança funcional, dependência, schema ou versão global na R74.

**QA local R74:** `npm run test:pdv:integrated:mongodb` no backend (inclui build frontend): Vite 8.4.1, 2.106 módulos, build aprovado em 7,30 s; 1/1 teste integrado aprovado (31.316,6242 ms; duração total Node 36.916,4088 ms), zero falhas, cancelamentos, skips ou todo. Bundle principal 765,90 kB (gzip 216,23 kB), aviso acima de 500 kB não impeditivo. Não somar ao QA R72 de 98/98 nem a outras revisões. Preservar avisos de hooks R72, falha anterior e logs originais. Nenhuma nova execução funcional nesta atualização documental.

**Continuidade:** 35.1 commitada; 35.2 aplicada, aceite visual relatado e QA integrado aprovado. Atualização documental candidata, segundo commit e fechamento técnico ainda pendentes. Conferir 17 caminhos previstos (13 modificados, quatro novos), índice e diff antes do commit; não incluir aplicadores, ZIPs ou backups. Nenhuma confirmação de homologação integral D01–D12/B01–B13, tablet físico integrado, capacidade de memória/cluster, cliente ou produção. Preservar R37 documental e demais pendências. Próximo: finalizar commit da etapa 35, planejar/autorizar 36 — Pedidos (confirmação, persistência e número oficial); 37 — Pagamentos; release 0.22.0; etapas 38–71 mantidas. Meta 04/01/2027 com risco alto; não liberar venda, pagamento ou impressão por antecipação.

---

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

| Etapa | Estado R45 |
|---|---|
| 33.1–33.5 | Concluída tecnicamente; versão 0.21.0 |
| 34.1 | Candidata QA, aplicação e aceite pendentes |
| 34.2 | Interface integrada, autorização futura |
| 35–37 | Carrinho, pedidos e pagamentos; backend futuro |
| Pós-37 | Consolidação 0.22.0 proposta |

---


## Atualização R42 — estado vigente

**R42 — 23/12/2026 — candidata 0.21.0, etapa 33.5 autorizada.** Última versão confirmada 0.20.0; HEAD informado `91127d39b66fb1d288aaf05e13fa3ff8287cab8a` (`test(caixa): consolida homologacao integrada`), main, árvore limpa e referências locais do remoto alinhadas. Base de 337 arquivos reconstruída do Git archive `1f7d3d4` + R38 + R40; CRC e SHA-256 dos manifestos conferidos. Equivalência integral ao HEAD local exige preflight; R40 foi aplicada manualmente e a saída dos nove hashes não foi enviada. Matheus autorizou 33.5. Frontend e backend candidatos 0.21.0, manifests e lockfiles gerados por `npm version` sem tag, scripts de ciclo de vida ou atualização de dependências; identidade de todas as demais propriedades JSON conferida. Nenhuma alteração de código comercial, scripts npm, dependências resolvidas, layout, schema, coleção, índice, migração ou produção.

**Estado e QA:** 33.1 prévia visual, 33.2 backend e sessão compartilhada (`1f7d3d4`), 33.3 integração com Cardápio (`ce0551d`) e 33.4 QA integrado (`91127d3`) tecnicamente encerradas. R39: 833/833 execuções locais sobrepostas, sintaxe/lint/build e MongoDB/navegador aprovados. R41: 36/36 execuções locais (23 Caixa, 6 Lab, 7 integradas), sintaxe e build aprovados; aceite rápido 5/5 confirmado, incluindo abertura, restauração de produto/acréscimo, bloqueios preservados, recarga e navegação. Não somar suítes. Homologação manual integral C01–C15, tablet físico, limpeza do Lab e aceite de cliente não comprovados; não marcar como aprovados. Build anterior Vite 8.4.1 com aviso de bundle 751,93 kB, não bloqueante. Falhas antes/depois da inserção e recriação HTTP aprovadas em MongoDB isolado; não equivalem a failover físico do banco, desligamento do SO ou recuperação agendada em produção. Medição BSON: 1.951 bytes para dois itens reais; 5.648.617 bytes para 10.000 itens sintéticos (33,67% de 16 MiB), não é teste de carga. Preservar R38–R41 e evidências originais.

**Fronteira funcional:** um expediente operacional por unidade, login individual, direitos 77/78/81 e veto efetivo, solicitação pela recepção, abertura por autorização explícita, data operacional permanece após meia-noite, sem valor inicial nem reforços/retiradas genéricos no MVP. Abertura persistida restaura somente ativos `next` bloqueados antes do instante de abertura, com revisão e marcador idempotente; não restaura manual, pending, inativos ou bloqueios no mesmo expediente. Duas gravações distintas, sem atomicidade entre Caixa e catálogo; recuperação por consulta, nunca repetir POST incerto. Não retroagir restauração a expedientes legados. Não usar versão antiga sobre eventos novos sem compatibilidade e estratégia aprovada. Venda, pagamentos, impressão comercial, encerramento/conferência e integração financeira ainda não disponíveis neste escopo. Sem nova autorização de produção.

**Continuidade:** 33.5 candidata, aplicação, QA da versão e commit pendentes; 80% técnico (4/5), não percentual de prontidão comercial. Após fechamento, planejar 34 (PDV PC/tablet, Salão/Viagem/Delivery), 35 (carrinho, adicionais e cálculo no servidor), 36 (pedidos e numeração), 37 (pagamentos e alterações); revalidar disponibilidade e preservar snapshots por inclusão, conciliar restauração antes de venda/fechamento e resolver consistência da intenção de impressão antes de 36. Preservar 38–71, R29, pendências Equipe/28.2, histórico de preços, agendamentos e gestão coletiva adiados. Meta 04/01/2027, risco alto. R37 documental externo não recuperado; não substituir Fontes integrais mais novas por cópias antigas. Histórico abaixo preservado e superado apenas quanto ao estado corrente.

| Subetapa | Estado R42 |
|---|---|
| 33.1–33.4 | Fechamento técnico confirmado, ressalvas de homologação registradas |
| 33.5 | Candidata 0.21.0 entregue; QA, aplicação e commit pendentes |
| 34–37 | PDV, carrinho, pedidos e pagamentos; planejamento/autorização próprios |
| 38–42 | Impressão integrada |
| 43–47 | Delivery |
| 48–50 | Fechamento de Caixa |
| 51–57 | Financeiro e compras |
| 58–63 | Dashboards e relatórios |
| 64–68 | Homologação geral |
| 69–71 | Implantação e treinamento |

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

# Roadmap permanente — atualização R27

**ERP Company · FoodManager | Versão documental 1.0.2 | 22/12/2026**

Produtos, Acréscimos, Preços e Cardápio: 31.1–32.2 commitados; aceite funcional do Cardápio e atualização das Fontes R26 confirmados pelo responsável em 22/12/2026. QA local da base 0.19.1: 814/814 execuções aprovadas, com sobreposição; frontend 364, backend 336, MongoDB 26, QA rápido 76, fixtures Lab 6, MongoDB Produtos 3 e navegador integrado 3. Lint, build e Lab aprovados; aviso de bundle 750,94 kB não bloqueante. Não somar resultados de outras revisões.

32.3 autorizado: versão do produto 0.20.0 preparada nesta entrega candidata a QA. Frontend e backend devem ser aplicados juntos. A versão 0.19.1 continua sendo a última confirmada no Git até a aplicação, validação e novo commit. Base informada `a4708b67d2aa92ac66a59085a0a4edb72e546104`; reconstrução ZIP 6bba665 + R21 + 32.1 + 32.2, hashes dos manifestos conferidos e 321 caminhos coincidentes com a cópia de trabalho. Preflight obrigatório; não equivale a conferir HEAD integral do PC. Sem consulta remota, mudança de lógica, dependências, schema, migração ou implantação.

Próximo: 33 — abertura e sessão compartilhada do Caixa, data operacional e bloqueios. Restaurar `next` somente por abertura real posterior, confiável e idempotente; não restaurar `manual`, `pending`, inativos nem no mesmo expediente. 34–37: PDV, carrinho, pedidos e pagamentos; revalidar disponibilidade no servidor e preservar snapshots de preço por inclusão. Sem bloqueio de venda real ou restauração automática já integrados. Manter 38–71 e prazo operacional 04/01/2027 (risco alto); sem autorização de produção. Pendências de Equipe e 21 cenários 28.2, agendamentos 30.5.6, gestão coletiva 30.6 e consulta visual de histórico de preços, gráfico e reajuste coletivo mantidos; não cancelados.

| Etapa | Estado vigente |
|---|---|
| 01–27 | Implementadas |
| 28–29 | QA aprovado; pendências 28.2 preservadas |
| 30 | Implementada com restrições; 30.5.6/30.6 adiadas |
| 31.1–32.2 | Implementadas, commitadas e aceitas no escopo do módulo |
| 32.3 | Candidata 0.20.0; validar e comitar |
| 33–37 | Caixa, PDV, pedidos e pagamentos |
| 38–42 | Impressão |
| 43–47 | Delivery |
| 48–50 | Fechamento de Caixa |
| 51–57 | Financeiro e compras |
| 58–63 | Dashboards e relatórios |
| 64–68 | Homologação geral |
| 69–71 | Implantação e treinamento |

As etapas e critérios detalhados do roadmap histórico continuam preservados abaixo.

---

## Documento anterior integral preservado (histórico)

# Roadmap permanente — FoodManager

**ERP Company · FoodManager | Versão documental 1.0.1 | 15/12/2026**  
**Marco:** Commit 18 aplicado por confirmação do responsável (hash e testes pós-aplicação pendentes); Commit 19 autorizado, implementação inicial entregue, instalação e validação HTTP pendentes. A versão documental não é a versão 1.0.0 do software.

## 1. Roadmap geral permanente

| Etapa | Estado em 15/12/2026 |
|---|---|
| 01 — Requisitos | Levantamento revisado; respostas e materiais pendentes |
| 02 — Mapa de módulos | Consolidado; revisão posterior prevalece |
| 03 — Wireframes | Planejamento inicial concluído; sem equivalência a implementação |
| 04 — MVP | Aprovado; foco operacional e segurança |
| 05 — Auditoria | Frontend/Commit 17 validado; backend e banco ainda não verificados |
| 06 — Arquitetura | 11/12 capítulos completos no histórico; 06.11 parcial (provedor/plano) |
| 07 — Impressão | PoC experimental validada; templates adiados e homologação pendente |
| 08 — Roadmap | Consolidado nesta entrega; sequência 18–71 indicativa |
| 09 — Desenvolvimento | Commit 18 aplicado (confirmado); 19 entregue parcialmente, aguarda instalação e validação |
| 10 — Homologação | Pendente |
| 11 — Produção | Pendente, autorização própria |
| 12 — Manutenção | Planejada, contínua após produção |

Commits 01–17 preservados; referência confirmada `53b887e`. Planejamento de 54 novos commits (18–71) não é cronograma fixo, nem autorização automática. Prioridade P0: segurança, integridade, fluxo operacional, recuperação; P1: operação/gestão, compras e recorrências conforme escopo; P2: relatórios avançados, obrigações, personalização; P3: expansão. Classificação indicativa, não excluir requisitos aprovados.

## 2. Próxima entrega e dependências críticas

Commit 18 confirmado aplicado, hash e validação pós-aplicação ainda pendentes. Commit 19 entregue parcialmente, 24 unitários aprovados, instalação/lockfile e testes HTTP reais pendentes. A sequência seguinte mantém a numeração proposta antes do alinhamento ERP. Em 21 definir contratos e planejar a persistência mínima de eventos financeiros e impressão. A regra de aprovação de caixa deve ter persistência financeira idempotente já disponível antes ou junto da integração 50, ainda que 51–57 completem o módulo. Não liberar 36 sem resolver intenção de impressão consistente: 39 pode exigir antecipação da persistência mínima/outbox. A ordem exata e eventual subdivisão serão apresentadas para aprovação; não renumerar automaticamente nem chamar telas de módulo funcional.

## Capítulo 01 — Documentação e infraestrutura

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 18 | Fundação documental | Baseline 17, aprovação | Documentos coerentes, ZIP incremental, testes de regressão |
| 19 | Estrutura inicial do backend (entregue parcialmente) | 18 aplicado por confirmação; validação local pendente | Estrutura modular mínima e teste de saúde local; sem banco real |
| 20 | MongoDB e isolamento empresarial | 19; infraestrutura de teste | Conexão por empresa, credenciais restritas, isolamento e falha segura |
| 21 | API, segurança básica, logs e testes | 19–20 | Contratos de domínio, validação, erro, idempotência e testes; planejar persistência mínima |

## Capítulo 02 — Autenticação e segurança

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 22 | Login e sessões | 21 | Sessão segura, revogação, expiração e autorizações de contexto |
| 23 | Senhas provisórias, alteração e redefinição | 22 | Uso único, expiração, hash, revogação e limites |
| 24 | Perfis, funções e permissões | 22–23 | RBAC servidor; negar por padrão, múltiplos perfis |
| 25 | Dispositivos e acessos | 24 | Autorização, revogação e auditoria, estação independente |
| 26 | MFA técnico e auditoria | 24–25 | MFA obrigatório para técnico, logs seguros, acesso restrito |
| 27 | Integração frontend/backend e rotas | 22–26 | Rotas protegidas, BrowserRouter, menus; avaliar lazy loading |

## Capítulo 03 — Configurações e cadastros

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 28 | Estabelecimento e preferências | 24–27 | Config por empresa/unidade, identidade e defaults seguros |
| 29 | Categorias, funções, meios e maquininhas | 28 | IDs estáveis, catálogos ativos, permissões |
| 30 | Pessoas e colaboradores | 28–29 | Pessoa distinta de usuário; vínculos e inativação com histórico |
| 31 | Produtos, categorias, adicionais e cardápio | 29 | Cadastro, dados fictícios até cardápio real; não excluir vendidos |
| 32 | Preços, disponibilidade e histórico | 31 | Preços históricos, permissões; definir política pedido aberto |

## Capítulo 04 — Caixa, PDV e pedidos

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 33 | Abertura e sessão do caixa | 24,28–30 | Uma sessão compartilhada, data operacional, bloqueios |
| 34 | Interface PDV | 31–33 | Layout PC/tablet, três modalidades sem cadastro permanente |
| 35 | Carrinho, adicionais, cálculo | 32–34 | Servidor calcula centavos e snapshots, sem dados inválidos |
| 36 | Pedidos, numeração e modalidades | 33–35 | Número diário concorrente, idempotência, intenção de impressão consistente |
| 37 | Pagamentos, alterações e cancelamentos | 36 | Pagamento dividido, estados separados, correção auditada; regras cliente |

## Capítulo 05 — Impressão automática

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 38 | Templates definitivos ESC/POS | 36–37 | Retomar 07.04; seis layouts, alterações/reimpressão; virtual e físico depois |
| 39 | Fila persistente MongoDB | 20,36,38 | Tarefa por via, transação/intenção, retry, concorrência e estado incerto |
| 40 | Estação QZ e assinador | 25,39 | Identidade independente, backend autoriza assinatura e replay; segurança |
| 41 | Duas vias automáticas | 38–40 | Pedido sem duplicação, estação central, envio de cada via |
| 42 | Falhas, recuperação e reimpressões | 41 | Retomar falhas parciais, confirmar estado incerto, registro de intervenção |

## Capítulo 06 — Delivery

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 43 | Regiões e taxas | 28–29,36 | Taxa por região, alteração autorizada, histórico; planilha real pendente |
| 44 | Central de entregas | 37,43 | Aguardando/em entrega/entregue, mesmo pedido |
| 45 | Atribuição de pedidos | 30,44 | Vários pedidos por motoboy, correção e histórico |
| 46 | Custódia de troco e maquininhas | 33,37,45 | Troco/dinheiro separados de venda/remuneração; prestação parcial a definir |
| 47 | Prestação e remuneração | 46 | Apuração semanal, aprovação, pagamento parcial, PDF; fórmula real pendente |

## Capítulo 07 — Fechamento de caixa

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 48 | Conferência por meio/maquininha | 33–37,46 | Bloqueio de vendas na conferência, resolver pendências ou tratar exceções aprovadas |
| 49 | Divergências e aprovação | 48 | Esperado/conferido/diferença, justificativa, gestor aprova; histórico |
| 50 | Histórico, PDF e integração financeira | 49; persistência financeira mínima | Fechamento aprovado integra uma vez, correção com origem; não depender de tela |

## Capítulo 08 — Financeiro e compras

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 51 | Estrutura financeira definitiva | 20–21; contrato mínimo anterior a 50 | Obrigações/liquidações, idempotência, conciliar efeitos |
| 52 | Lançamentos, receitas e despesas | 51 | Origem, bruto/realizado/previsto, valores em centavos |
| 53 | Contas a pagar/receber e liquidações | 52 | Parciais e quitação sem duplicidade/overpayment |
| 54 | Despesas recorrentes | 53 | Geração mensal idempotente, variável desconhecida, vigência |
| 55 | Compras e integração | 29–30,52–53 | Rateio, obrigação/pagamento separados; não duplicar despesa |
| 56 | Contas, transferências e estornos | 51–53 | Preservar código e manter desabilitado no primeiro cliente; autorização backend |
| 57 | Visão Geral e evolução | 50–56 | Seis indicadores, conciliação, comparações e adaptação frontend |

## Capítulo 09 — Dashboard, relatórios e administração

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 58 | Dashboard operacional | 37,42,47,50 | Indicadores autorizados e origem única |
| 59 | Registro de widgets | 58 | Catálogo/configuração empresarial, permissões; sem editor avançado obrigatório |
| 60 | Relatórios e exportações | 50–58 | PDF/Excel reconciliados; acesso e dados mínimos |
| 61 | Novidades e versões | 58–60 | Histórico de versões sem expor dados técnicos sensíveis |
| 62 | Administração técnica, monitoramento e backups | 20,26 | Monitoramento, recuperação testada, acesso técnico |
| 63 | Certificados e estações | 40–42,62 | Validade, histórico, status, bloqueio/substituição verificáveis |

## Capítulo 10 — Testes e homologação

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 64 | Integração, concorrência, isolamento | 20–63 | Fluxos cruzados e concorrência PC/tablet, acesso entre empresas negado |
| 65 | Segurança, permissões e certificação | 26,40,63 | Revalidar SEG, revogação, modo estrito, assinador e testes de acesso |
| 66 | Elgin física e tablet | 38–42; equipamento | Bobina, corte, caracteres, dois dispositivos, PRN não basta |
| 67 | Fluxos integrados e aceite operacional | 64–66, materiais | Atendimento até financeiro conciliado e contingência |
| 68 | Correções e regressão | 67 | Defeitos críticos resolvidos, testes, desempenho, evidências |

## Capítulo 11 — Implantação em produção

| Commit | Escopo | Dependência | Critério indicativo de aceite |
|---|---|---|---|
| 69 | Ambiente, deploy e recuperação | 64–68; provedor aprovado | DEV/STG/PROD, TLS, backup restaurável, monitoramento e rollback |
| 70 | Configuração cliente e treinamento | 69; dados e requisitos fiscais | Cardápio, regiões, equipe, teste de operação e aceite |
| 71 | Correções finais e versão 1.0.0 | 70 | Aceite, segurança e recuperação; publicação autorizada separadamente |

## 3. Impressão — pendências da etapa 07

| Subetapa | Estado |
|---|---|
| 07.01–07.03 | Equipamento definido, ambiente preparado, QZ avaliado virtualmente |
| 07.04 | Templates finais adiados pelo responsável; retomar 38 antes de produção |
| 07.05–07.06 | Comunicação local e falhas experimentais validadas |
| 07.07 | Tecnologia escolhida, condicionada à homologação |
| 07.08.1–07.08.3 | Consolidação, CA e segurança experimental concluídas |
| 07.08.4 | Documentação inicial v0.1.1 entregue |
| 07.08.5 | Elgin física pendente |
| 07.08.6 | PC/tablet pendente |
| 07.08.7 | MongoDB + QZ pendente |
| 07.08.8 | Documentação definitiva após homologação |

INC-PRINT-001: comando `--block` não bloqueou no ambiente observado; bloqueio manual local funcionou. Revogação centralizada, strict mode, segurança do assinador e resposta a incidentes pendentes. Não transformar 7/7 experimental em homologação de produção.

## 4. Pendências externas e gates

| ID / área | Material / decisão | Efeito |
|---|---|---|
| MAT-01 | Cardápio, códigos e preços | Cadastro real e aceite de vendas |
| MAT-02 | Regiões e taxas | Delivery real |
| MAT-03 | Remuneração/prestação motoboys | Apuração real |
| MAT-04 | Planilhas e fechamentos atuais | Conciliação e entendimento de processo |
| MAT-05 | 69 respostas originais | Regras específicas; manter itens rastreáveis |
| MAT-06/07 | Logo e dados empresariais | Marca, configuração e formalização |
| 06.11.1/4 | Servidor e plano de banco | Teste de capacidade, custo e ambiente real |
| Infraestrutura | RPO/RTO, retenção, recuperação individual | Gate de produção |
| Hardware | Elgin i9 Full 2, tablet, conexão real | Homologação física/concorrência |
| Fiscal/comercial | Contador, exigências aplicáveis, contrato cliente | Gate operacional/comercial, sem presumir formalização |

Não há confirmação de novos materiais. Reminder de coleta já previsto no histórico; não criar duplicidade. Regras pendentes serão resolvidas por módulo; não interromper planejamento por material que só bloqueia configuração real. Não usar dados fictícios em produção.

## 5. Evoluções após MVP

Estoque, fornecedores, fichas técnicas, TV da cozinha, pedidos diretos/QR, gestão multiunidade completa, portal avançado de motoboys/contador, obrigações e pacote contábil avançados, integração fiscal e Open Finance, ERP Master, catálogo e identidade globais. Confirmar escopo de cada versão. Manter contas e transferências opcionais. A plataforma central não bloqueia o FoodManager. O DanceManager permanece independente.

## 6. Controle de status e manutenção

Estados: proposto → aprovado → entregue → aplicado → validado; adiado/bloqueado quando aplicável. Registrar hash, data, testes, riscos e dependências. A produção exige teste de recuperação, segurança, conciliação e aceite do cliente. Manutenção inclui prevenção, incidentes, correções e regressão; atualizar status/roadmap/changelog e fontes após cada entrega validada.

**Próximo passo:** validar Commit 18 pós-aplicação e instalar/validar Commit 19, gerar lockfile e confirmar hash. Depois propor Commit 20 (MongoDB e isolamento empresarial) para aprovação independente.
