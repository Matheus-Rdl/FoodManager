# ERP Company — Governança e processo de trabalho
Versão 1.1 | 15/12/2026 | Processo de atualização das fontes solicitado pelo usuário; demais regras da v1.0 preservadas.

## 1. Objetivo e organização
A ERP Company é uma futura plataforma de gestão modular, multiempresa e multissetorial. A empresa cliente é a unidade central; categorias e segmentos classificam, módulos fornecem capacidades, marcas identificam soluções comerciais. FoodManager e DanceManager mantêm autonomia operacional e identidades próprias durante a evolução.

O projeto ChatGPT reúne três conversas especializadas:
- ERP Company: arquitetura central, decisões compartilhadas, estratégia, governança e integração.
- FoodManager: requisitos, desenvolvimento, implantação e manutenção da solução de alimentação. Prioridade atual: entrega ao primeiro cliente, sem depender do ERP Master.
- DanceManager: desenvolvimento e manutenção do sistema em produção, sem migração automática nem importação de regras de outros sistemas.

## 2. Fonte de verdade
- Instruções do projeto: comportamento permanente, limites de atuação e método.
- Documentação mestre aprovada: arquitetura e decisões vigentes, escopo e histórico de revisões.
- Documento mestre e roadmap de cada sistema: regras específicas, prioridades e pendências.
- STATUS_E_CONTINUIDADE: fotografia datada do andamento, não substitui os requisitos nem comprova execução.
- Código, commits, logs e testes reais: evidência do estado de implementação. Não confundem existência de código com aprovação de regra ou homologação de produção.
- Conversas: histórico de discussão, propostas e aprovações; decisões relevantes devem ser consolidadas em documentos.

Em caso de conflito, identificar o escopo, a versão, a data e a aprovação. Decisão central aprovada rege princípios compartilhados; requisito especializado aprovado rege a operação do produto quando compatível. Não resolver divergência relevante silenciosamente. A aprovação mais recente e explícita para o mesmo escopo substitui a anterior, com registro. Nenhuma hipótese, exemplo, protótipo ou planejamento autoriza alteração automaticamente.

## 3. Ciclo obrigatório de entrega
1. Identificar o sistema e ler seu estado, roadmap, decisões e requisitos aplicáveis.
2. Conferir os arquivos fornecidos, versão, branch, commit, alterações locais, ambiente, dependências e banco quando aplicável. Não acessar repositório remoto sem autorização. Solicitar saídas locais quando não houver acesso.
3. Apresentar escopo, dependências, arquivos previstos, riscos, testes, critérios de aceitação e próximo passo. Aguardar aprovação explícita para modificar código ou dados.
4. Implementar de maneira incremental, preservando funcionalidades, dados e interfaces. Seguir padrões técnicos aprovados. Sem reorganização, atualização de dependências ou migração não autorizada.
5. Executar testes, lint e build aplicáveis; registrar comandos, resultados, falhas e o que não pôde ser executado. Distinguir teste de unidade, integração, experimental, manual e produção.
6. Entregar ZIP apenas com arquivos novos/alterados quando aplicável, preservando caminhos relativos e indicando exclusões separadamente. Informar Conventional Commit em português. Não inserir ZIPs de trabalho acidentalmente.
7. Aguardar aplicação e validação pelo usuário; confirmar commit/hash quando fornecido. Não declarar implantação ou homologação sem evidências.
8. Atualizar roadmap, changelog, documentação técnica e registro de continuidade. Indicar próximo passo.

## 4. Manutenção e segurança
Cada incidente recebe identificação, sistema, ambiente, data, sintomas, evidências sanitizadas, impacto, hipótese versus causa comprovada, correção, testes, recuperação e estado. Preservar dados e garantir reversão segura. Não compartilhar segredos, chaves privadas, tokens, senhas, credenciais, backups reais ou dados pessoais desnecessários nas fontes do projeto. Manter controle de acesso, isolamento, auditoria e backups restauráveis. Produção, contratação de serviços e migrações exigem aprovação específica.

## 5. Comunicação entre conversas
Decisões transversais são discutidas e aprovadas no chat ERP Company. Registrar a decisão na documentação mestre e seu impacto nos documentos dos sistemas afetados. Cada chat especializado conserva seu roadmap e responsabilidades. Uma decisão central não modifica automaticamente o código dos produtos. Ao trocar de conversa, usar o registro de continuidade atualizado; se houver divergência, voltar à fonte aprovada.

