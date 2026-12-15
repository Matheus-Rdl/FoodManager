# FoodManager — Documento Mestre de Requisitos e Continuidade

**Versão documental:** 1.0 | **Data:** 10/12/2026  
**Projeto:** ERP Company — Planejamento e Desenvolvimento  
**Produto:** FoodManager | **Estabelecimento de referência:** Pastelaria Dois Irmãos  
**Responsável técnico inicial:** Cedeck Sylvain  
**Marco de desenvolvimento informado:** Commit 17 | **Situação:** levantamento inicial concluído; documentação e arquitetura em andamento; implementação pausada.

## 0. Como utilizar e manter este documento

Este documento consolida as decisões do levantamento dos dez capítulos. É uma referência de continuidade, não uma autorização de implementação, um laudo de auditoria ou uma especificação fiscal oficial. Deve ser consultado antes de cada alteração. As decisões mais recentes prevalecem quando substituem regras anteriores. Não misturar FoodManager, DanceManager, Project-NGO e ERP Company: cada produto tem seu contexto, suas regras e seus dados. O DanceManager é referência de padrões e componentes, não fonte automática de regras comerciais.

**Legenda:** `[C]` confirmado no levantamento com Cedeck (não significa validado pelos proprietários); `[I]` informação operacional relatada, ainda não verificada; `[P]` pendência de decisão/validação; `[T]` proposta técnica, não aprovada automaticamente; `[F]` futuro/fora do escopo inicial; `[E]` entrega histórica informada, cuja aplicação e validação devem ser verificadas separadamente. Os identificadores FM-xx são novos identificadores documentais; os números entre parênteses são referências ao questionário original quando úteis. As prioridades P0/P1/P2 são propostas até aprovação do MVP.

**Fontes:** levantamento registrado neste chat até 10/12/2026; questionário Word de 69 perguntas, `FoodManager_Questionario_69_Perguntas_Pastelaria_Dois_Irmaos.docx`, consultado para reproduzir a lista de pendências; imagem de referência do filtro financeiro enviada no capítulo 9; histórico de entregas informado neste chat. Não foram consultados GitHub ou sistemas externos. Não houve auditoria do código nesta edição.

**Governança:** atualizar o documento ao confirmar uma regra, receber material, alterar escopo ou concluir uma entrega; registrar data, versão, decisão anterior/nova, origem e impacto. Distinguir entrega, aplicação pelo usuário, teste executado e homologação. Manter as 69 perguntas originais rastreáveis, mesmo após resposta (mudar status, não apagar). Novas perguntas recebem novos IDs. Ao final de cada conversa, informar etapa, roadmap, pendências dos proprietários, materiais e próximo passo. Não bloquear documentação por falta de materiais; bloquear apenas funcionalidades cuja regra não pode ser determinada com segurança.

## 1. Estabelecimento

| ID | Estado | Requisito ou contexto |
|---|---|---|
| FM-01.01 | I | Pastelaria Dois Irmãos, em funcionamento há mais de dez anos, segundo relato; CNPJ em abertura; dois proprietários. |
| FM-01.02 | I | Horário aproximado 14h–23h, terça a domingo; segunda fechada; feriados funcionamento normal. Sem turnos inicialmente. |
| FM-01.03 | I | Dois gestores/proprietários, dois trabalhadores de produção, dois atendentes (um durante a semana e dois no fim de semana), aproximadamente sete motoboys freelancers. Os gestores também atuam no atendimento e produção. Quantidades não são limites do sistema. |
| FM-01.04 | C | Pedidos presenciais no balcão; mesas sem numeração. Três modalidades finais: salão (consumo no local), viagem (compra presencial para levar), delivery. Não criar uma quarta modalidade de balcão. |
| FM-01.05 | C | Um computador e um tablet planejado; ambos podem registrar qualquer modalidade e operar simultaneamente; caixa compartilhado. |
| FM-01.06 | I | Atualmente controle por planilhas/relatórios de maquininhas, sem registro sistemático de produtos vendidos; cozinha próxima ao balcão, comandas em papel; internet geralmente estável, falhas quando falta energia. Mais de 100 clientes/dia segundo relato (não confundir com número comprovado de pedidos). |
| FM-01.07 | C | WhatsApp como canal de delivery; acesso operacional pelo celular não é prioridade geral, exceto consulta dos motoboys (cap. 7). |
| FM-01.08 | F | Expansão para múltiplas unidades, com visão individual e consolidada; preparar arquitetura sem implementar gestão multiunidade completa no MVP. |

**Pendências:** quantidade de mesas; identificação cadastral, logotipo e CNPJ quando disponíveis. Horários e quantitativos são referências operacionais, não parâmetros fixos de código.

## 2. Pessoas, usuários e funcionários

| ID | Estado | Requisito |
|---|---|---|
| FM-02.01 | C | Login individual por nome de usuário e senha; identificar autor das operações e alterações. |
| FM-02.02 | C | Gestores cadastram/editam/inativam usuários. Não excluir definitivamente usuários com histórico; preservar operações financeiras e operacionais. |
| FM-02.03 | C | Senha provisória e troca obrigatória no primeiro acesso; redefinição de senha esquecida exclusiva do administrador técnico, não dos gestores. |
| FM-02.04 | P/T | Usuário sugeriu senha provisória padrão; proposta segura é gerar segredo individual temporário, expiração, uso único e armazenamento apenas de hash. Validar fluxo técnico antes de produção; não usar senha compartilhada em produção. |
| FM-02.05 | C | Base de pessoas com múltiplas funções; gestores podem criar novas funções. Nome completo, e-mail, telefone, função(ões), data de admissão/início de vínculo, tipo de vínculo; foto desejável. Obrigatoriedade exata, observações e documentos pessoais a validar. |
| FM-02.06 | C | Administrador técnico (Cedeck); gestores/proprietários; gerente intermediário; recepção; atendimento (inclui garçom, se houver); produção; motoboys. Uma pessoa pode acumular funções. |
| FM-02.07 | C | Produção pode possuir login, mas fluxo inicial da cozinha é por papel; motoboys terão login somente para seus próprios dados em consulta; contador futuro somente consulta/exportação autorizada. |
| FM-02.08 | C | Perfil individual com dados, histórico operacional/financeiro, pagamentos e adiantamentos/vales; documentos e contratos em etapa futura. |
| FM-02.09 | C | Controle de pagamentos e possibilidade de adiantamentos; remuneração pode ter modalidades diferentes, ainda sem fórmula definida. |
| FM-02.10 | F | Ponto, faltas, atrasos, folgas, horas extras, comissões/bonificações: não implementar inicialmente, confirmar necessidade com proprietários. |
| FM-02.11 | P/F | Consumo de funcionário pode ser pago, gratuito ou descontado, mas decisão posterior (6.34) retira controle de consumo interno do MVP. Não automatizar desconto de remuneração. Venda efetivamente paga pode seguir PDV normal. Confirmar regras com proprietários/contador. |
| FM-02.12 | C | Dois sócios; pró-labore individual, manual, histórico de retiradas e pagamentos; cap. 9. |
| FM-02.13 | C | Recepcionista altera disponibilidade de produtos, não preço; gestores alteram ambos; gerente pode alterar disponibilidade; demais permissões de gerente/atendentes a definir. |

