<!-- ERP COMPANY — FOODMANAGER
@file docs/requirements/REQUIREMENTS.md
@module Documentation
@layer Documentation
@description EN: Operational requirements and decision reconciliation / PT: Requisitos vigentes e decisões de continuidade
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 1.0.0
@status Development
@scope Documentação do produto / Product documentation
@erpCore Specific
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
-->
# Requisitos vigentes e decisões de continuidade

**ERP Company · FoodManager | Versão documental 1.0.0 | 15/12/2026**  
**Marco:** Commit 18 autorizado para elaboração; entrega documental, aplicação e commit local ainda não confirmados. A versão documental não é a versão 1.0.0 do software.

## 1. Como usar esta consolidação

Este documento complementa, não substitui, o Documento Mestre original v1.0 de 10/12 e o Mapa de Módulos v1.0, ambos preservados integralmente em `docs/references/`. A documentação central de 15/12 e o contexto de retomada preservam a precedência. Os detalhes posteriores aqui registrados provêm do histórico de aprovação do FoodManager; exemplos são ilustrativos. A ausência de evidência de implementação significa pendente. Os IDs FM e TEC originais continuam rastreáveis; não apagar as 69 perguntas. Nenhuma resposta nova dos proprietários presumida.

## 2. Operação do estabelecimento e MVP

Pastelaria Dois Irmãos: horários relatados 14h–23h terça–domingo, dois gestores, duas pessoas de produção, 1–2 atendentes e aproximadamente sete entregadores. Não fixar quantitativos no código. PC e tablet no caixa compartilhado; cozinha em papel. Login individual, pessoas com múltiplas funções, gestores e técnico separados. Motoboys têm operações internas e consulta própria futura; ponto, folha e documentos avançados fora do MVP. CNPJ/contador e regras fiscais/trabalhistas a confirmar.

| Domínio | Regra de continuidade |
|---|---|
| Produtos (FM-03) | Tradicionais, especiais, doces, bebidas, adicionais; código estável; preço por combinação; mesmas condições de venda por canal; preço/taxa históricos; gestores preços; gestores/gerente/recepção disponibilidade; sem estoque, combos ou promoções no MVP |
| PDV (FM-04) | Salão e Delivery como botões, Viagem opção de salão; três modalidades finais; nome opcional presencial; número diário e ID permanente; pagamento Pix/cartão/dinheiro dividido; pagamento independente de preparo; sem cadastro permanente cliente; correções auditadas |
| Caixa (FM-05) | Abertura obrigatória e sessão compartilhada. Modelo simplificado posterior sem valor inicial informado e sem reforço/retirada genéricos no MVP; custódia de troco de delivery permanece distinta. Conferência por modalidade/terminal, bloqueio novas vendas, justificativa de diferenças, um gestor aprova; novo expediente pode abrir após encerramento anterior mesmo sem aprovação |
| Cozinha (FM-06) | Duas vias automáticas em todas as modalidades (revisão posterior), FIFO por papel; recepção marca pronto; confirmação auto entra em preparo/aguardando conforme fluxo; fila persistente, falhas e reimpressão identificadas; sem TV ou controle detalhado de produção |
| Delivery (FM-07) | WhatsApp manual, regiões e taxas, endereço/dados no pedido; agrupamento por entregador, troco e maquininha em custódia, prestação parcial rastreável, divergências justificadas sem desconto automático; apuração semanal, aprovação por gestor, pagamento parcial; fórmula real pendente |
| Compras (FM-08) | Registro simples total/quem/local/categorias, rateio, integração ao financeiro sem duplicidade; fornecedor e estoque não obrigatórios; obrigação e pagamento distintos |
| Financeiro (FM-09) | Visão Geral, Lançamentos, Contas a pagar, Contas a receber, Despesas recorrentes, Evolução financeira; contas/transferências preservadas opcionais desabilitadas primeiro cliente; seis indicadores, origem e liquidações, estorno rastreável |
| Administração (FM-10) | Configurações, dispositivos e acessos, impressoras, certs, versões, logs, backups e restauração, administração técnica separada de proprietários; relatórios gerenciais não fiscais |

## 3. Fluxos e invariantes

### Pedido, pagamento, preparo e impressão

O servidor calcula preço/quantidade/adicional em centavos e guarda snapshot; não aceitar total arbitrário do frontend. Pedido pode estar pago sem estar pronto. Número diário por empresa/unidade conforme regra operacional e identificador único permanente; concorrência PC/tablet sem duplicidade. Confirmação e intenção de duas vias consistentes; cada via mantém tarefa independente e idempotente. Não imprimir novamente após estado incerto sem conferir; alteração de pedido gera comanda identificada de alteração quando cabível, não nova venda. Pedido adicional após confirmação pode ser novo pedido, conforme regra comercial; correção não é nova venda. Cancelamentos e ajustes exigem trilha e motivo.

Comandas: SALÃO em destaque, VIAGEM com ícone de sacola antes e depois, DELIVERY faixa inversa; data/hora, número, nome, quantidade/código/nome completo. Via produção sem valores, cliente com valores/totais e estado de pagamento; dados delivery pertinentes e troco. Impressão não fiscal. Layout final 07.04 adiado até 38; físico antes de produção.

### Caixa e integração financeira

Caixa não é conta bancária. Abrir com autorização, bloquear venda sem sessão ou em conferência. Fechar após resolver pedidos pendentes e tratar custódias conforme regra aprovada; pendência justificável de entregador pode carregar histórico do expediente, sem dedução automática. Data operacional permanece a original até encerramento mesmo após meia-noite. Um gestor aprova; preservar esperado, conferido, diferença e justificativa. Somente fechamento aprovado gera lançamento financeiro agrupado por meio/terminal, uma vez; repetir aprovação não duplica. Correções referenciam original. Abertura/encerramento de caixa não se confunde com sessão de login.

