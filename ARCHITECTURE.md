<!-- ERP COMPANY — FOODMANAGER
@file ARCHITECTURE.md
@module Documentation
@layer Documentation
@description EN: Approved architecture and implementation boundaries / PT: Arquitetura técnica e integração futura
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-29
@modifiedBy Matheus Rodrigues
@version 1.0.5
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-29 | 1.0.5 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop
@history 2026-12-28 | 1.0.4 | Matheus Rodrigues | FEAT | Windows QA desktop packaging / Empacotamento desktop QA Windows
@history 2026-12-28 | 1.0.3 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
@history 2026-12-28 | 1.0.2 | Matheus Rodrigues | FEAT | Agent UI and QZ decision / Interface do agente e decisão QZ
@history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
-->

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


# Arquitetura técnica e integração futura

**ERP Company · FoodManager | Versão documental 1.0.2 | 28/12/2026**
**Marco:** Commit 18 aplicado por confirmação do responsável (hash e testes pós-aplicação pendentes); Commit 19 autorizado, implementação inicial entregue, instalação e validação HTTP pendentes. A versão documental não é a versão 1.0.0 do software.

## 1. Decisão de arquitetura

FoodManager é o produto operacional prioritário; não dependerá de ERP Master, identidade global, licenciamento central, monorepo ou extração de Financeiro Core. A arquitetura central v1.0 (8 capítulos, 138 decisões) rege compatibilidade futura; preservar regras específicas e dados. A decisão não autoriza migrar ou alterar DanceManager.

| Camada | Atual (verificado na cópia) | Arquitetura aprovada / planejada |
|---|---|---|
| Frontend | React 19, Chakra 3, Vite 8, Router 7, JavaScript | Features por domínio, componentes compartilháveis, carregamento sob demanda quando validado |
| Rotas | HashRouter, URLs em português | BrowserRouter, caminhos técnicos em inglês, fallback do host sem capturar API/assets |
| Backend | Fundação local entregue; Express/HTTP pendentes de instalação e validação | Node 24 LTS de referência, Express 5, JS ESM, Mongoose 9; validar versões e dependências antes de instalar |
| Persistência | Financeiro e home em memória/demo | MongoDB como referência inicial; validar plano/replica set/isolamento |
| Segurança | Não comprovada | Sessões e autorização no servidor, auditoria, MFA técnico, dispositivos, testes de isolamento |
| Impressão | PoC local QZ Tray | Estação centralizada, fila MongoDB persistente e assinatura autorizada no backend |

## 2. Topologia operacional de referência

```text
PC recepção / tablet (HTTPS, mesma origem)
                |
       FoodManager frontend
                |
       API /api/v1 (backend modular)
       |                |               |
    Segurança        Domínios       Integração impressão
       |                |               |
 foodmanager_core  Gerenciador DB     Fila por empresa
 (registro/ident.)      |               |
      Cluster operacional compartilhado inicialmente
       |                                |
 banco empresa A + credencial A    banco B + credencial B
 (unidades A1/A2 no mesmo banco)    (empresa futura)
```

Diagrama lógico, não infraestrutura implantada. A estação autorizada da recepção consome tarefas de impressão e comunica com QZ local por WSS. Tablet só envia ao backend; não precisa instalar QZ. O ERP Master futuro pode administrar cadastros e catálogos por contratos compatíveis, não por acesso direto aos bancos operacionais. Não presumir `foodmanager_core` existente.

## 3. Isolamento, dados e infraestrutura

- Empresa é a unidade central. ID imutável, escopo de estabelecimento/unidade e credenciais de menor privilégio. Banco individual por empresa no cluster inicialmente compartilhado; matriz e filiais no mesmo banco empresarial por padrão. Não implementar gestão completa de filiais no MVP.
- Backend resolve contexto autorizado (vínculo, empresa, unidade, perfil, ação); subdomínio/host apenas ajuda a identificar a empresa, nunca concede permissão. Não aceitar `companyId` do cliente como autoridade. Registrar referências de infraestrutura/segredos protegidas; nunca enviar credenciais ao frontend.
- Mongoose com conexões explícitas por empresa (`createConnection` como referência), cache/pools limitados, descarte seguro, sem modelo/default connection como fallback de tenant. Validar índices, versionamento de schema, provisionamento, limites de capacidade e restauração individual.
- Instantes em UTC; data operacional e data de vencimento/calendário em America/Sao_Paulo conforme domínio, competência YYYY-MM. Dinheiro em centavos inteiros, limites e validação no servidor. Transações para operações críticas em topologia Mongo compatível; idempotência e reconciliação.
- DEV/STG/PROD separados. Provedor, plano, custo, capacidade e valores numéricos RPO/RTO/retenção pendentes de validação; 06.11.1 e 06.11.4 permanecem adiados. Não contratar ou publicar sem autorização. Backups restauráveis, recuperação individual, HTTPS, monitoramento e rollback são gates de produção.

## 4. Fronteiras dos módulos

| Módulo / domínio | Dono de quê | Efeito / interface |
|---|---|---|
| Pessoas e identidade | Cadastro operacional separado de usuário/vínculo | Autorizações e referências de colaborador |
| Produtos | Preço, adicionais, disponibilidade, histórico | PDV usa snapshot validado no backend |
| PDV / Pedidos | Itens, numeração, pagamento e estado operacional | Comanda, delivery e caixa consultam a mesma origem |
| Caixa | Sessão, conferência, aprovação e divergências | Fechamento aprovado gera efeitos financeiros uma vez |
| Delivery | Região, taxa, atribuição, custódia, remuneração | Custódia não é receita nem despesa; remuneração e pagamento são obrigações distintas |
| Compras | Aquisição, categorias, vínculo com pagamento | Financeiro registra obrigação/liquidação sem dupla despesa |
| Financeiro | Obrigações, liquidações, receitas, despesas, estornos | Referência à origem, separação bruto/realizado/previsto |
| Impressão | Intenção, tarefa por via, tentativas, evidência e estado incerto | Nunca cria venda ou pagamento; retry seguro |
| Relatórios / dashboard | Consultas e projeções derivadas | Não duplicar registros de origem |

