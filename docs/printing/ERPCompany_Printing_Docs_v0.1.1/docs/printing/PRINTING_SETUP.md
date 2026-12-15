<!-- ERP COMPANY — FOODMANAGER
@file PRINTING_SETUP.md
@module Printing Core / documentação
@layer Documentation
@description Manual de instalação e homologação das estações
@author ERP Company (elaboração assistida; revisão institucional pendente)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 0.1.0
@status Development — experimental
@scope PoC, preparação e procedimento futuro de implantação
@erpCore Adaptable
@history 2026-12-15 | 0.1.0 | DOCS | Initial consolidation / Consolidação inicial da PoC
-->
# Manual de instalação e homologação das estações

**ERP Company · FoodManager | Versão 0.1.0 | 15/12/2026**  
Estado: documentação experimental, não homologada para produção. Responsável institucional pela revisão: a definir.

## 1. Escopo, responsáveis e pré-requisitos

Suporte técnico instala a estação; desenvolvimento disponibiliza versão e configuração homologadas; administrador técnico autoriza a estação; responsável do estabelecimento valida os documentos e operação. Papéis propostos, não atribuições pessoais. Equipamento aprovado: Elgin i9 Full 2 SKU 2020, bobina 80 mm, ligação inicial USB proposta; confirmar driver, firmware, largura imprimível, guilhotina, interfaces e tabela de caracteres com fabricante na homologação. PC Windows na recepção, tablet de atendimento ainda não definido/comprado. O QZ deve rodar na estação, não no tablet. Não iniciar serviço de impressão antes de registrar a empresa e a estação autorizada no backend definitivo (a implementar).

## 2. Preparação virtual reproduzível

