<!-- ERP COMPANY — FOODMANAGER
@file PRINTING_TEST_REPORT.md
@module Printing Core / documentação
@layer Documentation
@description Relatório de testes e homologação
@author ERP Company (elaboração assistida; revisão institucional pendente)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 0.1.0
@status Development — experimental
@scope Execução histórica 15/12/2026 e revalidação local desta entrega
@erpCore Adaptable
@history 2026-12-15 | 0.1.0 | DOCS | Initial consolidation / Consolidação inicial da PoC
-->
# Relatório de testes e homologação

**ERP Company · FoodManager | Versão 0.1.0 | 15/12/2026**  
Estado: documentação experimental, não homologada para produção. Responsável institucional pela revisão: a definir.

## 1. Escopo e fontes

PoC em Windows do usuário com QZ Tray e impressora virtual; fila SQLite com transporte simulado. Fonte histórica: mensagens, prints e arquivos PRN compartilhados no chat FoodManager em 15/12/2026. Revalidação desta entrega: arquivos binários disponíveis no ambiente, código local dos protótipos e autoteste T09. Prints e relatos não equivalem a testes independentes realizados pelo redator. A ausência de PRN nos casos negativos foi confirmada pelo usuário. Não houve Elgin física, tablet real, servidor de produção ou MongoDB integrado. Nenhuma alteração no Commit 17 reportada; não foi feita nova auditoria do repositório.

## 2. Testes preliminares

| ID | Cenário | Resultado e limite |
|---|---|---|
| T01 | Conexão navegador/QZ | Aprovado pelo histórico de teste local |
| T02 | Identificação de impressora | Aprovado, `FoodManager-ESC-POS` reconhecida |
| T03 | Impressão HTML/PDF | Aprovado via demonstração, texto/imagem; não prova RAW |
| T04 | RAW Commands/Hex/amostra | 31, 52 e 357 bytes observados; últimos contêm controles ESC/POS, não prova execução física |
| T05 | Acentos CP850 | 127 bytes idênticos; renderização física pendente |
| T06 | Ícones sacola | 3126 bytes idênticos; raster e nitidez física pendentes |
| T07 | Duas vias | 3403/3440 bytes individuais; 6843 em sequência, íntegros; corte físico pendente |
| T08 | Assinatura demo e duas tarefas | 73 bytes no primeiro teste; duas vias idênticas aos originais; usuário confirmou sem autorização; demo não produção |
| T09 | Falhas e fila | Cenários abaixo; QZ local e SQLite simulado separados, não integração fim a fim |

Resultado histórico: 9/9 grupos aprovados no escopo indicado. T09 é grupo composto; não somar contagens como independentes.

## 3. Cenários de falha

| ID | Ação | Resultado histórico |
|---|---|---|
| T09.1 | Exit QZ, tentar imprimir | Erro de conexão e zero PRN após repetição confirmada |
| T09.2 | Reabrir QZ | Conexão e duas tarefas aceitas; reconexão manual |
| T09.3 | Renomear impressora virtual | Falha localizada; sem fallback no fluxo exibido |
| T09.4 | Clique repetido | Botão bloqueado no protótipo T08, uma execução reportada; não prova backend |
| T09.5 | Falha antes da via 02 | Via 01 enviada, via 02 falha conhecida, saída simulada 1 |
| T09.6 | Recuperar via 02 | Via 01 não repetida, via 02 2 tentativas, 1 saída |
| T09.7 | Confirmar repetidamente | Mesmo pedido, 2 tarefas, nenhuma duplicação observada |
| T09.8 | Reiniciar servidor | Histórico preservado segundo usuário; recuperação da reserva também demonstrada |
| T09.9 | 8 solicitações simultâneas | Backend reconheceu repetições; mesmo cliente/servidor local; PC+tablet real pendente |
| T09.10 | Ctrl+F5 e confirmar de novo | Estado preservado, 1 pedido, 2 tarefas, 2 saídas |
| T09.11 | Confirmação perdida/interrupção | Resultado incerto não reenviado automaticamente; resolução manual de ambas as hipóteses, sem duplicação simulada |

