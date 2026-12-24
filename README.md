<!-- ERP COMPANY — FOODMANAGER
@file README.md
@module Documentation
@layer Documentation
@description EN: Project overview and quick start / PT: FoodManager — guia de entrada
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-23
@modifiedBy Matheus Rodrigues
@version 1.0.3
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-23 | 1.0.3 | Matheus Rodrigues | DOCS | Release 0.21.0 candidate and cash QA records / Candidata 0.21.0 e registros de QA do Caixa
@history 2026-12-22 | 1.0.2 | Matheus Rodrigues | DOCS | Release candidate and confirmed module acceptance / Candidata de versão e aceite confirmado do módulo
@history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
-->

## Atualização R42 — estado vigente

**R42 — 23/12/2026 — candidata 0.21.0, etapa 33.5 autorizada.** Última versão confirmada 0.20.0; HEAD informado `91127d39b66fb1d288aaf05e13fa3ff8287cab8a` (`test(caixa): consolida homologacao integrada`), main, árvore limpa e referências locais do remoto alinhadas. Base de 337 arquivos reconstruída do Git archive `1f7d3d4` + R38 + R40; CRC e SHA-256 dos manifestos conferidos. Equivalência integral ao HEAD local exige preflight; R40 foi aplicada manualmente e a saída dos nove hashes não foi enviada. Matheus autorizou 33.5. Frontend e backend candidatos 0.21.0, manifests e lockfiles gerados por `npm version` sem tag, scripts de ciclo de vida ou atualização de dependências; identidade de todas as demais propriedades JSON conferida. Nenhuma alteração de código comercial, scripts npm, dependências resolvidas, layout, schema, coleção, índice, migração ou produção.

**Estado e QA:** 33.1 prévia visual, 33.2 backend e sessão compartilhada (`1f7d3d4`), 33.3 integração com Cardápio (`ce0551d`) e 33.4 QA integrado (`91127d3`) tecnicamente encerradas. R39: 833/833 execuções locais sobrepostas, sintaxe/lint/build e MongoDB/navegador aprovados. R41: 36/36 execuções locais (23 Caixa, 6 Lab, 7 integradas), sintaxe e build aprovados; aceite rápido 5/5 confirmado, incluindo abertura, restauração de produto/acréscimo, bloqueios preservados, recarga e navegação. Não somar suítes. Homologação manual integral C01–C15, tablet físico, limpeza do Lab e aceite de cliente não comprovados; não marcar como aprovados. Build anterior Vite 8.4.1 com aviso de bundle 751,93 kB, não bloqueante. Falhas antes/depois da inserção e recriação HTTP aprovadas em MongoDB isolado; não equivalem a failover físico do banco, desligamento do SO ou recuperação agendada em produção. Medição BSON: 1.951 bytes para dois itens reais; 5.648.617 bytes para 10.000 itens sintéticos (33,67% de 16 MiB), não é teste de carga. Preservar R38–R41 e evidências originais.

**Fronteira funcional:** um expediente operacional por unidade, login individual, direitos 77/78/81 e veto efetivo, solicitação pela recepção, abertura por autorização explícita, data operacional permanece após meia-noite, sem valor inicial nem reforços/retiradas genéricos no MVP. Abertura persistida restaura somente ativos `next` bloqueados antes do instante de abertura, com revisão e marcador idempotente; não restaura manual, pending, inativos ou bloqueios no mesmo expediente. Duas gravações distintas, sem atomicidade entre Caixa e catálogo; recuperação por consulta, nunca repetir POST incerto. Não retroagir restauração a expedientes legados. Não usar versão antiga sobre eventos novos sem compatibilidade e estratégia aprovada. Venda, pagamentos, impressão comercial, encerramento/conferência e integração financeira ainda não disponíveis neste escopo. Sem nova autorização de produção.