**Segurança:** acesso amplo inicialmente foi discutido apenas para desenvolvimento/homologação. Antes de produção, implementar autorização no backend, isolamento por estabelecimento e acesso a dados mínimos. Cadastro de funções não deve permitir elevação arbitrária de privilégios. Matriz completa pendente (seção 14). Não assumir que todos os trabalhadores são legalmente freelancers; formalização em cap. 10.

## 3. Produtos e cardápio

| ID | Estado | Requisito |
|---|---|---|
| FM-03.01 | C | Pastéis tradicionais, especiais e doces; bebidas: refrigerantes, sucos e água. Não vende porções, sobremesas ou caldo de cana segundo relato. |
| FM-03.02 | C | Categorias dinâmicas pelos gestores; subagrupamento por recheio principal (frango, carne etc.); cada combinação é um produto independente com preço e histórico próprios. |
| FM-03.03 | C | Venda por unidade, mesmo preço em salão, viagem e delivery (taxa de entrega separada); preço varia por composição, não presumir tamanho. |
| FM-03.04 | C | Não montar pastel livremente; não há combos nem promoções atualmente; adicionais, remoções/substituições, observações especiais e cobrança de embalagem a confirmar. |
| FM-03.05 | C | Gestores alteram preços; recepção e gerente alteram disponibilidade; produtos com vendas não são excluídos, somente inativados. Disponibilidade temporária distinta da situação cadastral. |
| FM-03.06 | C | Histórico por produto: quantidade vendida, faturamento, alteração de preço e desempenho por período. |
| FM-03.07 | T | Identificador, nome, categoria, recheio principal (quando aplicável), descrição opcional, preço, unidade, disponibilidade, ativo/inativo e auditoria; tipo produção/revenda e ingredientes opcionais a validar. |
| FM-03.08 | T | Preservar preço/nome/classificação históricos nos itens vendidos; mudança de preço não altera vendas anteriores. Definir tratamento de pedido aberto e preço no momento da inclusão. |
| FM-03.09 | P | Ordenação de mais vendidos no PDV (3.30), duplicação de cadastro (3.31) e detalhes de classificação após análise do cardápio. |
| FM-03.10 | F | Fotos individuais não são prioridade (ícone/representação genérica inicialmente); leitor de código de barras, cardápio QR Code e pedidos diretos do cliente em versões posteriores. |
| FM-03.11 | F | Fichas técnicas, custos de ingredientes, margem por produto e estoque quantitativo; não fazer agora. |

**Material bloqueante para dados reais:** cardápio atual (sabores, preços, categorias, tamanhos). Não usar preços dos wireframes como dados reais.

## 4. Vendas, atendimento e PDV

| ID | Estado | Requisito |
|---|---|---|
| FM-04.01 | C | Três modalidades: Salão, Viagem e Delivery. Nome opcional no presencial, recomendado; sem cadastro permanente de clientes. Dados necessários ao delivery no pedido, cap. 7. |
| FM-04.02 | C | Numeração diária de pedidos; identificador interno único permanente é proposta técnica necessária para rastreabilidade entre datas/unidades. |
| FM-04.03 | C | Vários pedidos abertos simultaneamente e computador/tablet no mesmo caixa, com sincronização; editar pedido aberto e alterar após envio à cozinha; pedidos adicionais após o anterior seguem novo pedido. |
| FM-04.04 | C | Pix, dinheiro e cartão; separar crédito e débito na estrutura, confirmar modalidades efetivamente aceitas. Permitir pagamento misto num pedido. |
| FM-04.05 | F | Divisão da conta entre pessoas e cálculo automático geral de troco no PDV presencial foram adiados; cálculo de troco do delivery foi aprovado separadamente. |
| FM-04.06 | C | Maquininhas externas, conciliação manual e identificação de equipamento por pagamento com cartão; sem integração direta inicial. |
| FM-04.07 | C | Cards e lista compacta, alternância individual, guardar preferência; pesquisa e filtros; atalhos de teclado (mapeamento exato proposto e sujeito a testes). |
| FM-04.08 | C | Central de pedidos, histórico diário por produtos/pagamentos, status de pagamento separado do operacional. Não excluir pedidos finalizados; cancelamento/correção rastreável. |
| FM-04.09 | C | Reimpressão; comanda de cozinha prioritária; via presencial de cliente aprovada conceitualmente, mas segunda impressora/via separada adiada conforme cap. 6. Delivery com duas vias na mesma impressora, cap. 7. |
| FM-04.10 | C | Bloquear fechamento se pedidos em aberto/aguardando pagamento não estiverem resolvidos. |
| FM-04.11 | P | Momento do pagamento, fiado, conferência Pix, cancelamentos antes/depois do pagamento, justificativas, descontos, cortesias, encomendas agendadas e reimpressão de alterações ainda precisam confirmação. |
| FM-04.12 | T | Toda alteração verbal ou em papel que afete item, valor ou pagamento deve ser registrada no pedido; definir reimpressão de alterações sem duplicar produção. |

**Critérios preliminares:** nenhum pedido duplicado em uso concorrente; valores históricos preservados; pagamentos registrados uma vez; pedido pode estar pago e não pronto; reimpressão não cria venda; venda bloqueada com caixa fechado ou em conferência. Impressão de comprovante gerencial não substitui documento fiscal aplicável.

## 5. Abertura e fechamento de caixa

