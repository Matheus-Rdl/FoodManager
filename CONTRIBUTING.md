<!-- ERP COMPANY — FOODMANAGER
@file CONTRIBUTING.md
@module Documentation
@layer Documentation
@description EN: Contribution, review and maintenance process / PT: Manual de desenvolvimento e manutenção
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 1.0.0
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
-->
# Manual de desenvolvimento e manutenção

**ERP Company · FoodManager | Versão documental 1.0.0 | 15/12/2026**  
**Marco:** Commit 18 autorizado para elaboração; entrega documental, aplicação e commit local ainda não confirmados. A versão documental não é a versão 1.0.0 do software.

## 1. Ciclo de entrega (obrigatório)

| Fase | Ação / evidência |
|---|---|
| 1. Retomada | Consultar fontes, roadmap e decisões; confirmar HEAD, branch, arquivos, banco quando aplicável |
| 2. Escopo | Objetivo, arquivos, dependências, riscos, testes, critérios de aprovação e efeito em outros módulos |
| 3. Autorização | Aprovação explícita para o escopo; não presumir aprovação dos próximos commits |
| 4. Implementação | Entrega incremental; preservar contratos, dados, requisitos e interfaces |
| 5. Validação | Testes reais e logs, lint/build; declarar bloqueios e casos manuais pendentes |
| 6. Entrega | ZIP somente arquivos necessários, caminhos, exclusões e Conventional Commit em português |
| 7. Aplicação | Usuário confirma arquivos aplicados, testes locais e hash quando houver |
| 8. Continuidade | Roadmap, changelog, status e fontes revisados; próximo passo explícito |

Não acessar GitHub/repositório remoto sem autorização. Consultas Git locais não publicam. Produção, banco, contratação, migração e mudanças de dependência exigem aprovação específica. Não resetar, limpar ou reverter alterações locais automaticamente.

## 2. Procedimento de aplicação deste Commit 18

1. Na raiz `C:\Projetos\FoodManager`, execute `git status --short` e confirme que o HEAD ainda é `53b887e` ou identifique mudanças posteriores. Guarde os documentos preexistentes e compare colisões antes de copiar. O ZIP atual de frontend contém somente `src/`; não substitua a pasta do projeto por ele.
2. Extraia `FoodManager_Commit_18.zip` na raiz do projeto, mantendo todos os caminhos. Não inserir o ZIP como arquivo versionado.
3. Dentro de `frontend/`, execute os três comandos de baseline, sem reinstalar dependências automaticamente.
4. Volte à raiz e revise os arquivos a incluir. O estado anteriormente informado contém exclusão de `frontend/frontend-foodmanager.zip` e novo `frontend/foodmanager-frontend.zip`; não stage esses arquivos. Se o Git já tiver outras alterações staged, pare e revise antes de prosseguir. Não usar `git add .`.

```powershell
cd C:\Projetos\FoodManager\frontend
npm test
npm run lint
npm run build
cd ..
git status --short
git diff --cached --name-status
```

Somente se os testes passarem e os caminhos abaixo forem exclusivamente da entrega revisada:

```powershell
git add -- README.md ARCHITECTURE.md CODING_STANDARDS.md CONTRIBUTING.md CHANGELOG.md FILE_REGISTRY.md ROADMAP.md docs
git diff --cached --name-status
git diff --cached --stat
```

Se `docs/` já contiver alterações não relacionadas, selecionar os arquivos específicos do manifesto em vez de adicionar a pasta inteira. Conferir a lista antes de confirmar. Depois da aceitação local:

```powershell
git commit -m "docs: consolida a arquitetura, o roadmap e os padrões técnicos do FoodManager"
git log -1 --oneline
git status --short
```

Não execute `git push` por causa deste manual. Publicação remota depende de autorização. Esses comandos são instruções para o responsável; não foram executados no repositório real pelo assistente.

## 3. Como fazer manutenção sem perder contexto

| Evento | Procedimento |
|---|---|
| Falha de aplicativo | Reproduzir com dados fictícios, registrar ambiente/versão/sintoma, isolar mudança e validar correção |
| Falha financeira | Preservar origem, identificadores, valores e trilha; conciliar antes/depois; não editar registros diretamente sem plano |
| Falha de impressão | Consultar manual de troubleshooting, identificar via/tarefa, evitar duplicidade em estado incerto |
| Incidente de certificado | Bloquear localmente quando aplicável, suspender assinatura comprometida, substituir, verificar estações, registrar incidente |
| Atualização de dependência | Avaliar impacto/compatibilidade, lockfile, testes e rollback; autorização prévia |
| Restauração | Isolar empresa e ambiente, testar backup, reconciliar operações posteriores, autorização e verificação |

Manutenção preventiva: verificar fila, estação, logs e certificados; revisão semanal de falhas e mensal de versões/backups/validade é proposta da documentação de impressão, não rotina automatizada. Alertas 30/15/7 dias dependem de política e implementação. Para procedimentos técnicos completos, ver pacote histórico de impressão.

## 4. Registro de incidente e entrega

Use ID, sistema, data, ambiente, versão/commit, impacto, sintomas, evidências sanitizadas, hipótese vs causa comprovada, ações, testes, recuperação, estado e próximo passo. Registro financeiro deve preservar original e correções vinculadas. Evitar dados pessoais desnecessários, logs com tokens, chaves, senhas ou credenciais. Manter originais de evidências em local protegido.

## 5. Fontes do projeto: atualização obrigatória

Após cada entrega ou decisão relevante, indicar **manter / adicionar / substituir**, arquivo, versão, motivo e responsável pela ação. Entregue não significa aplicado; aplicado não significa validado. Ao validar: atualizar roadmap, changelog e `01_STATUS_E_CONTINUIDADE.md`; mudanças de requisitos atualizam documento mestre e mapa quando afetado; mudança de governança atualiza `00_GOVERNANCA_E_PROCESSO.md`; decisões transversais vão ao chat ERP Company. Preservar versões antigas em repositório/arquivo local e uma vigente por documento nas Fontes. Não declarar que a atualização aconteceu sem confirmação.

## 6. Critérios de homologação antes da produção

Operação integral com cliente, concorrência PC/tablet, isolamento empresarial, segurança de acesso, impressão física e contingência, caixa e financeiro conciliados, restauração individual, tratamento fiscal e trabalhista aplicável validado, treinamento e aceitação dos responsáveis. Não confundir PoC, build local ou aprovação documental com homologação. DanceManager não é afetado por este commit.