Resultado histórico: 11/11 no ambiente experimental. Novo autoteste reproduz 9 verificações HTTP/SQLite; consulte `evidence/t09-self-test.txt`.

## 4. Certificação e segurança

CA experimental própria criada, SHA512 `Verified OK`, override instalado após backup e hash igual, impressão virtual silenciosa confirmada. A renovação com nova chave manteve a mesma raiz e funcionou sem reconfiguração no cenário observado. Não equivale a infraestrutura de produção.

| ID | Cenário | Resultado / camada |
|---|---|---|
| SEG-01 | Adulteração da mensagem | Verification failure, OpenSSL |
| SEG-02 | Cadeia com/sem raiz confiável | OK / error 20, OpenSSL |
| SEG-03 | Data simulada após validade | error 10, OpenSSL; teste no QZ pendente |
| SEG-04 | Assinatura inválida | Request blocked, QZ; nenhum PRN segundo usuário |
| SEG-05 | Sem token, inválido, origem indevida | HTTP 403, assinador experimental; não valida RBAC/tenant/restrição de comandos |
| SEG-06 | Renovar folha e chave | Validação OpenSSL e PRN aceito sem autorização, mesma raiz |
| SEG-07 | Bloquear original, manter renovado | Manual local eficaz, Connection blocked by client e zero PRN confirmado; folha renovada aceitou. CLI falhou; revogação central pendente |

Resultado histórico: 7/7 cenários no escopo experimental. Não confundir teste de segurança parcial com homologação completa. A confirmação de que a última impressão após bloqueio não pediu autorização não foi explicitamente registrada; o arquivo e sucesso de envio foram observados, e a renovação silenciosa já havia sido confirmada anteriormente.

## 5. Evidência revalidada nesta entrega

Consulte [manifesto](../../evidence/MANIFEST.md) para nomes, tamanhos, SHA-256 e pares. Foram comparados nove pares byte por byte, todos idênticos. Os três PRN de CA própria contêm 78 bytes cada, com `ESC @` e texto fictício; não provam por si a identidade do certificado (isso depende dos logs/prints do teste). Autoteste de T09 executado novamente em Node 22.16.0, 9/9 aprovados; aviso de API SQLite experimental. Nenhuma nova execução no QZ/Windows do usuário foi realizada nesta entrega.

## 6. Critérios antes da produção

| Gate | Situação |
|---|---|
| 07.04 layouts definitivos | Adiado pelo usuário; concluir seis variações, complementares e validação física |
| 07.05 e 07.08.6 PC/tablet | Teste local feito; equipamentos reais e concorrência pendentes |
| 07.08.5 Elgin | Aguardando equipamento; papel, qualidade, corte, charset, ícones, falhas físicas |
| 07.08.7 MongoDB + QZ | Pendente; transação, filas, workers, autorização, concorrência multiestação, recuperação |
| Segurança da PKI | Pendente: CA produção, segredos, strict mode, bloqueio automatizado/verificado, revogação e expiração no QZ, política de falha CRL |
| Segurança do assinador | Pendente: validar payload, job, empresa/estação, permissões, allowlist, replay, auditoria, rate limit |
| Admin certificados | Requisito confirmado, implementação e alertas a aprovar |
| Instalação e treinamento | Pendente: aceite técnico e do cliente, contingência, rollback |
| Documentação | v0.1.0 inicial; revisão e consolidação v1.0 após homologação |

## 7. Aceite

Resultado desta etapa: prova de viabilidade virtual positiva; escolha tecnológica aprovada condicionalmente. Não liberar produção. Responsável pela homologação final e data: a definir. Próxima etapa: roadmap de implementação e commits, com gates acima preservados. Custos de licença registrados: R$ 0,00; não é orçamento total. O escopo da documentação não inclui implementar novos recursos ou modificar o sistema.