| ID | Estado | Requisito |
|---|---|---|
| FM-05.01 | C | Caixa operacional compartilhado por expediente; gerente e proprietários podem abrir. Informar dinheiro inicial variável na gaveta. Bloquear venda sem caixa aberto. |
| FM-05.02 | C | Reforços e retiradas permitidos; identificar quem retirou e quem recebeu e motivo/descrição; troco dos motoboys é dinheiro da empresa em custódia temporária, não despesa. |
| FM-05.03 | I/P | Não costumam pagar fornecedores pela gaveta; se ocorrer, despesa deve entrar no fechamento sem duplicar lançamento já integrado pelo módulo Compras. Dinheiro restante, retiradas e fonte dos reforços a confirmar. |
| FM-05.04 | I/C | Quatro maquininhas relatadas, PagBank mencionada (confirmar as quatro); cadastro dinâmico, código único físico MQ-01 etc.; selecionar equipamento no pagamento com cartão; conferência manual individual por modalidade. |
| FM-05.05 | C | Formas de pagamento configuráveis. Separar dinheiro, Pix, crédito e débito; recebimento efetivo de cartão é distinto da venda autorizada. |
| FM-05.06 | C | Recepcionista e gestores fecham; basta um gestor aprovar, inclusive seu próprio fechamento. Fechamento com divergência exige justificativa e preserva esperado, conferido e diferença. |
| FM-05.07 | C | Ao iniciar conferência, bloquear novas vendas em todos os dispositivos; resolver pedidos pendentes antes de fechar. Expediente que cruza meia-noite continua na data operacional original até fechamento. |
| FM-05.08 | C | Novo expediente pode abrir se anterior encerrado, mesmo pendente de aprovação; não abrir se anterior ainda aberto. Apresentar aviso de pendência (proposta de interface). |
| FM-05.09 | C | Financeiro Geral recebe vendas somente após aprovação; não integrar receitas em tempo real durante expediente. Lançamentos agrupados por fechamento e expansíveis por modalidade; filtros por origem. |
| FM-05.10 | C | Correções após aprovação por gestores, com ajuste financeiro rastreável e sem apagar original. |
| FM-05.11 | C | Impressão sob demanda; histórico de fechamentos com filtros e comparações de dias/períodos; exportação PDF/Excel; relatório de produtos no módulo Relatórios. Não anexar fotos/PDF de comprovantes de maquininhas no MVP. |
| FM-05.12 | P | 5.52 — impressão de fechamento provisório antes da aprovação permanece em aberto. |
| FM-05.13 | C/T | Registro posterior de pedidos anotados durante falha de energia/internet no mesmo expediente; especificar fluxo de contingência e prevenção de duplicidade. Não pressupõe operação offline automática. |

**Fluxo:** aberto → conferência (bloqueio) → encerrado/aguardando aprovação → aprovado → integrado. Proposta: estados de erro/rejeição e devolução à correção com histórico e controle de concorrência. Integração deve ser idempotente: aprovar novamente ou repetir requisição não pode criar novas receitas. Contas bancárias desabilitadas no modelo simplificado (cap. 9), mas gaveta e custódia operacional permanecem. Não confundir saldo inicial de troco com receita.

## 6. Pedidos, cozinha e produção

| ID | Estado | Requisito |
|---|---|---|
| FM-06.01 | C | Uma impressora térmica inicialmente na cozinha; impressão automática ao confirmar pedido; bebidas incluídas; via separada de delivery na mesma impressora. |
| FM-06.02 | C | Produção trabalha em papel; recepção atualiza status. Após confirmação, pedido vai automaticamente para aguardando preparo; não exigir marcação manual do início da preparação. |
| FM-06.03 | C | Ordem de chegada sem prioridade automática para delivery; exceções comunicadas verbalmente, sem mecanismo de reordenamento pelo gerente no MVP. |
| FM-06.04 | C | Tempo de espera visível, limites de atenção/crítico configuráveis pelos gestores; tempo relatado de 15–60 minutos conforme movimento, não assumir SLA fixo. |
| FM-06.05 | C | Status por pedido completo, entrega completa. Produto esquecido tratado verbalmente com cozinha, sem gerar novo pedido/cobrança ou comanda de correção obrigatória. |
| FM-06.06 | C | Falha de impressão gera aviso e reimpressão manual; permitir impressão conjunta dos pendentes. Reimpressões identificadas para evitar duplicação (proposta técnica). |
| FM-06.07 | C/T | Status conceituais aprovados: registrado, aguardando preparo, em preparação, pronto, aguardando retirada/entrega, concluído; simplificar MVP sem obrigar início de preparo. Estados e transições definitivos a desenhar. |
| FM-06.08 | C | Indicadores de quantidade vendida, horários de pico, pedidos concluídos/cancelados/acima do limite, histórico de tempo de atendimento. Tempo até pronto somente se recepção registrar; não chamar de tempo efetivo de preparo sem dados. |
| FM-06.09 | F | TV de cozinha não é foco inicial; no futuro mostrar pedidos em preparação e prontos, retirar automaticamente após conclusão; notificação sonora opcional pendente. |
| FM-06.10 | F | Sem produção detalhada, estoque de ingredientes, controle individual de cozinheiro, desperdício, motivos de erro, produtos não vendidos ou consumo interno no MVP. |

**Infraestrutura a validar:** modelo e conexão da impressora, suporte a impressão do computador/tablet, fila e confirmação de falha. Impressão automática não está implementada; não prometer impressão silenciosa via navegador sem teste real. Foco inicial: cozinha ↔ PDV ↔ caixa ↔ financeiro.

## 7. Delivery e motoboys