**Continuidade:** 33.5 candidata, aplicação, QA da versão e commit pendentes; 80% técnico (4/5), não percentual de prontidão comercial. Após fechamento, planejar 34 (PDV PC/tablet, Salão/Viagem/Delivery), 35 (carrinho, adicionais e cálculo no servidor), 36 (pedidos e numeração), 37 (pagamentos e alterações); revalidar disponibilidade e preservar snapshots por inclusão, conciliar restauração antes de venda/fechamento e resolver consistência da intenção de impressão antes de 36. Preservar 38–71, R29, pendências Equipe/28.2, histórico de preços, agendamentos e gestão coletiva adiados. Meta 04/01/2027, risco alto. R37 documental externo não recuperado; não substituir Fontes integrais mais novas por cópias antigas. Histórico abaixo preservado e superado apenas quanto ao estado corrente.

---

# Guia de entrada — estado vigente R27

**ERP Company · FoodManager | Versão documental 1.0.2 | 22/12/2026**

Produtos, Acréscimos, Preços e Cardápio: 31.1–32.2 commitados; aceite funcional do Cardápio e atualização das Fontes R26 confirmados pelo responsável em 22/12/2026. QA local da base 0.19.1: 814/814 execuções aprovadas, com sobreposição; frontend 364, backend 336, MongoDB 26, QA rápido 76, fixtures Lab 6, MongoDB Produtos 3 e navegador integrado 3. Lint, build e Lab aprovados; aviso de bundle 750,94 kB não bloqueante. Não somar resultados de outras revisões.

32.3 autorizado: versão do produto 0.20.0 preparada nesta entrega candidata a QA. Frontend e backend devem ser aplicados juntos. A versão 0.19.1 continua sendo a última confirmada no Git até a aplicação, validação e novo commit. Base informada `a4708b67d2aa92ac66a59085a0a4edb72e546104`; reconstrução ZIP 6bba665 + R21 + 32.1 + 32.2, hashes dos manifestos conferidos e 321 caminhos coincidentes com a cópia de trabalho. Preflight obrigatório; não equivale a conferir HEAD integral do PC. Sem consulta remota, mudança de lógica, dependências, schema, migração ou implantação.

Próximo: 33 — abertura e sessão compartilhada do Caixa, data operacional e bloqueios. Restaurar `next` somente por abertura real posterior, confiável e idempotente; não restaurar `manual`, `pending`, inativos nem no mesmo expediente. 34–37: PDV, carrinho, pedidos e pagamentos; revalidar disponibilidade no servidor e preservar snapshots de preço por inclusão. Sem bloqueio de venda real ou restauração automática já integrados. Manter 38–71 e prazo operacional 04/01/2027 (risco alto); sem autorização de produção. Pendências de Equipe e 21 cenários 28.2, agendamentos 30.5.6, gestão coletiva 30.6 e consulta visual de histórico de preços, gráfico e reajuste coletivo mantidos; não cancelados.

A interface financeira demonstrativa ainda não é persistência financeira real. Consulte `backend/README.md`, `frontend/README.md`, `ROADMAP.md`, `CHANGELOG.md` e `FILE_REGISTRY.md` para o estado atual.

---

## Documento anterior integral preservado (histórico)

# FoodManager — guia de entrada

**ERP Company · FoodManager | Versão documental 1.0.1 | 15/12/2026**  
**Marco:** Commit 18 aplicado por confirmação do responsável (hash e testes pós-aplicação pendentes); Commit 19 autorizado, implementação inicial entregue, instalação e validação HTTP pendentes. A versão documental não é a versão 1.0.0 do software.

## 1. O que é o FoodManager

Solução de gestão de estabelecimentos de alimentação, com atendimento, PDV, pedidos, cozinha, caixa, delivery, produtos, pessoas, compras e financeiro. Primeiro estabelecimento de referência: Pastelaria Dois Irmãos. O produto preserva sua identidade e autonomia operacional; futura integração à ERP Company não condiciona a primeira entrega.

**Hoje:** interface React/Chakra e financeiro demonstrativo em memória. A fundação local do backend foi entregue no Commit 19; Express ainda não instalado nem validado por HTTP. As páginas reservadas não são módulos funcionais. Não utilizar dados de demonstração para operação real.

## 2. Onde encontrar cada informação