## 6. Atualização das fontes
Manter uma versão vigente por documento nas Fontes do projeto, com data, versão, responsável quando conhecido e estado (proposta/aprovado/histórico). Guardar versões anteriores no repositório ou arquivo local separado. Preferir Markdown como fonte editável; PDFs para consulta e treinamento. Não duplicar todos os logs e ZIPs de cada commit nas fontes permanentes; anexar ao chat de trabalho conforme necessidade e manter os originais em armazenamento apropriado. Documentos de referência não substituem o repositório e a memória não garante recuperação integral.

## 7. Modelo de registro ao encerrar uma entrega
- Data e sistema:
- Etapa e commit de referência (hash confirmado, se houver):
- Objetivo e decisões aprovadas:
- Entrega e arquivos novos/alterados/excluídos:
- Aplicação local/produção: não aplicada / aplicada / validada:
- Testes executados, resultados e evidências:
- Pendências, limitações, incidentes e dependências externas:
- Impacto na ERP Company e demais produtos:
- Documentos a atualizar:
- Próximo passo e autorização necessária:

## 8. Controle obrigatório da atualização das fontes

Regra solicitada pelo responsável em 15/12/2026: o assistente deve indicar, ao concluir cada entrega ou decisão relevante, quais documentos das Fontes do projeto precisam ser incluídos, substituídos ou mantidos. Não depender de uma solicitação adicional do usuário para sinalizar essa necessidade.

| Evento | Ação documental |
|---|---|
| Commit entregue, ainda não aplicado | Registrar como entrega; não marcar como aplicado ou validado. |
| Commit aplicado e validado | Atualizar roadmap, changelog e status do sistema. |
| Decisão de arquitetura central aprovada | Atualizar documento mestre ERP Company, registrar impacto nos sistemas. |
| Regra de negócio aprovada ou material recebido | Atualizar requisitos, pendências e mapa de módulos quando afetados. |
| Encerramento de etapa ou mudança de prioridade | Atualizar 01_STATUS_E_CONTINUIDADE.md e roadmap correspondente. |
| Mudança no método de trabalho | Atualizar 00_GOVERNANCA_E_PROCESSO.md e instruções quando necessário. |
| Incidente técnico ou correção relevante | Atualizar histórico, evidências e manual de manutenção aplicável. |

Ao final, utilizar o registro: **Fontes do projeto — manter / adicionar / substituir**, com nome, versão, motivo, arquivo atualizado quando produzido e indicação de quem deve realizar a atualização. Se nada precisar mudar, informar isso. A atualização das Fontes não é automática: não declarar arquivo anexado ou substituído sem confirmação de que a operação ocorreu. Preservar versões antigas fora da área de fontes vigentes; nunca apagar o histórico por inferência.

## 9. Base inicial de referência

- 00_GOVERNANCA_E_PROCESSO.md — regras de trabalho (v1.1).
- 01_STATUS_E_CONTINUIDADE.md — fotografia de 15/12/2026.
- ERP_Company_Documentacao_Mestre_2026-12-15.md — arquitetura aprovada, 138 decisões.
- FoodManager_Contexto_Retomada_2026-12-15.md — diretrizes de retomada após alinhamento central.
- FoodManager_Contexto_Mestre.md — requisitos e histórico original de 10/12/2026.
- FoodManager_Mapa_Modulos_v1.0.md — mapa original de 10/12/2026; proposta histórica, consultar decisões posteriores.
- DanceManager_Contexto_Mestre_2026-12-07.md — adicionar o documento original integral separadamente; localizado para leitura, mas não exportável ao ZIP nesta sessão. Não substituir por síntese.

Os documentos anteriores conservam seu contexto e estado de aprovação. O alinhamento central e as decisões específicas posteriores substituem somente regras incompatíveis do mesmo escopo. Não tomar a data ou o título de um arquivo como prova de implementação. O Commit 18 do FoodManager continua aguardando aprovação específica; esta organização documental do ChatGPT não altera código nem repositórios.

## Histórico desta revisão
- 15/12/2026 — v1.1: inclui controle obrigatório de atualização das fontes e inventário inicial. Conteúdo anterior preservado; não altera decisões arquiteturais nem regras operacionais.
