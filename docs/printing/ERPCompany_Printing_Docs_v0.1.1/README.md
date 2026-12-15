<!-- ERP COMPANY — FOODMANAGER
@file README.md
@module Printing Core / documentação
@layer Documentation
@description Índice e guia rápido — infraestrutura de impressão
@author ERP Company (elaboração assistida; revisão institucional pendente)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 0.1.0
@status Development — experimental
@scope PoC etapa 07; manutenção e continuidade
@erpCore Adaptable
@history 2026-12-15 | 0.1.0 | DOCS | Initial consolidation / Consolidação inicial da PoC
-->
# Índice e guia rápido — infraestrutura de impressão

**ERP Company · FoodManager | Versão 0.1.0 | 15/12/2026**  
Estado: documentação experimental, não homologada para produção. Responsável institucional pela revisão: a definir.

## Comece aqui

Este pacote registra a jornada de 15/12/2026, para que um novo desenvolvedor ou responsável técnico consiga reproduzir os testes, entender as decisões e saber o que manter. Não é um instalador de produção nem um commit do produto. O FoodManager permanece no Commit 17 conforme o histórico do projeto; nenhum código original foi alterado nesta entrega.

| Quero saber… | Abra |
|---|---|
| O que fizemos hoje e quais testes passaram? | [Relatório de testes](docs/printing/PRINTING_TEST_REPORT.md) |
| Por que existe certificação? Como emitir, renovar e substituir? | [Manual de certificação](docs/printing/CERTIFICATION_GUIDE.md) |
| Como instalar uma nova estação e testar a impressora? | [Manual de instalação](docs/printing/PRINTING_SETUP.md) |
| Como corrigir erros e manter o serviço funcionando? | [Solução de problemas e manutenção](docs/printing/TROUBLESHOOTING.md) |
| O que mudou e o que ainda falta fazer? | [Histórico e pendências](docs/printing/CHANGELOG.md) |
| Quais arquivos comprovam os testes? | [Manifesto de evidências](evidence/MANIFEST.md) |
| Como reproduzir os protótipos? | [Instruções de reprodução](poc/README.md) |

## Resumo de 15/12/2026

- Escolha aprovada: QZ Tray de código aberto, com certificação própria, sem contratação Premium nesta fase, condicionada à homologação. Elgin i9 Full 2, SKU 2020, referência física; bobina 80 mm. Estação centralizada na recepção. Tablet envia pedidos ao backend, sem QZ Tray local.
- 9/9 grupos preliminares T01–T09, 11/11 cenários T09 e 7/7 cenários SEG concluídos no escopo experimental informado no chat. T09 é subdivisão de T01–T09; não somar como testes independentes. O relatório distingue evidência direta, confirmação do usuário e reexecução.
- Revalidação desta entrega: 9 comparações de arquivos idênticas, autoteste T09 9/9 com Node 22.16.0 e transporte simulado.
- CA própria, assinatura RSA/SHA-512, renovação sob a mesma raiz e bloqueio manual local demonstrados. Comando `--block` não efetivou o bloqueio no caso observado; revogação centralizada e modo estrito ainda não homologados.
- Custos de licenças de impressão registrados: R$ 0,00 até esta fase (não inclui trabalho, hardware, hospedagem ou manutenção).

## Estado atual e próximos passos

07.04 (templates finais) adiada a pedido do usuário, antes da produção; 07.08.4 documentação inicial entregue; 07.08.5–7 (Elgin física, PC/tablet, MongoDB + QZ) pendentes; 07.08.8 consolidação final depois da homologação. A etapa 08 pode começar como planejamento, sem liberar implantação. 06.11.1 (provedores/servidor) e 06.11.4 (plano Atlas) seguem adiadas. Documento Mestre geral não alterado.

Requisito confirmado: Administração Técnica → Certificados digitais. Alertas 30/15/7 dias e gestão central de revogação são propostas a detalhar/aprovar. Não presumir implementação.

## Como manter este conjunto

Mantenha os arquivos Markdown sob controle de versão; a cada mudança registre data, responsável real, motivo, impacto, testes, evidências e próximo passo. Não reescreva resultados históricos; acrescente nova execução. Atualize o índice e o CHANGELOG. Use versões 0.x enquanto experimental; 1.0.0 somente após aceite institucional e homologação. A localização `docs/printing/` é uma proposta de organização reutilizável; não foi inserida automaticamente no repositório.

**Segurança:** não inclua chaves privadas, senhas, tokens, dumps operacionais, certificados de produção ou dados de clientes no pacote. Os binários e protótipos são fictícios/experimentais e devem rodar somente em ambiente local isolado. Não copiar a CA experimental para clientes.
