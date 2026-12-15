# FoodManager — Mapa de módulos e navegação

**Versão:** 1.0 (proposta para revisão) | **Data:** 10/12/2026
**Referência:** FoodManager_Contexto_Mestre.md v1.0, especialmente seções 1–12 e 14–17.
**Estabelecimento de referência:** Pastelaria Dois Irmãos. Identidade híbrida: empresa em destaque, FoodManager discreto.
**Estado:** implementação pausada no Commit 17 informado. Nenhum código alterado ou auditado nesta etapa.

## 1. Princípios de navegação

- Quatro grupos de menu: Operacional, Gestão, Administrativo e Sistema.
- Login, troca de senha provisória e perfil pessoal são acessos transversais, não módulos do menu.
- Menu lateral recolhível; subpáginas por abas horizontais quando fizer sentido. Respeitar o padrão visual registrado no Documento Mestre.
- Não criar cadastro permanente de clientes. Dados de entrega ficam vinculados ao pedido, com acesso e retenção adequados.
- A mesma informação tem uma origem única. Outras telas consultam a origem ou mostram resumos, não criam registros duplicados.
- Permissões por papel e ação, inclusive no backend. Os agrupamentos visuais não concedem permissões. Matriz final pendente.
- Prioridades propostas: P0 essencial, P1 importante, P2 evolução. Não são autorização de desenvolvimento nem escopo final de produção.

## 2. Árvore de navegação proposta

| Grupo / módulo | Páginas e ações principais | Prioridade | Estado histórico / ação |
|---|---|---|---|
| Operacional / Visão Geral | Resumo operacional, pedidos, caixa, delivery, atenção, atalhos autorizados | P1 (atalhos básicos P0) | Home histórica; adaptar |
| Operacional / PDV | Novo pedido, pesquisa, categorias/recheio, cards/lista, carrinho, modalidade, pagamento misto, seleção da maquininha | P0 | Criar funcionalidade operacional |
| Operacional / Pedidos | Em andamento, histórico, detalhes, alteração, cancelamento, reimpressão | P0 | Criar |
| Operacional / Caixa | Caixa atual, abertura, movimentações operacionais, conferência, encerramento, aprovação, histórico e detalhes | P0 | Criar; distinto de gestão bancária |
| Operacional / Delivery | Central de entregas, atribuição, troco, maquininhas, prestação de contas, divergências, apuração semanal e pagamentos | P0 | Criar; cálculo depende da planilha |
| Gestão / Produtos | Lista, cadastro, disponibilidade, detalhes e histórico de preços/vendas | P0 | Criar; cadastro real depende do cardápio |
| Gestão / Pessoas | Lista, perfil, funções, vínculo, acesso, pagamentos, adiantamentos, pró-labore e retiradas, histórico | P0/P1 | Criar; regras de contratação pendentes |
| Gestão / Compras | Histórico, nova compra simples, rateio por categoria, pendências de pagamento (a confirmar), detalhes | P1 | Criar e integrar ao financeiro |
| Administrativo / Financeiro | Visão Geral, Lançamentos, Contas a pagar, Contas a receber, Despesas recorrentes, Parcelamentos e dívidas, Evolução financeira | P0/P1 | Adaptar base financeira histórica; criar recorrências/parcelamentos/projeção |
| Administrativo / Relatórios | Vendas, caixa, financeiros, delivery, compras, pessoas, demonstrativo gerencial, pacote contábil | P1/P2 | Criar central; exportação Excel/PDF e ZIP para pacote |
| Administrativo / Obrigações empresariais | Tributos manuais, licenças e alvarás, vencimentos, pagamentos e alertas | P2 | Criar; validar com contador |
| Sistema / Configurações | Empresa e marca, categorias financeiras/compras/produtos, recheios, funções, formas de pagamento, maquininhas, regiões e taxas, caixa, impressoras, tempos de espera, preferências | P0/P1/P2 | Adaptar categorias históricas; criar demais conforme dependências |
| Sistema / Novidades | Histórico de versões para gestores | P2 | Criar; avaliar localização no menu ou perfil |
| Sistema / Administração técnica | Versão, logs, usuários, redefinição de senha, módulos, backups, restauração, manutenção | P2 para painel, P0 para segurança e recuperação | Criar; acesso técnico restrito; ERP central futuro |

## 3. Navegação interna e fronteiras

### PDV e Pedidos
PDV cria/edita pedido e registra pagamento; Pedidos lista e acompanha o mesmo pedido. Não criar uma venda independente ao mudar status. Três modalidades: salão, viagem, delivery. Nome presencial opcional; dados de entrega vinculados apenas ao pedido. Cozinha trabalha com papel: impressão automática, reimpressão, falhas e duas vias de delivery; TV e segunda impressora futuras. Pagamento e status operacional independentes; momento exato do pagamento pendente.

### Caixa
Caixa operacional compartilhado, não conta financeira bancária. Gerente/proprietários abrem; recepção/gestores encerram; um gestor aprova, inclusive próprio fechamento. Bloquear vendas sem caixa aberto e durante conferência; resolver pedidos pendentes antes de encerrar. Novo expediente permitido com anterior encerrado aguardando aprovação. Conferir dinheiro, Pix, crédito e débito, por maquininha quando aplicável. Divergências com justificativa, preservar valores originais. Impressão sob solicitação; impressão provisória pendente. Financeiro recebe vendas e despesas do caixa uma única vez após aprovação.

