# FoodManager — Contexto de retomada

Data: 15/12/2026. Referência: alinhamento arquitetural ERP Company aprovado (8 capítulos, 138 decisões).

## Prioridade
Entregar FoodManager primeiro, pensando na ERP Company futura. Não aguardar ERP Master, monorepo, licenciamento central, Financeiro Core extraído ou migração do DanceManager. A arquitetura central é referência de compatibilidade, não autorização de reconstrução.

## Preservação
- Commit 17 é a referência de preservação, não confirmação do HEAD atual nem ordem de rollback.
- Manter roadmap próprio, requisitos aprovados, dados e entregas existentes.
- Antes de alterar código, verificar frontend/backend, branch, commits, alterações locais, dependências, builds/testes e estado real do banco. Não declarar teste realizado sem execução.
- Entregas incrementais autorizadas, Conventional Commits em português, ZIP apenas de arquivos novos/alterados quando usado, documentação e próximo passo.

## Princípios centrais aplicáveis quando compatíveis
- Empresa como unidade central; matriz e filiais no mesmo banco empresarial por padrão, com escopo por unidade.
- Banco individual e credencial restrita por empresa, inicialmente em cluster compartilhado; expansão futura por clusters/projetos. MongoDB referência inicial sujeita a validação; provedor/plano e RPO/RTO pendentes.
- Separar código de módulos, regras de origem e efeitos financeiros; idempotência, pagamentos divididos/parciais quando previstos, estornos rastreáveis e precisão monetária.
- Segurança, permissões no backend, isolamento, backups restauráveis, auditoria e ambientes separados antes de produção. Identidade global e ERP Master são objetivos futuros; não substituir automaticamente autenticação local aprovada.
- Preservar identidade FoodManager. Monorepo modular é hipótese futura; não reorganizar repositórios agora.

## Retomada proposta
1. Recuperar e conferir o roadmap FoodManager e o estado real do Commit 17 ou posteriores.
2. Revisar as pendências do cliente: questionário dos proprietários, cardápio, regiões/taxas de delivery e remuneração dos entregadores, sem supor respostas já recebidas.
3. Identificar o que está implementado, validado, pendente ou bloqueado.
4. Priorizar o fluxo real de atendimento, pedido, pagamento, cozinha, delivery, caixa e financeiro conforme requisitos aprovados.
5. Apresentar a próxima entrega/commit para aprovação, com arquivos afetados e testes previstos.
6. Validar operação, segurança e recuperação antes de homologar e implantar.

Nenhuma mudança de código ou banco foi realizada neste alinhamento. Não há autorização automática para implementar, contratar infraestrutura ou publicar. Divergências arquiteturais centrais devem ser discutidas no chat ERP Company; questões operacionais permanecem no FoodManager. DanceManager segue manutenção independente em produção.