| ID | Estado | Requisito |
|---|---|---|
| FM-07.01 | C | Delivery próprio pelo WhatsApp; priorizar ordem das mensagens, sem iFood inicialmente. Área limitada e taxa por distância/bairro. |
| FM-07.02 | C | Cadastro dinâmico de regiões e taxas; recepção pode alterar taxa manualmente inicialmente. Preservar taxa histórica do pedido; revisão de permissão futura. |
| FM-07.03 | C | Dados do pedido: nome, telefone, endereço, número, complemento, bairro e referência; obrigatoriedade e política de retenção a definir, sem cadastro permanente de cliente. |
| FM-07.04 | C | Cliente informa forma prevista de pagamento e necessidade de troco. Registrar pagamento efetivo separado da previsão. |
| FM-07.05 | C | Recepção atribui motoboy; um motoboy pode levar vários pedidos e receber novos mesmo com dinheiro pendente. Alterar responsável diretamente sem fluxo complexo; histórico automático proposto, correção após entrega/fechamento requer regra. |
| FM-07.06 | C | Recepção confirma entrega após mensagem do motoboy; registrar motivo de entrega não realizada. Não controlar horários individuais de saída/retorno inicialmente (7.43). Sem GPS. |
| FM-07.07 | C | Imprimir duas vias de delivery: cozinha com produtos; entrega com endereço, contato, valores, taxa, forma de pagamento e troco. Mesmo número. Uma impressora inicial. |
| FM-07.08 | C | Maquininha com motoboy: código individual, registrar entrega/devolução do equipamento (eventos de custódia, não rastreamento de trajeto). |
| FM-07.09 | C | Dinheiro e troco devolvidos após entrega; prestação conjunta permitida para várias entregas de uma saída. Calcular automaticamente total de troco necessário. |
| FM-07.10 | C | Tela interna de dinheiro em posse de motoboys; divergências registradas separadamente, sem desconto automático da remuneração. Prestação antes do fechamento diário a confirmar com proprietários. |
| FM-07.11 | C | Controle semanal de remuneração independente do fechamento diário; gestor pode alterar valor por entrega, aprovação por um gestor, pagamentos parciais, demonstrativo PDF para envio pelo WhatsApp (envio manual inicialmente). |
| FM-07.12 | C | Motoboy consulta apenas seus próprios dados pelo celular: entregas contabilizadas, remuneração, pagamentos e pendências a receber. Não altera pedidos; custódia de troco é controle interno. |
| FM-07.13 | C | Indicadores por período e motoboy e comparação de faturamento do delivery com gastos de entregadores. |
| FM-07.14 | P | Fórmula de remuneração, valores individuais, mínimo, dia (domingo/segunda), período, taxa repassada, adiantamento, auxílio combustível, cancelamento e divergências; aguardar planilhas e respostas. Bonificações aparentemente inexistentes. |

**Regra de custódia:** se pedido de R$ 60, cliente paga R$ 100 e a empresa fornece R$ 40 para troco, devolução esperada R$ 100 e entrada líquida R$ 60. O adiantamento de troco não é despesa; devolução não é nova receita independente. A remuneração do motoboy é obrigação distinta. A classificação da taxa cobrada depende da regra de repasse validada. Não usar exemplos fictícios como fórmula real.

**Materiais críticos:** planilha de áreas e taxas; planilha de remuneração e prestação de contas dos motoboys.

## 8. Compras, estoque e fornecedores

| ID | Estado | Requisito |
|---|---|---|
| FM-08.01 | I | Compras em mercados/atacadistas, diariamente ou semanalmente conforme necessidade; sem fornecedores fixos; verificação visual; freezer, geladeira e pequeno espaço de armazenamento. |
| FM-08.02 | C | Módulo específico Compras, integrado ao Financeiro; registro simples por valor total, histórico e categorias dinâmicas. Sem cadastro obrigatório de fornecedores. |
| FM-08.03 | C | Local da compra em texto simples, identificar quem comprou e quem cadastrou; gerente pode registrar, outros perfis pendentes. |
| FM-08.04 | C | Permitir dividir valor de uma compra entre categorias, sem exigir detalhamento dos itens; soma das classificações deve corresponder ao total (critério técnico). |
| FM-08.05 | C/P | Integrar pagamento sem duplicar despesa; compra pendente/conta a pagar ainda a confirmar (8.33). Não movimentar resultado realizado até pagamento. Distinguir compra a crédito da quitação efetiva. |
| FM-08.06 | C | Compra integrada não pode ser apagada definitivamente; cancelamento/correção rastreável. Relatórios por período/categoria/local em Excel e PDF. |
| FM-08.07 | C/F | Notas fiscais e comprovantes fora do sistema inicialmente; registro individual dos itens, fornecedores, estoque de bebidas/embalagens/ingredientes, validade, inventário, alertas, fichas técnicas, preços históricos e listas de compras ficam para depois. |

**Prioridade:** compras simples podem entrar após o núcleo operacional; não atrasar MVP com estoque. Campos de conta financeira dos protótipos anteriores devem ser revistos à luz do cap. 9.

## 9. Financeiro e relatórios

### 9.1 Modelo financeiro

| ID | Estado | Requisito |
|---|---|---|
| FM-09.01 | C | Modelo simplificado: entradas, saídas, resultado do período, contas a pagar/receber. Sem saldo inicial por conta, extrato bancário, transferências, conciliação bancária ou filtro por contas no MVP. Preservar componentes desenvolvidos, desabilitar após auditoria. |
| FM-09.02 | C | Modelo completo opcional futuramente, administrado tecnicamente pelo ERP Company. Caixa operacional do cap. 5 continua necessário; resultado financeiro não é saldo bancário nem lucro contábil. |
| FM-09.03 | C | Fechamentos aprovados agrupados por dia, expansíveis por modalidade e origem; receitas manuais e despesas; categorias/subcategorias dinâmicas, fixas/variáveis como classificação, sem indicador obrigatório dessa divisão. |
| FM-09.04 | C | Pagamentos parciais, lançamentos retroativos com data efetiva e de cadastro, estornos/correções rastreáveis. Empréstimos/financiamentos/dívidas, parcelamentos com geração automática e antecipação. |
| FM-09.05 | C | Valores de cartão a receber até confirmação pelo gestor, não administrador técnico; faturamento bruto e líquido; configuração de taxas, correções rastreáveis; taxas como despesas financeiras. Prazos reais pendentes (9.44). |
| FM-09.06 | T | Separar venda bruta, recebimento e taxa; se recebimento líquido for R$ 97 de venda R$ 100 com taxa R$ 3, evitar deduzir taxa novamente do resultado. Definir modelo de lançamento e datas após auditoria. Empréstimos/retiradas não devem ser tratados indiscriminadamente como faturamento/despesa operacional. |
| FM-09.07 | C | Pró-labore manual por sócio, retiradas adicionais, distribuição de lucros e adiantamentos classificados separadamente, dentro do perfil e com histórico. Valor real pendente. |
| FM-09.08 | C | Realizado e previsto separados; projeção de 30/60/90 dias usando obrigações e recebimentos conhecidos, sem inventar vendas futuras. |

### 9.2 Recorrências

