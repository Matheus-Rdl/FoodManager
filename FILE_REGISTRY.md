<!-- ERP COMPANY — FOODMANAGER
@file FILE_REGISTRY.md
@module Documentation
@layer Documentation
@description EN: File registry and responsibility map / PT: Inventário de arquivos e responsabilidades
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-22
@modifiedBy Matheus Rodrigues
@version 1.1.0
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-22 | 1.1.0 | Matheus Rodrigues | DOCS | Extra integration file inventory / Inventário de arquivos da integração de acréscimos
@history 2026-12-21 | 1.0.6 | Matheus Rodrigues | FIX | Integrated browser test locators / Seletores do teste integrado de navegador
@history 2026-12-21 | 1.0.5 | Matheus Rodrigues | FEAT | Product integration / Integração de produtos
@history 2026-12-21 | 1.0.4 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
@history 2026-12-21 | 1.0.3 | Matheus Rodrigues | FIX | Floating product actions / Acoes flutuantes de produtos
@history 2026-12-21 | 1.0.2 | Matheus Rodrigues | DOCS | Product preview / Prévia de produtos
-->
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
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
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
@history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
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
