<!-- ERP COMPANY — FOODMANAGER
@file CHANGELOG.md
@module Printing Core / documentação
@layer Documentation
@description Histórico de alterações e continuidade
@author ERP Company (elaboração assistida; revisão institucional pendente)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 0.1.0
@status Development — experimental
@scope Registro da documentação, decisões e pendências
@erpCore Adaptable
@history 2026-12-15 | 0.1.0 | DOCS | Initial consolidation / Consolidação inicial da PoC
-->
# Histórico de alterações e continuidade

**ERP Company · FoodManager | Versão 0.1.0 | 15/12/2026**  
Estado: documentação experimental, não homologada para produção. Responsável institucional pela revisão: a definir.

## 0.1.0 — 15/12/2026 — consolidação inicial experimental

Responsável editorial: ERP Company (elaboração assistida); revisão institucional pendente. Histórico do dia registrado sem atribuir commits não realizados.

| Sequência do dia | Realizado | Resultado |
|---|---|---|
| 07.02–07.03 | Instalação QZ, virtual PDF e Generic/Text Only, amostra RAW | Transporte comprovado |
| T05–T07 | CP850, raster de duas sacolas, duas vias | Arquivos binários preservados |
| T08 | Certificado demo, WSS 8181, impressão silenciosa e duas tarefas | Virtual validado |
| T09 | SQLite, idempotência, falha, persistência, estado incerto | Cenários experimentais aprovados |
| 07.07 | Aprovação das 12 decisões | QZ aberto + certificação própria, condicionados à homologação |
| 07.08.2 | PKI própria, raiz e folha, SHA512, backup override | Impressão silenciosa própria comprovada virtualmente |
| 07.08.3 | SEG-01 a SEG-07 | Validações experimentais; CLI block não efetivou, manual funcionou |
| Requisito novo | Administração Técnica → Certificados digitais | Visualização confirmada; detalhes a aprovar |
| Decisão de adiamento | 07.04 templates definitivos | Retomar antes da produção |
| 07.08.4 | Cinco manuais, índice, evidências e protótipos | Entrega documental v0.1.0; sem alteração original |

## Backlog de continuidade

| ID | Pendência / próximo passo | Momento / dependência |
|---|---|---|
| 08 | Roadmap de implementação e commits | Próximo passo de planejamento |
| 06.11.1/4 | Provedor/servidor e plano MongoDB Atlas | Informações do servidor; antes da infraestrutura real |
| 07.04 | Templates finais | Adiado; desenvolver antes de produção |
| 07.08.5 | Elgin física | Quando disponível |
| 07.08.6 | PC + tablet | Quando disponíveis; modelo tablet não confirmado |
| 07.08.7 | Fila MongoDB + adaptador QZ | Desenvolvimento; P0 antes de produção |
| SEC-PKI | Strict mode, expiração/confiança QZ, revogação central, CLI | Homologação de segurança; não assumir que bloqueio local basta |
| SEC-SIGN | Assinador definitivo restrito | Backend, autenticação, tenant e estação |
| ADM-CERT | Tela certificados digitais, alertas propostos, status por estação | Roadmap administração técnica; detalhar aprovação |
| DOC | Atualizar Documento Mestre e consolidar documentação 07.08.8 | Após revisão e novas evidências; não está feito |
| REQ | Questionário 69, cardápio, taxas/regiões, remuneração motoboys | Aguardando proprietários; também demais materiais previamente listados |

## Política de revisão proposta

- 0.x: fase experimental; 1.0.0: primeira documentação homologada; versões posteriores registram melhorias e mudanças incompatíveis conforme governança institucional.
- Atualizar cabeçalho, versão, data, responsável, decisão autorizadora, evidência, riscos, rollback, limitações e próximos passos; preservar histórico de incidentes.
- A cada instalação ou incidente, registrar versão de software, ambiente, ID da estação, estado do certificado, resultado e aceite. Não inserir dados privados.
- Não converter propostas em regras aprovadas sem decisão do responsável; não registrar validação antes de executar testes.

### Modelo de nova entrada

`AAAA-MM-DD | versão | tipo (DOCS/FIX/SECURITY/TEST/...) | responsável | referência | alteração e motivo | impacto | validações | limitações | próximo passo`.

Mensagem de commit sugerida quando o usuário decidir versionar apenas a documentação: `docs: consolidar prova de conceito de impressão e certificação`. Nenhum commit foi criado agora.
