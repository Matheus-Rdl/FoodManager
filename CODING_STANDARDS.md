<!-- ERP COMPANY — FOODMANAGER
@file CODING_STANDARDS.md
@module Documentation
@layer Documentation
@description EN: Coding standards, metadata and conventions / PT: Padrões de código e documentação
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-22
@modifiedBy Matheus Rodrigues
@version 1.0.1
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-22 | 1.0.1 | Matheus Rodrigues | DOCS | Seven header history records / Sete registros de histórico no cabeçalho
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
-->
# Padrões de código e documentação

**ERP Company · FoodManager | Versão documental 1.0.1 | 22/12/2026**  
**Marco:** R21 — regra de sete históricos aprovada por Matheus Rodrigues em 22/12/2026. Base 6bba665; alteração documental candidata a QA, ainda sem commit. Versão documental independente da versão do software 0.19.1.

## 1. Regras de código

- JavaScript/JSX, módulos ESM, JSDoc quando esclarece contratos. PascalCase para componentes, camelCase para funções e variáveis, nomes técnicos em inglês, texto de UI e commits em português. Arquivos existentes não devem ser renomeados em massa; checar imports e capitalização em Linux.
- Frontend por feature, componentes globais reutilizáveis; separar apresentação de regras, dados e comunicação. Usar contexto/estado local e `fetch` central conforme arquitetura; não introduzir Redux ou dependência desnecessária. Chakra UI e tokens do tema são referências. Código compacto, legível, comentários significativos, não comentar cada linha óbvia.
- Backend modular: controller fino, serviços de negócio, validação e data access separados. Autorizar e validar no servidor. Não misturar lógica de domínio com integração externa; não usar dados do frontend como autoridade financeira.
- Datas e valores: instantes UTC; data de negócio local e competência explícita; centavos inteiros e validação dos limites. Não aceitar arredondamento binário indevido, duplicação, datas impossíveis ou valores inválidos silenciosamente. Casos de concorrência e retry cobertos por testes.
- Frontend atual usa dados demonstrativos. Não mover lógica de sessão em memória para produção sem persistência, autorização e validação. Não atualizar dependências sem motivo, impacto e aprovação.

## 2. Identificação dos arquivos próprios

Obrigatória para novos arquivos de código/documentação e aplicada progressivamente nos alterados, sem edição em massa dos 59 arquivos existentes. Use sintaxe compatível: `/* ... */` em JS/JSX/MJS/CSS, `<!-- ... -->` em HTML/Markdown, preservando shebang ou diretivas quando necessário. JSON/lockfile não admitem comentários: registrar metadados no FILE_REGISTRY. Não editar arquivos gerados/terceiros para inserir cabeçalho. Não inventar autor, data, versão, escopo ou histórico anterior desconhecidos.

```javascript
/* ERP COMPANY — FOODMANAGER
 * @file example.js
 * @module Example
 * @layer Application
 * @description EN: Example responsibility.
 *              PT: Responsabilidade de exemplo.
 * @author <autor real ou não identificado>
 * @created <AAAA-MM-DD ou desconhecido>
 * @lastModified <AAAA-MM-DD>
 * @modifiedBy <responsável real>
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history <data> | <versão> | <autor> | INIT |
 *          Initial structure / Estrutura inicial
 */
```

O exemplo não é arquivo existente nem versão atribuída retroativamente. A versão é por arquivo, não a do produto. SemVer: MAJOR para quebra de contrato, MINOR para ampliação compatível, PATCH para correção; alterações documentais conforme impacto. Preservar criação e autoria original; atualização contém autor real e data. Histórico no cabeçalho: até sete entradas, mais recente primeiro (incluindo a alteração atual). Ao exceder sete, preservar integralmente as entradas excedentes, por caminho de arquivo, no FILE_REGISTRY.md. Recuperar registros anteriores comprovados, sem inventar datas, autores ou versões. Arquivamento não comprova commit: distinguir registro de arquivo, entrega, aplicação, commit confirmado e homologação. Git, inventário e changelog preservam a rastreabilidade; não reescrever commits antigos. Conferir inventário com os arquivos reais antes de cada entrega e sinalizar lacunas e divergências.

| Campo | Valores / uso |
|---|---|
| @status | Active, Development, Experimental, Deprecated, Disabled, Legacy |
| @scope | MVP, futuro, experimental ou outro escopo aprovado explicitamente |
| @erpCore | Reusable, Adaptable, Specific, Core (somente componentes oficialmente reconhecidos como núcleo) |
| @layer | Camada real: UI, Domain, Application, Infrastructure, Test, Documentation etc. |

Tipos de histórico: INIT, FEAT, FIX, REFACTOR, STYLE, UI, PERF, SECURITY, DOCS, TEST, CHORE, BREAKING, DEPRECATED, REVERT. Não confundir `@erpCore Reusable` com biblioteca central já publicada. `@status Active` não é prova de homologação.

## 3. Comentários bilíngues

Documentar intenção e invariantes relevantes em inglês e português, especialmente regras de negócio, segurança, idempotência, conciliação, erro e contingência. Exemplo:

```javascript
/* EN: Repeated approval must not create another financial entry.
 * PT: Aprovar novamente não pode criar outro lançamento financeiro.
 */
```

Usar TODO/FIXME com contexto e condição de resolução. Não incluir segredos, dados privados nem instruções que exponham credenciais. Evitar comentários contraditórios com o código. Testes descrevem o comportamento esperado; preservar evidência dos testes reais.

## 4. UI, reutilização e nomenclatura

Identidade: primária #A83F28, acento #DD7449, sidebar #EAD8C5, fundo #FAF7F2, texto #292524. Financeiro: receitas #166534, despesas #B91C1C, pendências #92400E, transferências #475569. Conferir tokens existentes antes de criar novos. NavBar 80/250 px, header 70 px como referências históricas; preservar responsividade. Donuts, filtros, cards, tabelas, paginação e feedback são candidatos a reuso. Separar preferências visuais de permissões. Não criar componentes iguais com nomes divergentes; revisar funções de domínio e arredondamentos.

## 5. Qualidade e revisão

Testar unidade e invariantes (centavos, datas, origem, estornos, concorrência), integração quando backend existir, fluxos E2E e permissão em servidor antes de produção. `npm test`, `npm run lint` e `npm run build` em `frontend/`; registrar versões, comando, resultado e limitações. Testes Node nativos existentes; dependências futuras (Zod, Helmet, rate limiter, Pino, Supertest, Playwright etc.) introduzidas de forma incremental, com validação. Não alegar execução por existir um script.

## 6. Convenção de commits e arquivos

Conventional Commits: `docs: ...`, `feat(orders): ...`, `fix(financial): ...`, `test: ...`, `refactor: ...`, `chore: ...` em português no assunto. Um objetivo coerente por commit. ZIP incremental preserva raízes `frontend/`, `backend/` quando aplicável e arquivos documentais na raiz aprovada. Indicar arquivos novos/alterados/excluídos; não incluir `node_modules`, build, `.env`, credenciais ou ZIP de trabalho. Não aplicar estes padrões por reescrita de código anterior sem escopo e aprovação.