| Preciso de… | Arquivo |
|---|---|
| Arquitetura, fronteiras e decisões | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Requisitos e regras vigentes | [docs/requirements/REQUIREMENTS.md](docs/requirements/REQUIREMENTS.md) |
| Organização e padrões de código | [CODING_STANDARDS.md](CODING_STANDARDS.md) |
| Processo de entrega e manutenção | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Histórico de commits | [CHANGELOG.md](CHANGELOG.md) |
| Inventário técnico | [FILE_REGISTRY.md](FILE_REGISTRY.md) |
| Plano completo até produção | [ROADMAP.md](ROADMAP.md) |
| Instalação, certificação e manutenção da impressão | [Guia da PoC](docs/printing/ERPCompany_Printing_Docs_v0.1.1/README.md) |
| Evidência de auditoria | [docs/validation/BASELINE_COMMIT17.md](docs/validation/BASELINE_COMMIT17.md) |
| Referências integrais e históricas | [docs/references/INDEX.md](docs/references/INDEX.md) |

Versões PDF em `docs/pdf/` são fotografias documentais do Commit 18; para status vigente, consultar Markdown. O pacote histórico de impressão mantém seus próprios Markdown, PDF, evidências e protótipos originais, com caminhos internos preservados.

## 3. Pré-requisitos e execução local

O ambiente confirmado pelo responsável foi Windows/PowerShell, Node 26.13.1 e npm 11.20.0. A referência aprovada para o futuro backend é Node 24 LTS; não trocar a versão atual do frontend sem teste de compatibilidade. O lockfile fornecido contém React 19.3.1, Chakra 3.38.0, Vite 8.4.1, React Router 7.18.7 e ESLint 10.16.0. Preservar o lockfile.

Na raiz do projeto não existe `package.json` no estado informado. Executar os comandos na pasta `frontend/`:

```powershell
cd C:\Projetos\FoodManager\frontend
npm test
npm run lint
npm run build
npm run dev
```

`npm run dev` inicia o servidor de desenvolvimento; não é publicação. Se as dependências estiverem ausentes, verificar a versão do Node e o `package-lock.json`; `npm ci` é o procedimento de instalação reproduzível quando autorizado, não `npm update`. Pode baixar pacotes e recriar `node_modules`. Não executado nesta entrega. `npm run preview` serve para inspecionar o build local, não é configuração de produção.

## 4. Estrutura do projeto e futuro

| Caminho | Estado / finalidade |
|---|---|
| `frontend/src/` | 59 arquivos-fonte no ZIP atual; aplicativo existente |
| `frontend/tests/` | 14 arquivos recuperados dos pacotes incrementais |
| `frontend/package*.json` | Dependências e scripts (cópia separada disponível) |
| `backend/` | Fundação inicial entregue no Commit 19; instalação e validação pendentes |
| `docs/` | Documentos, referências, validação e PoC preservada |

Na instalação documental, extrair apenas o conteúdo do ZIP na raiz `C:\Projetos\FoodManager`. Conferir colisões de nomes antes de copiar; não sobrescrever arquivos preexistentes sem revisar. Não copiar ZIPs de trabalho para o commit. Não excluir nem renomear `frontend/` ou `Z-codigo-IA`.

## 5. Validação e segurança

O baseline local informado em 15/12: Commit 17 `53b887e`, branch `main`, 201/201 testes, lint sem erros e build em 6,32 s com aviso de tamanho JS. Nesta entrega, 59/59 fontes comparadas com `Frontend(3).zip` e testes reexecutados em cópia isolada. Lint/build não reexecutáveis aqui sem dependências; não instalar ou atualizar silenciosamente. Consulte o relatório de baseline.

Não publicar, usar em produção ou conectar bancos de clientes com este pacote. A PoC de impressão não substitui testes físicos, autorização do assinador, revogação centralizada e homologação. Segredos jamais entram na documentação, código ou arquivos de teste versionados.

## 6. Próximo passo

Commit 18 aplicado por confirmação. Instalar e validar o backend conforme [backend/README.md](backend/README.md); evidências em [docs/validation/COMMIT19.md](docs/validation/COMMIT19.md). Commit 20 depende de aceite e aprovação separada. Seguir [ROADMAP.md](ROADMAP.md) e o registro de continuidade das Fontes do projeto.
