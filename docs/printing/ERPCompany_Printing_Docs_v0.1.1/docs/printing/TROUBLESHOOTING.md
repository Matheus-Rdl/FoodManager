<!-- ERP COMPANY — FOODMANAGER
@file TROUBLESHOOTING.md
@module Printing Core / documentação
@layer Documentation
@description Solução de problemas e manutenção
@author ERP Company (elaboração assistida; revisão institucional pendente)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 0.1.0
@status Development — experimental
@scope Runbook experimental; rotinas e requisitos de produção a aprovar
@erpCore Adaptable
@history 2026-12-15 | 0.1.0 | DOCS | Initial consolidation / Consolidação inicial da PoC
-->
# Solução de problemas e manutenção

**ERP Company · FoodManager | Versão 0.1.0 | 15/12/2026**  
Estado: documentação experimental, não homologada para produção. Responsável institucional pela revisão: a definir.

## 1. Guia de atendimento rápido

| Sintoma | Causa provável / ação segura | Confirmação |
|---|---|---|
| `Unable to establish connection with QZ Tray` | QZ fechado, configuração WSS, DNS/TLS local ou porta. Verifique ícone, reinicie QZ e página, confirme WSS `localhost.qz.io:8181` e console. Não desative TLS, firewall ou proteções. | Conexão ativa, impressora correta |
| Impressora não encontrada | Nome alterado, driver/spooler, estação errada. Confirme nome exato; não usar fallback padrão. | Localização exata e teste único |
| Arquivo PRN salvo sem diálogo | Comportamento observado da porta FILE:. Conferir Documentos, nome e horário; guardar saída antes de repetir. | Bytes e horário corretos |
| Commands/Hex só produz texto | Demonstração inicial não contém formatação complexa. Usar amostra binária ESC/POS e comparar bytes. | Comandos de controle presentes |
| Botão bloqueado após clicar | Proteção UX durante processamento; não prova idempotência. Conferir pedido e fila no backend. | 1 pedido e 2 tarefas únicas |
| Processar pendentes parece não fazer nada | Não há tarefa elegível ou estado incerto. Conferir estado e histórico. Melhorar feedback na implementação. | Mensagem explícita a desenvolver |
| `openssl` não reconhecido | PATH ausente ou ferramenta não instalada. Usar executável do Git conforme guia. | `openssl version` |
| Caminho `C:\override.crt` inexistente | Variáveis `$pki/$qz` perdidas em nova sessão PowerShell. Redefinir e testar caminhos. | Test-Path e hash |
| Erro de senha/chave | Senha errada, pasta original/renovada confundida ou chave não corresponde. Não enviar segredo; conferir caminho e cadeia. | Autoteste SHA512 |
| `403 Forbidden` | Host, origem, token, tipo de conteúdo inválidos, ou autorização negada. Testar legitimamente; não contornar. | Requisição legítima aceita, indevida negada |
| `Request blocked` / `Connection blocked by client` | Assinatura inválida ou certificado bloqueado; validar série/fingerprint, validade, estado da estação. Não autorizar desconhecido. | Bloqueado não imprime; válido imprime |
| `Failed to retrieve QZ CRL` | Falha de consulta observada; diagnosticar rede/proxy e política de revogação QZ. Não assumir certificado revogado ou válido com base nisso. | Política de confiança validada; incidente se não verificado |
| `--block` retorna sem bloqueio | INC-PRINT-001: folha previamente autorizada; hipótese de comportamento interno, causa não demonstrada no binário. | Site Manager e tentativa real com folha bloqueada |
| Arquivo oculto/caminho `%LOCALAPPDATA%` não interpretado | Usar caminho absoluto do certificado público no campo Nome. | Folha identificada pelo fingerprint |

## 2. INC-PRINT-001 — bloqueio local

Data 15/12/2026; QZ 2.3.0+1. `--block` foi tentado e não produziu entrada visível em Blocked. A importação manual pela aba Blocked deixou inicialmente a folha também em Allowed. Removida a autorização antiga e reiniciado QZ, a conexão foi bloqueada e nenhum PRN gerado segundo usuário; folha renovada continuou funcionando. Não foi demonstrada a causa raiz do comando, nem automatização/propagação. Em produção, não usar apenas código de retorno. Acompanhar versão, reproduzir em ambiente isolado, validar as listas e testar com certificado específico. Ver guia de certificação para detalhes. Registrar como pendência de segurança, não como resolvida globalmente.