- [C] Despesas mensais fixas e variáveis (aluguel, internet, água, energia etc.), geradas automaticamente como pendentes na virada do mês; confirmação manual de pagamento. Variáveis aguardam informação do valor.
- [C/T] Duração configurável: prazo determinado com início/fim (ex.: 12 meses) ou indeterminado até encerramento. Geração mês a mês, próximos meses visíveis na projeção. Definir vencimentos em meses curtos, regras de início/fim e retroatividade.
- [C] Edição oferece somente este mês, este e próximos ou somente próximos; não alterar pagamentos anteriores diretamente. Correção rastreável quando necessário.
- [T] Geração no backend, independente de acesso à interface; chave única por recorrência e competência, reexecução segura e recuperação de falhas. Não gerar duplicidades; não lançar valores variáveis desconhecidos como zero pago.

### 9.3 Indicadores, interface e relatórios

- [C] Faturamento bruto, receitas efetivamente recebidas, despesas pagas, resultado financeiro, contas a pagar/receber, ticket médio, pedidos, produtos mais vendidos, taxas, faturamento por modalidade, gastos com funcionários, motoboys e compras e comparação com período anterior. Substituir saldo disponível por resultado financeiro. Metas e indicadores de despesas fixas/variáveis fora da prioridade; análise de lucratividade por dia futura.
- [C] Atenção financeira: fechamentos sem aprovação, contas vencidas, recebimentos atrasados e divergências. Não incluir venda aberta como receita integrada.
- [C] Padrão DanceManager: donuts reutilizáveis, seções expansíveis, filtros superiores compactos/fixos, histórico, paginação, detalhes, gráficos de evolução e comparação. Reaproveitamento aprovado conceitualmente, não cópia automática de regras.
- [C] Referência visual enviada no capítulo 9 (`image(4).webp`): seletor horizontal **6 meses | 12 meses | Ano | Mês**, competência central com calendário, anterior/próximo, faixa informando período exibido; manter identidade FoodManager. Componente conceitual `FinancialPeriodFilter`, responsividade e compactação na rolagem. [P] Semântica exata de janelas, seleção direta e período personalizado ainda a validar; não inventar comportamento a partir da imagem.
- [C] Central de Relatórios: financeiros, vendas, caixa, delivery, compras e pessoas. Exportação Excel e PDF, comparações de períodos, histórico e pacote para contador. Separar relatório gerencial de DRE contábil oficial: não há custo real dos produtos vendidos nem estoque completo. Demonstrativo Gerencial de Resultado Financeiro aprovado; não afirmar lucro contábil com base em entradas menos saídas.

**Proposta de menu financeiro:** Visão Geral; Lançamentos; Contas a pagar; Contas a receber; Despesas recorrentes; Parcelamentos e dívidas; Evolução financeira. Preservar e ocultar gestão de contas, transferências e extratos por conta até validação. O mapa de navegação será definido na próxima fase.

## 10. Formalização, obrigações empresariais e administração

| ID | Estado | Requisito |
|---|---|---|
| FM-10.01 | I/P | Pastelaria Dois Irmãos em abertura de CNPJ; dois sócios; contador possivelmente existente, identidade e regime/natureza jurídica desconhecidos; conta PJ a confirmar. |
| FM-10.02 | I/P | Segundo relato, ainda não emite documentos fiscais, não tem funcionários formalmente contratados nem contratos escritos; formalização de motoboys desconhecida. Validar com contador e, quando necessário, orientação jurídica antes de operar. |
| FM-10.03 | C/F | Emissão fiscal por sistema externo planejada; registro da referência fiscal aprovado; integração fiscal própria centralizada no ERP Company futuramente. Definir exigências aplicáveis e procedimento fiscal antes de produção. |
| FM-10.04 | C | Relatórios de pagamentos a funcionários, prestadores e sócios; demonstrativos gerenciais; pacote contábil mensal ZIP com seleção de arquivos Excel/PDF. Conteúdo final com contador. |
| FM-10.05 | C/F | Contador futuramente com login exclusivamente de consulta/exportação autorizada, sem editar lançamentos. Gestores acessam dados financeiros sensíveis; autorização de contador a detalhar. |
| FM-10.06 | C | Tributos com valor informado manualmente, vencimento, pagamento; licenças, alvarás, renovações e alertas configuráveis. Sem cálculo tributário automático inicial. |
| FM-10.07 | C | Identidade híbrida confirmada: nome e logotipo da empresa em destaque, FoodManager discreto como tecnologia. Personalizar nome, logotipo, CNPJ, endereço, telefone em relatórios/comprovantes. ERP Company poderá administrar futuramente. |
| FM-10.08 | C | Histórico de operações críticas com data, autor e mudança; coletar apenas dados necessários; exportação gerencial pelos gestores. |
| FM-10.09 | C/P | Backups automáticos e recuperação exclusiva do administrador técnico. Frequência/retensão pendentes devido a preocupação com custo e carga. Proposta: diário últimos 7 dias, semanal 4 semanas, mensal 12 meses, cópia antes de mudanças críticas, restauração testada; definir após análise da infraestrutura. Trimestral/semestral isolado não recomendado. |
| FM-10.10 | C/F | Painel técnico com versão, backup, logs, usuários, manutenção e configuração dos módulos; inicialmente FoodManager, posteriormente ERP Company. Histórico de novidades por versão para gestores. |

**Pacote contábil proposto e aprovado como funcionalidade:** faturamento, receitas/despesas, fechamentos, taxas, pagamentos de colaboradores, remuneração dos motoboys, pró-labore, compras, contas a pagar/receber, tributos, demonstrativo gerencial. Seleção por competência e documentos; não substituir obrigações fiscais, contábeis ou trabalhistas.

## 11. Fluxos integrados e invariantes

```mermaid
flowchart TD
 A[Abertura do caixa] --> B[PDV e pedidos]
 B --> C[Comanda cozinha]
 C --> D[Pedido pronto]
 D --> E[Salão ou viagem]
 D --> F[Delivery e prestação de contas]
 E --> G[Conferência e encerramento]
 F --> G
 G --> H[Aprovação de um gestor]
 H --> I[Financeiro Geral]
 F --> J[Apuração semanal motoboys]
 J --> K[Aprovação e pagamentos]
 K --> I
 L[Compras e pagamentos] --> I
 M[Pessoas, pró-labore e obrigações] --> I
 I --> N[Relatórios e pacote contábil]
```

