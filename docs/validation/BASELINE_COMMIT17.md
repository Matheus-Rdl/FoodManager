<!-- ERP COMPANY — FOODMANAGER
@file docs/validation/BASELINE_COMMIT17.md
@module Documentation
@layer Documentation
@description EN: Baseline validation and evidence / PT: Relatório de baseline e validação — Commit 17/18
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
# Relatório de baseline e validação — Commit 17/18

**ERP Company · FoodManager | Versão documental 1.0.0 | 15/12/2026**  
**Marco:** Commit 18 autorizado para elaboração; entrega documental, aplicação e commit local ainda não confirmados. A versão documental não é a versão 1.0.0 do software.

## 1. Evidência local informada pelo responsável (15/12/2026)

| Item | Resultado |
|---|---|
| Branch e HEAD | main, `53b887e` (Commit 17) |
| Referências Git | origin/main e origin/HEAD locais coincidiam com HEAD; sem consulta remota |
| Alterações locais | D `frontend/frontend-foodmanager.zip`; ?? `frontend/foodmanager-frontend.zip` |
| Ambiente local | Node v26.13.1; npm 11.20.0 |
| npm test | 201 testes, 201 pass, 0 fail, 0 skipped, 2262,5879 ms |
| npm run lint | ESLint sem erros reportados |
| npm run build | Vite 8.4.1, 2048 módulos, 6,32 s |
| Bundle | JS 806,63 kB / gzip 228,49 kB; CSS 7,41 kB / gzip 2,00 kB; aviso chunks > 500 kB |

O aviso de bundle não é erro de build; registrar como dívida técnica a medir. Proposta de tratar no Commit 27. Este resultado é do computador do usuário antes da entrega, não pós-aplicação do Commit 18.

## 2. Verificações nesta elaboração documental

- `frontend(4).zip`: 86 entradas incluindo diretórios; 59 arquivos `src/`, ZIP sem erro CRC. Comparado com `Frontend(3).zip`: mesmos 59 caminhos e bytes, zero divergências. Não contém package.json, lockfile nem testes; não presumir projeto completo.
- Configuração recuperada de `foodmanager-frontend.zip` (5 arquivos) e 14 arquivos de testes de pacotes 05A–17 (revisão de navigation em 07). Cópia isolada fora dos originais; não alterar o ZIP do usuário. Os arquivos de fonte continuam idênticos.
- Execução em cópia isolada, Node v22.16.0, npm 10.9.2. Comandos `npm test`, `npm run lint`, `npm run build` no diretório `frontend/` reconstruído; nenhum acesso remoto nem instalação.

| Comando | Resultado nesta sessão |
|---|---|
| `npm test` | Código 0; 201 aprovados; 0 falhas, 0 ignorados; 692,331515 ms |
| `npm run lint` | Código 127; `eslint: not found` (dependências não instaladas) |
| `npm run build` | Código 127; `vite: not found` (dependências não instaladas) |

Logs brutos: `commit18-baseline-tests.txt`, `commit18-baseline-lint.txt`, `commit18-baseline-build.txt`. O ambiente de teste do assistente não equivale ao Node local de produção. Os logs preservam a execução de baseline, não simulam homologação.

## 3. Limites da auditoria

Não houve inspeção do diretório raiz completo do computador do responsável, repositório remoto, backend FoodManager, banco, configuração de hospedagem, impressão física ou operação real. Não reexecutados testes QZ nesta entrega; evidências de impressão históricas preservadas. Não há alterações de aplicação neste ZIP. Arquivos de documentação novos conforme listagem anterior da raiz; revisar colisões se existirem documentos locais não enviados. Testes de navegador, backend, concorrência real, isolamento, restauração, certificado/estação e homologação ficam pendentes.

## 4. Verificação após aplicar

Na raiz, conferir o status e caminhos; no frontend repetir teste, lint e build. Registrar resultados, verificar que só arquivos documentais (e protótipos históricos) foram incluídos; confirmar SHA do Commit 18. As alterações locais dos dois ZIPs não entram no commit por inferência. Próximo passo após aceite: escopo do Commit 19.
