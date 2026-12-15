<!-- ERP COMPANY — FOODMANAGER
@file FILE_REGISTRY.md
@module Documentation
@layer Documentation
@description EN: File registry and responsibility map / PT: Inventário de arquivos e responsabilidades
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 1.0.1
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
-->
# Inventário de arquivos e responsabilidades

**ERP Company · FoodManager | Versão documental 1.0.1 | 15/12/2026**  
**Marco:** Commit 18 aplicado por confirmação do responsável (hash e testes pós-aplicação pendentes); Commit 19 autorizado, implementação inicial entregue, instalação e validação HTTP pendentes. A versão documental não é a versão 1.0.0 do software.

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