Pagamento pode ocorrer antes/depois da preparação; essa regra não está definida. O diagrama é macro, não sequência rígida de pagamento. Cada origem mantém seu histórico e referência no financeiro. Vendas, custódia, despesas, recebíveis e remuneração não são a mesma entidade. Integração deve ocorrer uma única vez por evento aprovado e ajustes devem referenciar o original. Valores monetários com precisão decimal/centavos; validação de totais e concorrência no backend; não confiar em dados calculados apenas na interface. [T] Critérios técnicos, a validar na arquitetura.

## 12. Mapa preliminar de módulos e prioridades

| Módulo | Escopo | Prioridade proposta |
|---|---|---|
| Infraestrutura, autenticação, autorização, auditoria | Base segura, dados isolados e backups | P0 |
| Pessoas e funções | Gestores, gerente, recepção, produção, motoboys | P0 |
| Produtos | Categorias, recheio, preço, disponibilidade | P0 |
| PDV e pedidos | Três modalidades, pagamentos, histórico | P0 |
| Impressão cozinha | Comandas, falhas, reimpressão, duas vias delivery | P0 |
| Caixa operacional | Abertura, conferência, encerramento e aprovação | P0 |
| Financeiro integrado | Realizado, previsto, lançamentos agrupados | P0 |
| Delivery e motoboys | Regiões, custódia, prestação, apuração | P0 (fórmula depende de planilha) |
| Compras | Registro simples, categorias, integração | P1 |
| Recorrências, parcelamentos, dívidas | Financeiro administrativo | P1 |
| Remunerações, pró-labore | Histórico e pagamentos | P1 |
| Dashboard e relatórios | Indicadores, Excel/PDF | P1 |
| Obrigações e pacote contábil | Tributos, alertas, ZIP | P2 |
| Personalização e administração técnica | Marca híbrida, versões, manutenção | P2 (segurança e backup essenciais são P0) |
| Homologação e implantação | Testes reais, operação piloto, condições fiscais | P0 |
| Estoque, fornecedores, fichas, TV, cardápio digital, fiscal próprio, multiunidade, ERP central | Evoluções | Futuro |

P0 essencial; P1 importante; P2 evolução. Não constitui ordem de commits definitiva. O MVP e requisitos de entrada em produção serão aprovados após wireframes/auditoria. Não comprometer requisitos fiscais, segurança ou recuperação de dados por ordem de prioridade.

## 13. Materiais e dependências

| ID | Material | Responsável | Prioridade | Situação |
|---|---|---|---|---|
| MAT-01 | Cardápio completo, categorias, preços e sabores | Cedeck/proprietários | Alta | Pendente |
| MAT-02 | Planilha de regiões e taxas do delivery | Cedeck/proprietários | Alta | Pendente |
| MAT-03 | Planilha dos motoboys (remuneração, troco, entregas e pagamentos) | Cedeck/proprietários | Alta | Pendente |
| MAT-04 | Planilhas financeiras e relatórios de fechamento atuais, se disponíveis | Proprietários | Média | Pendente |
| MAT-05 | Respostas do questionário (69 itens) | Cedeck/proprietários/contador | Alta | Pendente |
| MAT-06 | Logotipo | Proprietários | Baixa | Pendente |
| MAT-07 | CNPJ, endereço, telefone e dados empresariais | Proprietários/contador | Após formalização | Pendente |

A documentação e os wireframes podem avançar em paralelo. MAT-01 bloqueia cadastro real; MAT-02 e MAT-03 bloqueiam configuração real e regras de remuneração; MAT-05/07 podem bloquear requisitos específicos e homologação fiscal/trabalhista. Não inventar respostas nem utilizar dados de demonstração como produção.

## 14. Decisões técnicas e funcionais abertas (entre Cedeck e desenvolvimento)

| ID | Pendência | Momento de resolução |
|---|---|---|
| TEC-01 | Senha provisória individual, expiração, redefinição, autenticação e autorização | Segurança |
| TEC-02 | Ordenação dos mais vendidos (3.30), duplicação (3.31), preço de pedidos abertos | Produtos/PDV |
| TEC-03 | Alterações de comandas já impressas (4.31) e regras de cancelamento/estorno | PDV/cozinha |
| TEC-04 | Impressão provisória (5.52), estados de conferência, devolução e ajuste | Caixa |
| TEC-05 | Histórico de troca de motoboy (7.42), correção após entrega, custódia e prestação pendente | Delivery |
| TEC-06 | Permissões de compras (8.27), compra pendente (8.33), integração de compras de gaveta | Compras/financeiro |
| TEC-07 | Prazos e taxas dos cartões (9.44), tratamento bruto/líquido sem duplicidade | Financeiro |
| TEC-08 | Semântica do filtro de períodos (9.53), projeção, recorrências e calendário | Componentes/financeiro |
| TEC-09 | Backups (10.35), custo, retenção, restauração e testes | Infraestrutura |
| TEC-10 | Matriz completa de permissões, privacidade e retenção de dados de delivery | Segurança |
| TEC-11 | Impressora térmica, fila, impressão automática, contingência e conectividade | Infraestrutura/PDV |
| TEC-12 | Desabilitar contas sem quebrar dependências, validar saldos, correções e integração | Auditoria |
| TEC-13 | Compartilhamento de componentes, identidade híbrida e integração ERP Company | Arquitetura futura |
| TEC-14 | Requisitos fiscais, trabalhistas e formato de exportação oficial | Proprietários/contador antes da produção |

## 15. Estado técnico e histórico de desenvolvimento

Histórico informado na conversa; não é resultado de nova inspeção. FoodManager independente, com frontend, backend e banco próprios planejados; produção futura separada do DanceManager. Stack frontend informada: React, Chakra UI 3, Vite, ESLint, react-icons, React Router 7 (hash routes). Backend e persistência ainda não implementados segundo o histórico; Node/MongoDB são referências a avaliar. Ambiente Vercel planejado para frontend. Financeiro atual utiliza dados fictícios de novembro/2026 e estado em memória. Não usar em produção.

| Commit | Entrega histórica [E] |
|---|---|
| 01 | Estrutura inicial |
| 02 | Identidade visual |
| 03 | NavBar e revisão |
| 04 | Header |
| 05 | Rotas |
| 05A | Estrutura de testes nativos (`node --test`) |
| 06 | Componentes reutilizáveis |
| 07 | Início e rotas habilitadas/placeholder |
| 08 | Arquitetura financeira |
| 09 | Visão Geral financeira |
| 10 | Lançamentos |
| 11 | Drawer de lançamento |
| 12 | Filtros e paginação |
| 13 | Contas financeiras |
| 14 | Categorias/subcategorias nas configurações |
| 15 | Contas a pagar/receber e liquidação parcial |
| 16 | Movimentações, transferências e estornos |
| 17 | Evolução financeira e comparação |

