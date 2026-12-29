<!-- ERP COMPANY — FOODMANAGER
@file print-agent/desktop/README.md
@module Print Agent Desktop
@layer Documentation
@description EN: Windows QA build and validation / PT: Compilação e validação QA no Windows
@author Matheus Rodrigues
@created 2026-12-28
@lastModified 2026-12-28
@modifiedBy Matheus Rodrigues
@version 0.1.0
@status Development
@scope QA simulation only; no publication or production
@erpCore Adaptable
@history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Desktop build guide / Guia de compilação desktop
-->
# FoodManager Print Agent QA — Windows x64

Etapa 41.5.7.2. Aplicativo candidato de homologação em **simulação exclusivamente**. Núcleo, ponte HTTP local e interface da 41.5.7.1 reaproveitados. O executável não aceita configuração de transporte físico nesta entrega. O laboratório físico anterior permanece intacto. Nenhuma publicação, alteração de produção ou QZ Tray necessária.

## Compilar na máquina de desenvolvimento

Requisitos: Windows x64, Node 24 ou 26 conforme projeto, npm, acesso autorizado ao registro npm e downloads oficiais Electron/NSIS. O usuário final não precisa de Node/npm nem navegador externo. Dependências de compilação fixadas em Electron 45.8.2 e Electron Builder 26.18.0, sem dependências npm no runtime distribuído. Consultas oficiais: https://releases.electronjs.org/ e https://www.npmjs.com/package/electron-builder?activeTab=versions. Não há lockfile inventado: gerar, auditar e preservar o lockfile antes do build; ambiente de engenharia sem DNS npm. `npm ci` só após geração e auditoria do lockfile. Não usar `npm audit fix --force` nem ignorar alertas críticos/altos sem avaliação. Sem certificados comerciais; não desativar SmartScreen, antivírus ou política PowerShell. Se houver bloqueio, registrar o motivo e não executar.

```powershell
Set-Location C:\Projetos\FoodManager\print-agent\desktop
npm run check
npm test
npm install --package-lock-only --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw 'Falha ao gerar lockfile' }
npm audit --audit-level=high
if ($LASTEXITCODE -ne 0) { throw 'Auditoria exige revisão antes do build' }
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Falha na instalação das dependências' }
npm run dist:win
if ($LASTEXITCODE -ne 0) { throw 'Build não concluído' }
Get-FileHash .\dist\FoodManager_Print_Agent_Setup.exe -Algorithm SHA256
Get-AuthenticodeSignature .\dist\FoodManager_Print_Agent_Setup.exe | Select-Object Status,StatusMessage
```

`npm run start` permite prova de desenvolvimento com Electron (não habilita inicialização automática). `dist:win` cria o estágio `.stage` com lista explícita de 16 arquivos-fonte e 3 arquivos gerados, empacota somente os arquivos aprovados e usa NSIS x64, por usuário, sem publicar. O arquivo `.ps1` precisa estar em caminho real; `asar:false` evita caminho virtual para o diagnóstico somente leitura do spooler. A marca `.fm-stage` não é incluída nas regras `files` do empacotamento. Não são incluídos o servidor de pedidos, credenciais, `.env`, MongoDB, dependências do backend, testes, dados de clientes ou chaves privadas. `dist/`, `.stage/` e `node_modules/` ignorados; `package-lock.json` deve ser conferido, preservado e incluído no commit local autorizado após geração. Se um estágio contiver arquivo desconhecido, a preparação recusa apagar; conferir manualmente. O instalador, os arquivos compilados e caches não devem ser commitados.

## Operação e homologação

1. Encerre outros agentes QA. Em um ambiente Windows de teste, instale o `.exe` gerado somente se a origem e o hash forem conhecidos e as políticas de segurança permitirem. Não use produção. Confira atalho da área de trabalho e menu Iniciar.
2. No terminal da base FoodManager: `Set-Location C:\Projetos\FoodManager\backend`; `npm run lab:qa:printing:agent-integrated` (sem sufixo physical). Abra FoodManager Print Agent QA pelo atalho. Na interface, vincule com endereço e código temporário do laboratório, sem compartilhar código ou token. Inicia pausado; confirme um pedido fictício e retome. Esperado: duas vias aceitas em simulação, nenhum papel.
3. Feche a janela pelo X; a bandeja deve permanecer ativa. Confirme outro pedido fictício e reabra por duplo clique: total quatro vias simuladas se os dois pedidos forem os únicos eventos. Abrir o atalho novamente deve focar a mesma instância (por usuário, não serviço do Windows).
4. Pause, salve intervalo 1500 ms em Configurações. Encerre pelo menu da bandeja; reabra. Esperado: intervalo 1500, sem vínculo recuperado. Se precisar continuar o mesmo laboratório, solicite novo código digitando VINCULAR no terminal do servidor após encerrar o agente anterior. Nenhum código, token, endereço temporário ou chave de prova persistido; não há credencial permanente para DPAPI nesta entrega.
5. No menu da bandeja, habilite `Iniciar após entrar no Windows`, confira no Gerenciador de Tarefas/Configurações e teste saída/login em máquina de teste. Abre oculto, sem vínculo e sem envio. Desabilite e confira. Não precisa reiniciar a máquina principal se não for conveniente; marque a validação de login como pendente. Não é serviço antes do login.
6. Encerre pelo menu da bandeja; verifique que o aplicativo encerrou e que o servidor permaneceu independente. Encerre servidor do laboratório. Desinstale pela interface do Windows; conferir remoção de atalhos e da entrada de inicialização própria. Preferências não secretas permanecem no perfil por projeto, sem apagar outros dados. Desinstalação/atualização com agente em execução não homologada: encerre explicitamente antes.
7. Opcional: teste em Windows de laboratório sem Node/npm e sem QZ Tray, com backend disponível por loopback (ambiente QA requer backend local separado). Não desinstale ferramentas do ambiente principal apenas para provar independência. Documente limitações.

A interface continua em HTML local com renderer sandbox, contextIsolation e Node integration desligada; sem IPC genérico, downloads, webviews, permissão ou navegação externa. Sessão Chromium não persistente; comunicação exclusiva com a ponte local em memória. Preferência de intervalo gravada por substituição atômica de arquivo, validação estrita; opção de autostart mantida pelo Windows, opt-in via bandeja. App inicia sem autorização após relançamento; produção, HTTPS remoto, identidade comercial persistente, assinatura e atualização comercial são gates separados. Aceite da camada desktop não equivale a prova física nem liberação de produção. A 41.5.8 deverá conectar o modo físico ao aplicativo instalado com autorização explícita e validar papel com janela fechada. Não alterar os controles existentes para contornar essa limitação.