A estrutura pretendida é monólito modular: `backend/src/config`, `core`, `database`, `modules`, `integrations`, `shared`, `app`, entrada do servidor; árvore candidata, não diretórios já criados. Cada módulo mantém controller fino, serviço de aplicação, regras/validação, modelos/data access e interfaces públicas. Não gravar modelos de outro domínio diretamente. Usar `sourceType`, `sourceId`, `sourceKey` (nomes a confirmar no contrato) e chaves de idempotência para ligar efeitos. Definir interfaces no início do backend. A persistência mínima que os fluxos dependentes exigem precisa existir antes de liberar integração; proposta de ajuste de ordem ainda sujeita a aprovação, sem renumerar commits automaticamente.

## 5. API e segurança

REST/JSON HTTPS sob `/api/v1`, mesma origem quando possível, erros estruturados Problem Details, revisão otimista, paginação padrão 20 (10/20/50/100, máx. 100), validação de payload, limites, retry idempotente e confirmação em caso de resposta incerta. OpenAPI protegido quando implementado. Polling inicial pedidos/delivery 5 s, caixa 10 s, produtos 15 s (ajustar/pausar e medir); não estender sessão por polling. Contingência em papel, sem prometer offline automático.

Autenticação local aprovada: identificador `nome.sobrenome` normalizado por empresa; sessão opaca no servidor, cookie HttpOnly/Secure/SameSite, CSRF, rotação e revogação. Senha: Argon2id, mínimo 8 com número e caractere especial, máximo 128, bloquear comuns/comprometidas; sem troca periódica automática. Provisória individual de uso único (24 h), troca obrigatória; redefinição pelo técnico e revogação. Inatividade 60 min, aviso 5 min, máximo 12 h; expiração não fecha caixa. RBAC com múltiplos perfis, negar por padrão, autoridade no backend e MFA técnico. OIDC/passkeys futuros.

Dispositivos: identificar/monitorar todos; autorização prévia dos operacionais conforme política aprovada (gerente/recepção/atendimento); acesso remoto de proprietários com restrições sensíveis; técnico com dispositivo autorizado e MFA. Motoboy futuro consulta própria, monitorado, sem impor autorização prévia inicial. Revogar dispositivo e sessões, registrar eventos e permitir autorização por responsável. Estação de impressão com identidade independente. Não usar identificação de navegador como única prova criptográfica.

## 6. Financeiro, módulos opcionais e dashboards

A base financeira existe no frontend, com dados fictícios. O financeiro inicial da pastelaria é simplificado; manter código de contas/transferências, mas desabilitar funcionalidade por empresa no MVP conforme decisão 06.12.21; backend também deve negar acesso. Não remover históricos. Núcleo financeiro reutilizável no futuro; caixa aprovado, vendas/recebimentos/taxas, recorrências e estornos têm responsabilidades separadas. Cadastro de módulos e menus com IDs estáveis, funcionalidades por empresa, permissões e registro de widgets; personalização avançada/White Label global não é dependência do MVP. Open Finance futuro opcional via parceiro adequado, consentimento e conciliação; não integrar banco agora.

## 7. Impressão e certificação

Escolha QZ Tray condicionada à homologação; Elgin i9 Full 2 SKU 2020. Duas vias automáticas por modalidade, fila persistente por via e outbox/intenção consistente com pedido. Assinatura no backend, validação de estação/empresa/tarefa/payload/replay, chave privada protegida e CA raiz fora das estações operacionais (apenas certificado público da CA distribuído). Não usar a PoC como serviço de produção. Bloqueio local manual e renovação sob mesma raiz demonstrados; revogação central, bloqueio via terminal e modo estrito pendentes. Estado incerto após falha exige verificação, sem reenviar às cegas. Aprovado requisito Administração Técnica → Certificados digitais. Alertas 30/15/7 dias são proposta de política, não automação instalada.

## 8. Compatibilidade com a ERP Company

| Aplicar agora | Preparar / deixar para depois |
|---|---|
| Banco e credencial por empresa, escopo por unidade | ERP Master global e provisionamento central |
| Contratos de domínio e interfaces locais | Extração de bibliotecas, monorepo e catálogo global |
| Autenticação e administração locais | Identidade global, licenças e portal comercial |
| Marca FoodManager, menus coerentes e flags | White Label/editor completo e modelos multissetoriais |
| Segurança, backups, observabilidade | Integração/migração DanceManager autorizada separadamente |

## 9. Divergências e decisões que não podem ser inventadas

O documento de 10/12 é histórico: saldo inicial/reforços de caixa, quantidade de vias e nomes de abas possuem revisões posteriores. Ver `docs/requirements/REQUIREMENTS.md` e preservar o original. Provedor/plano, preços do cardápio, remuneração de entregadores, matriz de permissões completa e detalhes fiscais permanecem pendentes. A decisão de MongoDB central é referência sujeita a prova de conceito, não promessa de capacidade de um plano. Commit 19: fundação local com Express 5.3.0 declarado, JS ESM, configuração validada, /api/v1/health, Problem Details e entrada HTTP. Restrição temporária a 127.0.0.1 e development/test; não expor em rede. Banco, autenticação e integração não implementados. Node 24 LTS referência; série 26 admitida para verificação local. Lockfile e integração HTTP pendentes por EAI_AGAIN no npm. Ver backend/README.md e docs/validation/COMMIT19.md.