Último commit informado como aplicado pelo usuário: 17. Relato anterior de 201 testes aprovados, 70 arquivos JS/JSX/MJS e 226 imports; não reexecutados aqui. Build, lint e validação de navegador ficaram pendentes por ausência de package.json/node_modules na fonte analisada anteriormente. Verificar baseline real e overlays dos ZIPs antes de qualquer alteração; não assumir que esses números refletem a versão atual. Uma auditoria preliminar mencionou possível saldo negativo em despesa de caixa e bloqueio em transferências; reavaliar na arquitetura simplificada sem apagar código. Plano 18–23 de auditoria foi pausado e não é autorização.

**Regras de trabalho:** não consultar GitHub a pedido do usuário; usar arquivos enviados no chat. Não alterar DanceManager em produção. Não implementar automaticamente após proposta. Trabalhar por commits incrementais autorizados, ZIP apenas dos arquivos criados/alterados mantendo raiz `frontend/` (e `backend/` quando aplicável); informar caminho completo, status de cada arquivo, exclusões, testes realmente executados e pendências; Conventional Commits em português; preservar dados e compatibilidade. Validar baseline, build, lint, testes e browser quando possível antes de afirmar entrega homologada.

## 16. Padrões visuais e componentes compartilháveis

FoodManager: primária `#A83F28`, acento `#DD7449`, sidebar `#EAD8C5`, fundo `#FAF7F2`, texto `#292524`, cards brancos; receitas `#166534`, despesas `#B91C1C`, pendências `#92400E`, transferências `#475569`. Histórico: NavBar 80/250 px, tooltips desktop e overlay mobile; header 70 px; navegação horizontal financeira. Confirmar nos arquivos. Identidade híbrida: empresa em destaque, marca FoodManager discreta. Usar referência do DanceManager para hierarquia, donuts, tabelas, paginação, filtros compactos, acordeões e exportação; manter cores próprias. O filtro financeiro da imagem do capítulo 9 é referência explícita. As telas e números demonstrativos do chat são wireframes, não aplicação real. Não pressupor biblioteca central já existente.

## 17. Roadmap geral e critérios de avanço

| Fase | Etapa | Estado em 10/12/2026 |
|---|---|---|
| I | Levantamento dos dez capítulos | Concluído inicialmente; regras pendentes permanecem |
| II.01 | Questionário de 69 perguntas (Word) | Entregue |
| II.02 | Documento Mestre v1.0 | Entregue nesta edição; sujeito a revisão |
| II.03 | Respostas e materiais | Pendente, em paralelo |
| II.04 | Mapa de módulos, telas, submódulos e navegação | Próxima etapa proposta |
| II.05 | Wireframes | Pendente |
| II.06 | Definição e aprovação do MVP | Pendente |
| II.07 | Auditoria técnica dos arquivos existentes | Pendente |
| II.08 | Arquitetura frontend/backend/banco, segurança e integrações | Pendente |
| II.09 | Roadmap definitivo por capítulos, prioridades, dependências e commits | Pendente |
| III | Desenvolvimento incremental | Pausado no Commit 17 |
| III | Testes integrados, impressão real, homologação com estabelecimento | Pendente |
| III | Implantação em produção | Pendente, depende das condições técnicas e legais |
| IV | Evoluções: estoque, TV, multiunidade, fiscal, ERP central | Futuro |

### Critérios mínimos propostos para homologação (não são testes executados)

1. Login individual e autorização validada no backend; perfis não acessam dados indevidos; inativação preserva histórico.
2. Duas estações criam pedidos concorrentes sem duplicidade; caixa fechado/conferência bloqueia vendas; mudanças de preço não afetam vendas anteriores.
3. Impressão real cozinha e duas vias delivery na mesma impressora; falha, reimpressão e contingência sem repetir venda/preparação inadvertidamente.
4. Pagamentos mistos e identificação de máquina; conferência de dinheiro e divergências, fechamento cruzando meia-noite, aprovação por um gestor; aprovação repetida não duplica financeiro.
5. Custódia de troco, entrega de máquina, prestação agrupada e remuneração semanal separados; pagamentos parciais e correções preservam o original.
6. Compras e caixa não duplicam despesas; cartões não compensados não entram como dinheiro recebido; taxas não descontadas duas vezes; recorrências sem duplicidade; contas desabilitadas sem quebrar o fluxo.
7. Relatórios reconciliam com origens e exportações; restauração testada; política de dados e processo fiscal/trabalhista aplicável validados; piloto com dados autorizados e aprovação dos responsáveis.

## 18. Questionário para os proprietários — 69 itens originais

Lista reproduzida do Word entregue. Todos os itens permanecem em aberto nesta versão; não são 69 bloqueios obrigatórios do MVP. Alguns são verificações de funcionalidades futuras, outros se repetem/complementam (ex.: 5.28 e 9.44). Manter a numeração do Word para facilitar retorno. Cedeck pode enviar respostas em partes, fotos do questionário preenchido ou arquivo atualizado.


### 01 — Estabelecimento

- [ ] 01. Quantas mesas existem atualmente?  [1.12]

### 02 — Usuários e funcionários

- [ ] 02. Quais dados e documentos serão necessários para os colaboradores?  [2.7]
- [ ] 03. Quais são as modalidades de contratação e remuneração?  [2.8]
- [ ] 04. Como funcionam os adiantamentos e vales?  [2.10]
- [ ] 05. Existe necessidade futura de controle de horário?  [2.11]
- [ ] 06. Precisam controlar faltas, atrasos e folgas?  [2.12]
- [ ] 07. Existe pagamento de horas extras?  [2.13]
- [ ] 08. Existem comissões ou bonificações?  [2.14]
- [ ] 09. Como funciona o consumo de produtos pelos funcionários? Existem descontos na remuneração?  [2.15]
- [ ] 10. Quais contratos e documentos serão necessários?  [2.16]
- [ ] 11. Como será definido o pró-labore de cada sócio?  [2.19]

### 03 — Produtos e cardápio

