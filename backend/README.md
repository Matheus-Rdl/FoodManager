<!-- ERP COMPANY — FOODMANAGER
@file backend/README.md
@module Documentation
@layer Documentation
@description EN: Backend foundation documentation / PT: Instalação e manutenção da fundação do backend
@author ERP Company (elaboração assistida)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 1.0.0
@status Development
@scope MVP
@erpCore Adaptable
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega
-->
# FoodManager — Backend local (Commit 19)

Versão inicial do pacote backend 0.1.0. Entrega parcial, pendente de instalação, lockfile e testes de integração reais. Não é versão de produção. O frontend continua independente, com dados demonstrativos. Não há banco, autenticação, CORS, parser de payload comercial, auditoria completa ou integração de impressão nesta etapa.

## 1. Pré-requisitos

Node 24 LTS é a referência aprovada. O package.json admite também a série 26 (ambiente do responsável, compatibilidade a verificar); os testes unitários isolados desta entrega executaram em Node 22.16.0, fora das séries-alvo. npm 10.9.2 no ambiente de testes; npm 11.20.0 informado localmente. Express 5.3.0 fixado como única dependência direta (referência pública: https://www.npmjs.com/package/express/v/5.3.0). Não atualizar o frontend, instalar dependências globalmente ou trocar Node automaticamente.

## 2. Instalação Windows/PowerShell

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

## 3. Verificação de funcionamento

Com o servidor ativo, em outro PowerShell:

```powershell
Invoke-RestMethod http://127.0.0.1:3001/api/v1/health | ConvertTo-Json
```

Resposta esperada HTTP 200:

```json
{"status":"ok","service":"foodmanager-backend"}
```

Abrir http://127.0.0.1:3001/api/v1/health no navegador é outra opção. Uma rota inexistente deve retornar HTTP 404 e `application/problem+json`; a resposta não revela URL fornecida ou pilha. A rota health verifica somente vitalidade do processo HTTP, não banco nem prontidão de operação. Para encerrar, usar Ctrl+C no terminal do servidor. Se a porta estiver ocupada, escolher outra porta válida em `.env` (ex.: 3002) e testar nela; nunca matar outro processo sem verificar.

## 4. Decisões locais e estrutura

- `src/config/environment.js`: configuração imutável, porta 1–65535, ambiente development/test, endereço IPv4 loopback 127.0.0.1. Recusa explicitamente produção, rede pública e dados inválidos; essas restrições são temporárias até a fundação de segurança aprovada.
- `src/core/http/problem.js`: erros 404/500 genéricos, Problem Details; quando headers enviados, delega ao Express. Logging estruturado, validação de payload, autenticação e demais controles ficam para commits posteriores.
- `src/app.js`: compõe aplicação sem socket, rota `/api/v1/health`, cache desabilitado, sem X-Powered-By, roteamento sensível a maiúsculas e barra final, trust proxy desativado.
- `src/index.js`: servidor HTTP local; limites de tempo e tratamento de porta ocupada; tenta encerramento gracioso em SIGINT/SIGTERM. Encerramento e start ainda precisam de teste local real.
- `tests/`: unitários e integração HTTP com Express. Sem mocks de Express para integração. Sem banco ou dados de cliente.
- `.gitignore`: exclui `.env`, dependências e artefatos locais. `package.json`: JS ESM, Express 5.3.0, scripts; lockfile pendente. Não criar pastas vazias.

## 5. Registro, regressão e próximo passo

Depois de validar backend, parar servidor e executar `npm test`, `npm run lint`, `npm run build` dentro de `frontend/`. Retornar à raiz, verificar `git status --short`, `git diff --cached --name-status` e enviar evidências. Não usar `git add .`: os ZIPs locais anteriores estão fora do escopo. Selecionar somente caminhos listados no manifesto e `backend/package-lock.json` gerado localmente; conferir staged antes de commitar. Não publicar. Mensagem prevista: `feat: implementa a estrutura inicial do backend do FoodManager`. Commit 20 exige aprovação independente e plano MongoDB/isolamento; não conectar produção.