### Delivery
Central de entregas usa pedidos do PDV; atribuição pela recepção, múltiplos pedidos por motoboy; alteração direta, histórico automático proposto. Custódia de dinheiro/troco e maquininha separada da remuneração. Prestação agrupada possível; divergências separadas sem desconto automático. Apuração semanal aprovada por gestor, pagamentos parciais, demonstrativo PDF; fórmula e período aguardam materiais. Perfil do motoboy no celular somente consulta dos próprios dados. Sem GPS ou controle manual de horários de saída/retorno inicialmente.

### Pessoas
Perfil único para múltiplas funções. Motoboy é um tipo/função de pessoa, não cadastro duplicado. O módulo Delivery controla operações e apuração; perfil consulta as próprias entregas e pagamentos. Pró-labore individual manual, retiradas separadas e histórico. Documentos, ponto e contratos detalhados futuros. Gestores cadastram/inativam; administrador técnico redefine senha esquecida. Permissões críticas devem existir antes de produção.

### Produtos e Compras
Produtos contém cardápio comercial; Compras contém aquisições do mercado. Não confundir produtos vendidos com ingredientes comprados. Categorias e recheios geridos em Configurações; acesso contextual pode levar ao mesmo cadastro. Produtos com histórico não excluídos; preço histórico preservado. Compra simples com valor total e rateio por categoria, sem fornecedor obrigatório, anexos ou itens detalhados inicialmente. Compras pagas originam despesas sem duplicidade; se pagas na gaveta, aparecem também no fechamento. Compra pendente e suas permissões a confirmar.

### Financeiro
Sem gestão de contas bancárias no modelo inicial. Preservar código de contas, transferências e extratos por conta, desabilitar após auditoria. Manter resultado de entradas recebidas menos saídas pagas, não saldo bancário ou lucro contábil. Contas a pagar/receber continuam. Lançamentos agrupados por fechamento, origem e detalhe. Recebíveis de cartão não são dinheiro recebido antes de compensação; taxas como despesa, sem dupla dedução. Correções rastreáveis. Recorrências fixas/variáveis, prazo determinado/indeterminado, geração mensal pendente; edição com escopo e histórico protegido. Parcelamentos e antecipação; projeção 30/60/90 dias com obrigações conhecidas. Filtro padrão: 6 meses | 12 meses | Ano | Mês; competência, anterior/próximo e faixa de período; regras exatas pendentes. Acordeões, donuts, comparação e paginação do padrão DanceManager, sem alterar DanceManager.

### Relatórios e administração
Relatórios consultam origens únicas; exportação Excel/PDF. Demonstrativo gerencial não substitui DRE oficial. Pacote contábil mensal ZIP com seleção de documentos; validar conteúdo com contador. Obrigações registra tributos, licenças e alertas, sem cálculo fiscal automático. Contador futuro consulta/exporta apenas dados autorizados. Administração técnica separada dos gestores; recuperação de backups exclusiva do técnico. Frequência e retenção de backups pendentes, proteção e restauração testada antes de produção.

## 4. Integrações principais

| Origem | Destino | Regra |
|---|---|---|
| Produtos | PDV/Pedidos | Preço e disponibilidade atuais; pedido preserva valores históricos |
| PDV | Pedidos/Cozinha | Mesmo identificador e número operacional; impressão não cria venda |
| Pedidos delivery | Delivery | Mesmo pedido, atribuição e prestação |
| Pedidos e Delivery | Caixa | Vendas, recebimentos, trocos e divergências do expediente |
| Caixa aprovado | Financeiro | Integração única, agrupada por fechamento; correções referenciam original |
| Delivery semanal aprovado | Financeiro | Remuneração e pagamentos; não confundir com dinheiro em custódia |
| Compras / Pessoas / Obrigações | Financeiro | Lançamentos vinculados às origens, sem duplicidade |
| Todos os módulos autorizados | Relatórios / Visão Geral | Consultas agregadas e exportação; operação atual separada do financeiro aprovado |

## 5. Ordem proposta de wireframes (não ordem de commits)

1. Estrutura global: login, header, sidebar, identidade híbrida, Visão Geral.
2. PDV, Pedidos, comandas.
3. Caixa: abertura, conferência, encerramento, aprovação, histórico.
4. Delivery: central, prestação, apuração, painel móvel do motoboy.
5. Produtos, Pessoas, Compras.
6. Financeiro simplificado: adaptar telas históricas, recorrências, parcelamentos, projeção.
7. Relatórios, Configurações, Obrigações, Administração técnica.

## 6. Fora do escopo inicial e pendências

Estoque (inclusive bebidas), fornecedores, ficha técnica, custo de produção, TV da cozinha, segunda impressora, cardápio digital, pedidos pelo cliente, emissão fiscal integrada própria, gestão multiunidade completa, contas financeiras bancárias, integração ERP Company. A solução fiscal aplicável, segurança e backups não podem ser adiados além da entrada em produção.

Materiais: cardápio, planilha de regiões/taxas, planilha dos motoboys, planilhas financeiras se disponíveis, respostas das 69 perguntas, logo, dados empresariais após formalização. Questionário original continua na seção 18 do Documento Mestre; nenhuma resposta nova presumida. Decisões TEC-01 a TEC-14 continuam pendentes. Auditoria dos arquivos, build, lint, testes e homologação não realizados nesta etapa. Nenhum acesso ao GitHub.

**Próximo passo:** revisar e aprovar a estrutura de navegação, depois criar wireframes da estrutura global e do PDV. MVP, arquitetura e ordem de commits ainda serão validados. Atualizar o Documento Mestre com o mapa aprovado; manter este arquivo separado até a revisão.