- [ ] 12. Existem diferentes tamanhos de pastéis?  [3.4]
- [ ] 13. Existem adicionais pagos?  [3.7]
- [ ] 14. É possível retirar ou substituir ingredientes?  [3.8]
- [ ] 15. Existe cobrança de embalagem?  [3.12]
- [ ] 16. A massa é produzida no estabelecimento ou comprada pronta?  [3.17]
- [ ] 17. Quando os recheios são preparados?  [3.18]
- [ ] 18. Os pastéis são montados somente após o pedido?  [3.19]
- [ ] 19. Existe uma quantidade padronizada de ingredientes?  [3.20]
- [ ] 20. Aceitam observações ou solicitações especiais nos pedidos?  [3.33]

### 04 — Vendas e atendimento

- [ ] 21. O pagamento ocorre antes ou depois do recebimento do pedido?  [4.1]
- [ ] 22. Aceitam cartão de débito e crédito?  [4.7]
- [ ] 23. Existem vendas fiadas?  [4.11]
- [ ] 24. Como é conferido o pagamento via Pix?  [4.12]
- [ ] 25. Como funciona o cancelamento durante a preparação?  [4.15]
- [ ] 26. Como funciona o cancelamento de uma venda já paga?  [4.16]
- [ ] 27. Como são tratados os motivos dos cancelamentos?  [4.17]
- [ ] 28. Existem descontos?  [4.18]
- [ ] 29. Existem cortesias?  [4.19]
- [ ] 30. Aceitam encomendas antecipadas?  [4.27]
- [ ] 31. Como a cozinha deverá receber as alterações nos pedidos já impressos?  [4.31]

### 05 — Abertura e fechamento de caixa

- [ ] 32. O dinheiro permanece na gaveta para o próximo expediente?  [5.4]
- [ ] 33. Os proprietários realizam retiradas durante o expediente?  [5.7]
- [ ] 34. Qual é a origem do dinheiro utilizado para reforçar o caixa?  [5.10]
- [ ] 35. O troco é entregue aos motoboys a cada entrega?  [5.11]
- [ ] 36. Todas as quatro maquininhas são da PagBank?  [5.13]
- [ ] 37. Onde são recebidos os pagamentos via Pix?  [5.14]
- [ ] 38. Quantas contas bancárias são utilizadas?  [5.15]
- [ ] 39. Quais são as taxas e os prazos de recebimento dos cartões?  [5.28]

### 06 — Pedidos, cozinha e produção

- [ ] 40. Como é feita a comunicação entre a cozinha e a recepção quando o pedido está pronto?  [Complementar]
- [ ] 41. Existe necessidade de algum aviso sonoro futuramente?  [6.14]

### 07 — Delivery e motoboys

- [ ] 42. Existe valor mínimo para pedidos de delivery?  [7.4]
- [ ] 43. Existem entregas gratuitas?  [7.6]
- [ ] 44. Como é calculada a remuneração dos motoboys?  [7.9]
- [ ] 45. Todos os motoboys recebem os mesmos valores?  [7.10]
- [ ] 46. Existe remuneração mínima garantida?  [7.11]
- [ ] 47. Qual é o dia do pagamento semanal?  [7.12]
- [ ] 48. Qual é o período de apuração semanal?  [7.13]
- [ ] 49. A taxa de entrega pertence integralmente ao motoboy?  [7.14]
- [ ] 50. São permitidos adiantamentos?  [7.16]
- [ ] 51. Existe auxílio combustível ou manutenção?  [7.17]
- [ ] 52. Como são resolvidas as divergências de dinheiro?  [7.24]
- [ ] 53. Todos precisam prestar contas antes do fechamento diário?  [7.25]
- [ ] 54. Existe remuneração quando a entrega é cancelada?  [7.30]

### 08 — Estoque e compras

- [ ] 55. Existem compras a prazo nos mercados?  [8.5]
- [ ] 56. Quais funcionários poderão registrar compras?  [8.27]
- [ ] 57. Precisam cadastrar compras ainda não pagas?  [8.33]

### 09 — Financeiro e relatórios

- [ ] 58. Quais são os prazos de recebimento por modalidade de pagamento? (Complementa o item 5.28.)  [9.44]
- [ ] 59. Qual é o valor habitual das despesas recorrentes?  [Complementar]
- [ ] 60. Como os sócios realizam suas retiradas e distribuições de lucros?  [Complementar]

### 10 — Formalização e obrigações empresariais

- [ ] 61. Quem é o contador responsável?  [10.4]
- [ ] 62. Qual será a natureza jurídica e o regime tributário da empresa?  [10.5]
- [ ] 63. A empresa terá conta bancária exclusiva para o CNPJ?  [10.6]
- [ ] 64. Qual sistema será utilizado para emissão fiscal?  [10.8]
- [ ] 65. Como são armazenadas as notas fiscais de compras?  [10.11]
- [ ] 66. Os motoboys possuem MEI ou outra forma de formalização?  [10.13]
- [ ] 67. Quais obrigações serão acompanhadas pelo contador?  [10.15]
- [ ] 68. Quais documentos e relatórios o contador precisa receber mensalmente?  [Complementar]
- [ ] 69. Quais tributos, licenças e obrigações deverão ser acompanhados pelo sistema?  [Complementar]

## 19. Registro de alterações e continuidade

| Versão | Data | Alterações | Situação |
|---|---|---|---|
| 1.0 | 10/12/2026 | Consolidação dos dez capítulos, identidade híbrida, pendências, questionário, histórico e roadmap preliminar | Entregue para revisão |
| 1.1 (prevista) | A definir | Incorporar respostas, materiais e decisões validadas | Não iniciada |

**Modelo para próxima atualização:** data; ID do requisito; estado anterior; estado novo; regra/decisão; origem (Cedeck, proprietário, contador ou teste); impacto em módulos, dependências e roadmap; validação realizada; próximo passo. Não substituir a referência sem registrar alterações relevantes.

**Etapa atual:** documentação v1.0 entregue, implementação pausada.

**Pendências dos proprietários:** 69 perguntas da seção 18, materiais MAT-01 a MAT-07, validações fiscais e trabalhistas. Solicitar atualização do questionário nas próximas revisões do projeto; não presumir respostas.

**Próximo passo:** elaborar o mapa completo de módulos e navegação do FoodManager, indicando o que já existe, o que será adaptado e o que será criado. Em paralelo, Cedeck pode reunir o cardápio, as planilhas e as respostas dos proprietários. Nenhuma alteração de código está autorizada por esta documentação.