1. Baixar instalador oficial [QZ Tray](https://qz.io/download/), verificar versão e integridade conforme fornecedor; homologar antes de atualizar. Na PoC utilizou-se 2.3.0+1. Instalar normalmente; abrir pelo menu Iniciar e verificar ícone na bandeja.
2. Abrir [demo.qz.io](https://demo.qz.io/), conectar e localizar impressoras. No ambiente isolado, autorize somente a demonstração identificada. Se a CA própria já substituiu a raiz demo, a demonstração pode não ter a mesma confiança; use o assinador local e não autorize indiscriminadamente.
3. Teste de PDF: procurar `Microsoft Print to PDF`, Find Printer, Pixel Printing → Print HTML; salvar arquivo. Confirma transporte pixel, não ESC/POS.
4. Criar impressora virtual Windows: Configurações → Bluetooth e dispositivos → Impressoras e scanners → Adicionar manualmente → impressora local com configurações manuais → porta FILE: (Imprimir em arquivo) → Generic / Text Only → `FoodManager-ESC-POS` → não compartilhar, não tornar padrão. A saída poderá ser gravada automaticamente em Documentos. Verificar horário/nome, preservar arquivos antigos.
5. Localizar a impressora exata na aba Raw Printing; ESC/POS → Commands / Hex (textos de demonstração), depois `escpos_sample.bin` para dados de controle. Use `Upload a file...` para os binários T05–T07. Comparar bytes originais e recebidos, não extensão ou visual de texto.

## 3. Configuração da CA própria (laboratório)

Em máquina de teste, encerre QZ Tray via Exit. Abra PowerShell **administrativo somente para copiar o certificado público**. Se a conta administrativa for diferente, use o caminho absoluto da PKI criada pelo usuário de teste, nunca o caminho de outra conta por engano. Confira fingerprint do certificado público por canal confiável antes de copiar. Não faça isso em estação de produção sem autorização, backup e janela.

```powershell
$pki = "$env:LOCALAPPDATA\ERPCompany\Printing-Test-PKI" # ajustar se pasta de laboratório nova
$qz = "$env:ProgramFiles\QZ Tray"
& {
  $ErrorActionPreference = 'Stop'
  if (!(Test-Path "$pki\root-ca.crt" -PathType Leaf)) { throw 'Raiz nao encontrada' }
  if (!(Test-Path $qz -PathType Container)) { throw 'QZ nao encontrado' }
  if (Test-Path "$qz\override.crt") {
    $backup = "$pki\override-anterior-$(Get-Date -Format 'yyyyMMdd-HHmmss').crt"
    Copy-Item "$qz\override.crt" $backup
    Write-Host "Backup publico: $backup"
  } else { Write-Host 'Nao havia override.crt; registrar para rollback' }
  Copy-Item "$pki\root-ca.crt" "$qz\override.crt" -Force
  if ((Get-FileHash "$pki\root-ca.crt").Hash -ne (Get-FileHash "$qz\override.crt").Hash) { throw 'Copia divergente' }
  Write-Host 'Copia verificada'
}
```

Feche o shell administrativo, reinicie QZ como usuário normal. Abra o assinador experimental (guia de certificação) e confirme arquivo PRN e ausência de autorização por impressão. Não instalar a CA própria no trust store global do Windows. Não copiar chaves privadas para Program Files, navegador ou clientes.

### Restauração da configuração anterior

Encerrar QZ; registrar estado atual e preservar cópia do `override.crt`. No shell administrativo, localizar explicitamente a cópia `override-anterior-*.crt` registrada na instalação; validar hash e selecionar a correta. Copiar sobre `override.crt`; se comprovadamente não existia antes, remover somente o override instalado no teste após backup. Reiniciar QZ e testar configuração restaurada. Não restaurar certificado comprometido; não apagar `allowed.dat`, `blocked.dat` ou configurações indiscriminadamente. As listas de autorização são estado separado e devem ser revisadas pelo Site Manager.

## 4. Instalação física — checklist ainda pendente

- [ ] Conferir etiqueta do modelo, número de série, firmware, cabo, alimentação e bobina. Instalar driver oficial homologado; testar página do fabricante.
- [ ] Registrar empresa/unidade/estação, impressora exata, conexão, versão do driver e QZ. Confirmar estação independente dos logins pessoais. Não usar fallback de impressora padrão.
- [ ] Configurar confiança da CA de produção (a criar), estação autorizada e assinador definitivo. Validar WSS local e política de acesso; não abrir WebSocket na rede sem desenho e autorização próprios.
- [ ] Validar documentos SALÃO (preto sobre branco), VIAGEM (ícone de sacola antes e depois), DELIVERY (faixa preta com texto branco), duas vias, cozinha sem preço, cliente com preço e pagamento, delivery com campos de entrega/troco; todos dados fictícios no teste.
- [ ] Conferir largura útil, fonte, wrapping, acentos, ícones raster, corte parcial, papel, pedidos longos e caracteres especiais. CP850 e GS v 0 são candidatos testados apenas como transporte. Não presumir suporte físico.
- [ ] Simular falta de papel, tampa, cabo, desligamento, QZ fechado e reconexão. Verificar quais estados são observáveis e quando resultado é incerto.
- [ ] Confirmar pedido no PC e no tablet real; simultaneidade, conexão, isolamento e recebimento pela estação. Não instalar QZ no tablet.
- [ ] Testar falha em cada via e reimpressão identificada; nunca gerar nova venda para imprimir novamente. Validar fila MongoDB + QZ, recuperação e reinício real.
- [ ] Validar assinatura, bloqueio, renovação, strict mode e certificados de produção; testar controle por empresa/estação e auditoria.
- [ ] Aceite técnico e do cliente, treinamento, operação contingencial e registro de evidência. Sem esses itens, não liberar produção.

## 5. Operação diária proposta

Antes da abertura: verificar PC/estação, rede, spooler, QZ ativo, impressora/bobina, estado da fila, certificado válido; emitir teste não fiscal identificado se necessário. Durante expediente: acompanhar tarefas falhas/incertas, conferir papel, registrar reimpressões com motivo e autorização. Fim do expediente: conferir pendências de impressão e reconciliar sem alterar vendas. Não encerrar QZ/estação com tarefas em andamento. Se sistema indisponível, usar contingência manual aprovada e registrar posteriormente sem duplicar pedidos.

## 6. Registro de instalação (modelo)

Empresa/unidade: ___ | Estação ID: ___ | Responsável: ___ | Data: ___ | Ambiente: ___ | Windows/QZ/driver/firmware: ___ | Impressora/serial/conexão: ___ | Fingerprint CA e folha (públicos): ___ | Validade: ___ | Testes e evidências: ___ | Pendências: ___ | Aceite técnico: ___ | Aceite cliente: ___.

## 7. Referências

[Instalação QZ](https://qz.io/docs/using-qz-tray), [Assinatura](https://qz.io/docs/signing), [FAQ](https://qz.io/docs/faq), [Elgin i9 Full 2](https://www.elgin.com.br/impressora-termica-cupom-i9-full-2/p?idsku=2020). Documentação QZ consultada em 15/12/2026. Especificações físicas e disponibilidade devem ser conferidas antes da instalação.