## 3. Recuperação de tarefas e contingência

| Estado | Ação |
|---|---|
| Pendente | Reservar atomicamente e processar uma vez |
| Processando | Não reservar por outro worker; lease/claim e fencing a implementar; após interrupção sem confirmação, marcar incerta |
| Falha antes do envio, comprovada | Recuperar somente a via afetada; registrar motivo/tentativa |
| Enviada/aceita pelo QZ | Não reenviar automaticamente; aceitação do spooler não prova papel impresso |
| Resultado incerto | Conferir fila/spooler/papel com operador autorizado. Se já saiu, registrar verificação; se comprovadamente não saiu, reencaminhar somente aquela via. Se não houver certeza, manter pendência e escalar |
| Reimpressão solicitada | Ação explícita, autorizada, identificada como REIMPRESSÃO, auditada; não duplicar venda |

A fila de produção deverá manter chave única por empresa/pedido/documento/revisão/via, transação no pedido + intenção de impressão, controle de concorrência e tentativas. A implementação real precisa distinguir aceitação QZ de confirmação física. Não prometer exatamente uma impressão física em caso de falhas de comunicação. Ajustar a UI para informar “Nenhuma tarefa de impressão pendente”. Não usar reset do protótipo em produção.

## 4. Plano de manutenção proposto (a aprovar)

| Frequência / evento | Rotina | Responsável sugerido | Evidência |
|---|---|---|---|
| Abertura diária | Verificar QZ, rede, bobina, estação, fila, validade/estado certificado | Operação da recepção | Checklist e ocorrências |
| Durante expediente | Monitorar falhas/incertas e divergências; aplicar contingência | Recepção/gerência autorizada | Histórico de tarefas |
| Fechamento diário | Conciliar pendências e registrar ações | Responsável do caixa/recepção | Registro de pendência |
| Semanal | Revisar erros, repetição, tempo de fila, estações sem contato | Suporte técnico | Relatório semanal |
| Mensal | Verificar validade de raiz/folhas, versões, backups e inventário, capacidade | Administração técnica | Inventário e plano |
| 30/15/7 dias antes do vencimento | Alertar, planejar, emitir e validar substituto | Administração técnica | Ordem de mudança e teste |
| Atualização QZ/Windows/driver/Node | Homologar em staging, testar impressão, certificados e recuperação antes de distribuir | Desenvolvimento/QA | Evidências e release |
| Comprometimento de chave | Suspender assinaturas, bloquear, rotacionar, verificar cada estação | Segurança/admin técnico | Incidente e aceite |
| Troca de PC ou impressora | Revogar identidade antiga, instalar/autorizar nova, testar | Suporte/admin técnico | Ficha de estação |
| Restauração/backup | Testar recuperação de fila e metadados, restaurar segredos via processo restrito; frequência e retenção conforme arquitetura de backup aprovada | Infraestrutura | Relatório de restauração |

Não há automação desses alertas ou rotinas implementada hoje. Frequências acima são sugestão de operação, não substituem políticas 06.11 nem definem RPO/RTO novos. Evitar atualizar simultaneamente todas as estações; piloto, aceite, rollout gradual, rollback autorizado. Monitorar também validade da raiz e disponibilidade de consulta de status, não apenas folha.

## 5. Registro de mudança / incidente

ID: ___ | Data/hora e fuso: ___ | Produto/ambiente/empresa: ___ | Estação: ___ | Versões: ___ | Sintoma/impacto: ___ | Certificado (fingerprint público): ___ | Estado de fila e tarefas: ___ | Evidências sanitizadas: ___ | Ação autorizada por: ___ | Causa confirmada ou hipótese: ___ | Correção/rollback: ___ | Testes: ___ | Resultado: ___ | Responsável: ___ | Próximo passo: ___.

Não registrar chaves, tokens, senhas nem dados pessoais desnecessários. Atualizar CHANGELOG e guias após mudança; repetir testes afetados. Incidente crítico não deve ser fechado sem evidência da recuperação e verificação das estações afetadas.
