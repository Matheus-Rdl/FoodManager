<!-- ERP COMPANY — FOODMANAGER
@file CHANGELOG.md
@module Documentation
@layer Documentation
@description EN: Delivery history and change log / PT: Histórico de entregas e decisões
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
# Histórico de entregas e decisões

**ERP Company · FoodManager | Versão documental 1.0.1 | 15/12/2026**  
**Marco:** Commit 18 aplicado por confirmação do responsável (hash e testes pós-aplicação pendentes); Commit 19 autorizado, implementação inicial entregue, instalação e validação HTTP pendentes. A versão documental não é a versão 1.0.0 do software.

## 1. Referência do desenvolvimento

Histórico consolidado do Documento Mestre, pacotes incrementais disponíveis e saída local de Git informada em 15/12/2026. Não são datas de commits recuperadas individualmente. SHA desconhecido é omitido, não inventado. A cópia atual de 59 fontes coincide com a anterior, mas não substitui um log completo do Git.

| Commit | Entrega histórica | Evidência / estado |
|---|---|---|
| 01 | Estrutura inicial | Histórico de entrega |
| 02 | Identidade visual | Pacote incremental disponível; histórico de entrega |
| 03 | NavBar e revisão | Pacote incremental disponível; histórico de entrega |
| 04 | Header | Pacote incremental disponível; histórico de entrega |
| 05 | Rotas | Pacote incremental disponível; histórico de entrega |
| 05A | Estrutura de testes nativos (node --test) | Histórico de entrega |
| 06 | Componentes reutilizáveis | Pacote incremental disponível; histórico de entrega |
| 07 | Início e páginas reservadas | Pacote incremental disponível; histórico de entrega |
| 08 | Arquitetura financeira | Pacote incremental disponível; histórico de entrega |
| 09 | Visão Geral financeira | Pacote incremental disponível; histórico de entrega |
| 10 | Lançamentos | Pacote incremental disponível; histórico de entrega |
| 11 | Drawer de lançamento | Pacote incremental disponível; histórico de entrega |
| 12 | Filtros e paginação | Pacote incremental disponível; histórico de entrega |
| 13 | Cadastro de contas e conciliação | Log local: `a2182c5` |
| 14 | Categorias e subcategorias | Pacote incremental disponível; histórico de entrega |
| 15 | Contas a pagar/receber e liquidações parciais | Log local: `d1e3e6a` |
| 16 | Movimentações, transferências e estornos | Log local: `f4533cb` |
| 17 | Evolução financeira e comparação entre períodos | Log local: `53b887e`; baseline validado |

## 2. 15/12/2026 — planejamento e validações antes do Commit 18

- Arquitetura do FoodManager revisada: 06.11.1 e 06.11.4 aguardam provedor/plano; demais decisões de arquitetura preservadas. Arquitetura central ERP Company v1.0 aprovada (8 capítulos, 138 itens); FoodManager primeiro, integração futura.
- PoC QZ Tray/ESC-POS: 9/9 grupos preliminares, 11/11 cenários de falha e 7/7 segurança em escopo experimental. T09 é grupo subdividido, não somar como testes independentes. Bloqueio manual original e renovação aceitos; INC-PRINT-001 sobre comando de bloqueio não resolvido. 07.04 adiada. Documentação experimental v0.1.1 preservada integralmente.
- Auditoria local do usuário: `53b887e` main, Node 26.13.1/npm 11.20.0, 201 testes aprovados, lint sem erros, build 6,32 s; alerta 806,63 kB (gzip 228,49 kB). Sem comprovação nova de homologação operacional.
- Fontes do projeto configuradas conforme confirmação do responsável; governança v1.1 e continuidade v1.0 vigentes na referência.

## 3. Commit 18 — Fundação documental

**Data da elaboração:** 15/12/2026. **Estado:** entregue e aplicado conforme confirmação do responsável; hash e testes após aplicação ainda não informados. Versão dos novos documentos 1.0.0. Mensagem proposta: `docs: consolida a arquitetura, o roadmap e os padrões técnicos do FoodManager`.

Adiciona guia de entrada, arquitetura, padrões, contribuição, histórico, inventário, roadmap, consolidação de requisitos e relatórios de baseline; inclui fontes integrais de referência e pacote histórico de impressão v0.1.1 (42 arquivos preservados). PDFs para consulta, MD para edição. Nenhum arquivo de código da aplicação, dependência ou banco foi alterado; scripts de PoC copiados como evidência, sem integração à aplicação.

Validação nesta sessão: 59/59 fontes idênticas, 14 testes recuperados, 201/201 testes em Node 22.16.0, lint e build tentados mas indisponíveis por ausência de executáveis instalados (código 127). Conferir aplicação local. O alerta de tamanho do bundle permanece como dívida técnica; tratar sob escopo aprovado, proposta Commit 27.

## 4. Próximas entregas

Commit 19 autorizado e entregue parcialmente: fundação local, instalação e HTTP pendentes. Commit 20 será proposto após validação local e confirmação de hash. A ordem dos demais commits é proposta no ROADMAP, sujeita à revisão de dependências. A versão do software não foi promovida para 1.0.0.

## 5. Commit 19 — Estrutura inicial do backend

15/12/2026: pacote backend 0.1.0, Express 5.3.0 declarado, ESM, configuração local, health, erros estruturados, testes unitários/HTTP preparados. Nenhuma alteração frontend ou banco. 24 testes unitários e 201 regressão frontend aprovados; sintaxe de 7 JS aprovada; HTTP bloqueado por instalação npm EAI_AGAIN, lockfile pendente; lint/build frontend não executáveis aqui. Node 22.16.0 no ambiente de testes, Node 24/26 a validar. Sem hash/aplicação confirmada do Commit 19. Mensagem proposta: `feat: implementa a estrutura inicial do backend do FoodManager`. Ver docs/validation/COMMIT19.md.
