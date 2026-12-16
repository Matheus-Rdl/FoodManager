<!-- ERP COMPANY — FOODMANAGER
@file docs/validation/COMMIT20.md
@module Documentation
@layer Documentation
@description EN: Delivery and validation evidence / PT: Evidências da entrega e validação
@author ERP Company (elaboração assistida)
@created 2026-12-16
@lastModified 2026-12-16
@version 1.0.0
@status Development
@scope MVP
@erpCore Adaptable
@history 2026-12-16 | 1.0.0 | ERP Company | DOCS | Initial delivery / Entrega inicial
-->
# Commit 20 — MongoDB e isolamento empresarial
Data: 16/12/2026 | Backend 0.2.0 | Entrega incremental, homologação pendente.

## Estado e decisões
Escopo aprovado pelo responsável nesta conversa, após esclarecer que DanceManager não será usado. Referência anterior 8139a48 informada pelo responsável; sem Git remoto ou acesso ao repositório local Windows. Base de trabalho backend(5).zip, backend 0.1.0, lockfile verificado. Commit 19: aceite autorizado pelo responsável; 32/32 comprovados em log local; demais testes confirmados pelo responsável, sem logs detalhados. Fontes atualizadas segundo confirmação do responsável; cópias disponíveis neste ambiente ainda refletem revisão anterior. Nenhuma substituição automática de documentos feita aqui.

A fundação usa MongoDB driver 7.10.1, escolhido após consulta npm view; mantém Express 5.3.0. Lockfile gerado de instalação npm real; nenhuma versão das dependências existentes foi modificada. Implementação local e sintética: somente localhost 127.0.0.1:27018, directConnection, prefixo foodmanager_test_, no máximo 8 empresas, credenciais e bancos distintos. Registro por ambiente do servidor, sem dados comerciais ou seleção de empresa por requisição. Provedor, RPO/RTO, cofre de segredos, autenticação, provisionamento de produção, TLS e ERP Master permanecem evoluções pendentes, sem mudança de arquitetura central aprovada. O ambiente local dedicado e limites do registro são decisões de implementação provisórias.

## Evidências
Ambiente isolado Linux, Node 24.24.0, npm 11.21.3.
| Comando ou verificação | Resultado |
|---|---|
| npm ci --offline (antes da instalação online) | ENOTCACHED, pacote wrappy não estava em cache |
| npm view mongodb version | 7.10.1 |
| npm install --save-exact mongodb@7.10.1 --no-audit --no-fund | 77 pacotes instalados |
| npm install --package-lock-only --ignore-scripts --no-audit --no-fund | Lockfile atualizado |
| npm run check | 11/11 arquivos JS sem erro de sintaxe |
| npm test | 53/53 aprovados, zero falhas, zero ignorados; 41 unitários, 12 HTTP |
| npm audit --omit=dev | 0 vulnerabilidades reportadas pelo npm nesta execução |
| npm ci --offline após instalação e npm test | Instalação reproduzível a partir do lockfile; 53 testes novamente |
| npm start com registro vazio / health | HTTP 200, serviço foodmanager-backend |
| npm start com registro vazio / ready | HTTP 503, status unavailable |
| node src/index.js e SIGTERM | Código de saída 0 |
| Driver real com porta local de teste fechada (credencial sintética) | readiness false; conexão negada sem vazar erro |
| npm run test:mongodb | Não executado: servidor MongoDB indisponível, porta 27018 sem listener; teste preparado |
| frontend npm test/lint/build | Não reexecutados; frontend não fornecido nesta sessão e nenhum arquivo alterado |
| Node 26/Windows | Pendente de reexecução pelo responsável |

Os testes unitários de conexões empregam clientes simulados. Os testes HTTP usam Express real. A prova de autorização MongoDB exige duas credenciais e dois bancos sintéticos autenticados na instância dedicada; não se confunde com os 53 testes padrão. A porta fechada comprova somente falha segura, não isolamento. Não há banco de produção acessado nem dados reais manipulados.

## Manifesto incremental
- backend/.env.example — registro vazio, sem segredos
- backend/package.json — versão e scripts, driver fixado
- backend/package-lock.json — instalação real
- backend/README.md — configuração local, provisionamento e testes
- backend/src/app.js — readiness separada
- backend/src/config/environment.js — atualiza mensagem de limite local
- backend/src/index.js — gerencia ciclo de conexão
- backend/src/core/tenancy/registry.js — novo
- backend/src/core/database/connections.js — novo
- backend/tests/database.test.js — novo
- backend/tests/http.test.js — amplia casos HTTP
- backend/integration/mongodb.test.js — novo
- docs/validation/COMMIT20.md — novo

Exclusões: nenhuma. Nenhum .env, node_modules, ZIP de trabalho ou arquivo de outro sistema incluído.

## Próxima ação
1. Conferir estado local (git status, git log), aplicar incremental e executar npm ci, check, test e audit.
2. Se MongoDB Community e mongosh já estiverem disponíveis, criar instância isolada conforme README; se não, solicitar preparação do ambiente. Nunca usar produção.
3. Executar npm run test:mongodb, health, ready, fechamento e regressão frontend. Enviar saídas sanitizadas.
4. Registrar aceite somente após comprovação do isolamento real ou decisão explícita sobre pendências. Não chamar prova real de aprovada sem execução.
5. Commit sugerido: feat: implementa MongoDB e isolamento empresarial no FoodManager
6. Após aplicação e validação, substituir FoodManager_Roadmap.md, FoodManager_Changelog.md e 01_STATUS_E_CONTINUIDADE.md utilizando versões vigentes fornecidas pelo responsável. Manter demais fontes; não substituir por cópia anterior.
7. Propor Commit 21 para aprovação independente.