### Delivery e custódia

Exemplo ilustrativo: pedido R$ 60, cliente paga R$ 100, troco fornecido R$ 40; devolução esperada R$ 100 e entrada líquida da venda R$ 60. Troco é custódia, não despesa; retorno não vira segunda receita; remuneração semanal distinta. Previsão de pagamento diferente do efetivo. Quando prestação parcial, preservar origem, valor em aberto, histórico e expediente original. Regras de alocação e casos excepcionais aguardam definição específica; não inventar fórmula de motoboy.

### Financeiro e recorrências

Seis indicadores: faturamento bruto, receita bruta liquidada, despesas pagas (inclui taxas efetivas), resultado financeiro líquido, contas a pagar e receber. Não chamar resultado de saldo bancário ou lucro contábil. Regime de caixa para resultado; preservar competência, vencimento, recebimento. Exemplo: vendas R$ 3.500 (800 dinheiro, 1.200 Pix, 1.000 crédito, 500 débito); se dinheiro/Pix recebidos e cartões pendentes, R$ 2.000 liquidados, R$ 1.500 a receber. Quando cartões compensarem com taxa efetiva de R$ 45, lançar R$ 1.500 de recebimento bruto e R$ 45 de despesa uma vez, líquido R$ 1.455 dessa compensação. Não inventar prazo/percentual real.

Obrigação original e liquidação separadas; situações pending, partiallySettled, settled, cancelled; overdue/upcoming derivadas. Pagamento/recebimento parcial não excede saldo e é idempotente; estorno vinculado ao original. Recorrência mensal fixa/variável, data curta no último dia quando necessário, gerar uma vez por competência; variável desconhecida não é zero, edição atual/futuro preserva pagos. Pró-labore, retiradas e distribuição não confundir com despesa operacional; tratamento contábil validado. Compras: rateio soma total, pagamento sem duplicidade. Evolução usa períodos compatíveis e comparação consistente, filtros/indicadores calculados pelo servidor.

## 4. Revisões e divergências documentais

| Fonte antiga | Continuidade aprovada / ação |
|---|---|
| FM-05.01–02 (valor inicial e reforços/retiradas genéricas) | Modelo simplificado posterior; não implementar campos genéricos no MVP; preserva custódia de delivery; validar exceções antes do caixa |
| FM-04.09, FM-06.01, mapa antigo (via extra apenas delivery / segunda impressora) | Duas vias na mesma impressora para todas as modalidades; segunda impressora futura |
| FM-09/menu antigo (parcelamentos como aba e contas/caixas no código) | Seis submenus aprovados 06.09; parcelamentos/regras não descartados, detalhar localização; contas/transferências opcionais desabilitadas primeiro cliente |
| Roteamento atual HashRouter / português | BrowserRouter e rotas técnicas em inglês aprovados; migrar em escopo futuro sem quebrar navegação |
| FM-02.04 provisória padrão discutida | Individual, temporária, uso único 24 h; mínimo 8 com número e especial, máximo 128; reset técnico |
| ERP por produto / propostas PostgreSQL e banco único | Empresa como unidade central, banco e credencial individuais; MongoDB referência inicial; integração futura não bloqueante |

A documentação antiga permanece integral para rastreabilidade. Não interpretar exemplos como preços reais ou excluir requisitos antigos fora do escopo de uma revisão aprovada. Se dúvida sobre regra vigente, apresentar a divergência para aprovação antes de implementar.

## 5. Segurança, permissões e módulos opcionais

Perfis gestores, gerente, recepção, atendimento, produção, entregadores, técnico. Gestores operam negócio; gerente/proprietário abre caixa, recepção/gestor encerra, um gestor aprova. Preço gestores; disponibilidade gestor/gerente/recepção; reset de senha esquecido exclusivo técnico; MFA para técnico. Produção usa papel no MVP; motoboy consulta apenas próprios dados futura; contador consulta/exportação futura. Matriz de ações restantes pendente. Configuração de dispositivos e acessos com autorização operacional e revogação. Isolar empresa/unidade no backend, preservar histórico e validar concorrência. Auditoria obrigatória, backup e recuperação testada. Não expor credenciais. Módulo técnico de certificados confirmado; revogação central e alertas dependem de desenho/validação.

## 6. Materiais, regras abertas e aceite

Documento Mestre seção 18 guarda as 69 perguntas originais, sem respostas novas. MAT-01 a MAT-07 permanecem sem confirmação: cardápio, regiões, motoboys, planilhas, questionário, logo e cadastro empresarial. TEC-01 a TEC-14 originais devem ser acompanhados: autenticação e arquitetura já têm decisões posteriores; confirmar exceções, ordenação, preço pedido aberto, cancelamentos/alterações, fechamento provisório, prestação parcial/correções, compras pendentes/permissões, prazos e taxas, retenção de dados, plano/backup e requisitos fiscais. Não reabrir decisões já aprovadas sem motivo.

Aceite mínimo: login e permissão real, duas estações sem pedidos duplicados, duas vias físicas por modalidade e falhas recuperáveis, caixa com aprovação única, delivery com custódia separada, financeiro conciliado sem duplicação, backups restauráveis, segurança e treinamento, validação fiscal aplicável. Todos são requisitos/gates futuros; os testes existentes demonstram frontend e PoC, não operação de produção.
