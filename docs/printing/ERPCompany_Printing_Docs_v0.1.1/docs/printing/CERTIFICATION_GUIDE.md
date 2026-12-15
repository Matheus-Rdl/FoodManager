<!-- ERP COMPANY — FOODMANAGER
@file CERTIFICATION_GUIDE.md
@module Printing Core / documentação
@layer Documentation
@description Manual técnico de certificação digital
@author ERP Company (elaboração assistida; revisão institucional pendente)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 0.1.0
@status Development — experimental
@scope PoC 07.08.2–3; referência para desenvolvimento e operação técnica
@erpCore Adaptable
@history 2026-12-15 | 0.1.0 | DOCS | Initial consolidation / Consolidação inicial da PoC
-->
# Manual técnico de certificação digital

**ERP Company · FoodManager | Versão 0.1.0 | 15/12/2026**  
Estado: documentação experimental, não homologada para produção. Responsável institucional pela revisão: a definir.

## 1. Finalidade e arquitetura

A assinatura digital permite que o QZ Tray verifique a autenticidade e a integridade das mensagens de impressão. Com confiança e configuração adequadas, elimina a confirmação a cada comanda. Não é exigência da Elgin, certificado fiscal, e-CNPJ, ICP-Brasil nem substituto de HTTPS. A conexão WSS local do QZ tem sua própria infraestrutura de TLS; não confundir com a assinatura de mensagens.

Fluxo aprovado: PC/tablet → backend autenticado → pedido e fila persistente → estação autorizada da recepção → QZ Tray (WSS local) → impressora. O backend autoriza e assina as mensagens válidas; a estação recebe material público. Não distribuir as chaves privadas. Um certificado de assinatura pode atender várias estações que confiam na mesma CA. Cada estação mantém sua identidade técnica e autorização próprias; isso não é o certificado de assinatura. A quantidade definitiva de certificados por ambiente/produto/cliente depende da avaliação de impacto e isolamento.

| Arquivo | Finalidade | Distribuição |
|---|---|---|
| root-ca.key | Chave da autoridade emissora | Offline e criptografada, nunca no cliente ou Git |
| root-ca.crt | Certificado público da raiz | Distribuição controlada às estações |
| private-key.pem | Chave de assinatura RSA PKCS#8 | Somente assinador autorizado, protegida |
| digital-certificate.txt | Certificado público X.509 da assinatura | Backend/estação conforme integração |
| override.crt | Cópia pública da raiz usada pelo QZ Tray | Estações autorizadas; não é a chave privada |
| foodmanager.csr / signing.ext / root-ca.srl | Solicitação, extensões e controle de série | PKI restrita; preservar histórico de emissão |

## 2. Registro do laboratório

Windows, PowerShell, QZ Tray 2.3.0+1, OpenSSL 3.5.9 conforme terminal do usuário, Node.js e Chrome. Caminho: `%LOCALAPPDATA%\ERPCompany\Printing-Test-PKI`. Raiz experimental RSA 3072, AES-256-CBC na chave, validade 90 dias, de 15/12/2026 a 15/03/2027. Folha original RSA 2048, chave criptografada, 30 dias (14/01/2027), série final C629; folha renovada 45 dias (29/01/2027), série final C62A. Assinatura das mensagens RSA-SHA512; assinatura dos certificados SHA256. Nomes CN iguais nas duas folhas; identificação pelo fingerprint e série, nunca só pelo nome. Datas históricas baseadas nos resultados informados em 15/12, não datas de produção.

## 3. Reprodução da PKI experimental (uma vez, em pasta nova)

Não execute em cima da pasta histórica. Os comandos abaixo reproduzem a técnica utilizada, com proteção adicional contra sobrescrita; valide em laboratório. Use PowerShell comum. Se a ferramenta não existir, consulte o caminho alternativo `C:\Program Files\Git\mingw64\bin\openssl.exe`; não modifique o PATH sem necessidade. Em nova sessão, redefina as variáveis. Nunca publique a senha nem a informe na linha de comando.

```powershell
$openssl = 'C:\Program Files\Git\usr\bin\openssl.exe'
& $openssl version
$pki = Join-Path $env:LOCALAPPDATA ('ERPCompany\Printing-Lab-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
if (Test-Path $pki) { throw 'Pasta ja existe' }
New-Item -ItemType Directory -Path $pki -ErrorAction Stop | Out-Null
Set-Location $pki
& $openssl genpkey -algorithm RSA -aes-256-cbc -pkeyopt rsa_keygen_bits:3072 -out root-ca.key
if ($LASTEXITCODE -ne 0) { throw 'Falha na chave raiz' }
& $openssl req -new -x509 -key root-ca.key -sha256 -days 90 -out root-ca.crt -subj '/C=BR/O=ERP Company/CN=ERP Company Printing Test CA' -addext 'basicConstraints=critical,CA:TRUE,pathlen:0' -addext 'keyUsage=critical,keyCertSign,cRLSign'
if ($LASTEXITCODE -ne 0) { throw 'Falha no certificado raiz' }
& $openssl verify -check_ss_sig -CAfile root-ca.crt root-ca.crt
```

Resultado `root-ca.crt: OK`. Restrinja ACL da pasta à conta técnica e às contas necessárias; LOCALAPPDATA sozinho não substitui ACL e armazenamento seguro. Em produção a chave raiz deve ficar offline, fora da máquina de assinatura.

```powershell
& $openssl genpkey -algorithm RSA -aes-256-cbc -pkeyopt rsa_keygen_bits:2048 -out private-key.pem
if ($LASTEXITCODE -ne 0) { throw 'Falha na chave de assinatura' }
& $openssl req -new -key private-key.pem -out foodmanager.csr -subj '/C=BR/O=ERP Company/OU=FoodManager/CN=FoodManager Printing Test'
if ($LASTEXITCODE -ne 0) { throw 'Falha no CSR' }
@"
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid,issuer
"@ | Set-Content -Path signing.ext -Encoding ASCII
& $openssl x509 -req -in foodmanager.csr -CA root-ca.crt -CAkey root-ca.key -CAcreateserial -out digital-certificate.txt -days 30 -sha256 -extfile signing.ext
if ($LASTEXITCODE -ne 0) { throw 'Falha na emissao' }
& $openssl verify -trusted root-ca.crt digital-certificate.txt
& $openssl x509 -in digital-certificate.txt -noout -subject -issuer -serial -dates -fingerprint -sha256
```

Informe senhas distintas quando o OpenSSL solicitar. A cadeia deve validar e o certificado folha não deve ser CA. Registro de emissão deve conter série, fingerprint SHA-256, datas, ambiente, finalidade, responsável, estado e referência segura da chave; nunca a chave ou senha.

### Validação criptográfica

```powershell
'ERP Company - FoodManager - Teste SHA512' | Set-Content mensagem-teste.txt -Encoding ASCII
& $openssl dgst -sha512 -sign private-key.pem -out assinatura-teste.bin mensagem-teste.txt
& $openssl x509 -in digital-certificate.txt -pubkey -noout -out public-key.pem
& $openssl dgst -sha512 -verify public-key.pem -signature assinatura-teste.bin mensagem-teste.txt
'MENSAGEM ALTERADA SEM AUTORIZACAO' | Set-Content mensagem-alterada.txt -Encoding ASCII
& $openssl dgst -sha512 -verify public-key.pem -signature assinatura-teste.bin mensagem-alterada.txt
& $openssl verify -no-CAfile -no-CApath -no-CAstore digital-certificate.txt
```

Primeiro `Verified OK`; mensagem alterada deve falhar; sem raiz confiável deve falhar. Para expiração, derive um instante posterior ao vencimento da folha e anterior ao da raiz. No laboratório histórico, utilizou-se 15/01/2027:

```powershell
$timestamp = ([DateTimeOffset]::Parse('2027-01-15T12:00:00Z')).ToUnixTimeSeconds()
& $openssl verify -attime $timestamp -trusted root-ca.crt digital-certificate.txt
```

Adapte a data a uma nova emissão. Esperado `error 10` para folha expirada. Não altere o relógio do Windows.

## 4. Confiança no QZ e teste de assinatura

Siga [PRINTING_SETUP.md](PRINTING_SETUP.md) para backup e instalação exclusiva do `override.crt` no QZ Tray. Não instale a raiz experimental globalmente no Windows. O assinador `poc/FoodManager_0708_CertificadoProprio.cjs` aceita o diretório de certificados como argumento e opcionalmente o caminho da biblioteca QZ local. Execute com usuário comum, senha oculta e QZ ativo:

```powershell
node '.\FoodManager_0708_CertificadoProprio.cjs' "$pki"
```

Abra http://127.0.0.1:8765, pressione Ctrl+F5 e execute. O programa usa `qz.security.setCertificatePromise`, `setSignatureAlgorithm('SHA512')`, `setSignaturePromise`, WSS `localhost.qz.io:8181` e impressora virtual exata. A senha é solicitada localmente. Não expor portas 8765/8766 à rede. Encerrar com Ctrl+C.

O protótipo confere cadeia, validade e correspondência chave/certificado; usa token aleatório local, valida Host/Origin/Content-Type, limita corpo a 16 KiB e 20 assinaturas, encerra o servidor após 15 min. Porém **assina bytes arbitrários quando o token local válido é apresentado**. Isso não autoriza uso em produção. Origin pode ser forjado por cliente não navegador. A segurança final exige estação autenticada, tarefa e conteúdo autorizados, operação e impressora em allowlist, controle de expiração/replay, isolamento tenant, auditoria e limitação de chamadas. Não permitir assinatura de comandos arbitrários de arquivo/USB/rede/serial. Testar também certificados inválidos/expirados diretamente na versão homologada do QZ e strict mode; OpenSSL não prova comportamento do QZ.

## 5. Renovação e rotação de chaves

Renovar antes do vencimento. Na PoC foi emitida nova folha com nova chave, mantendo raiz. O certificado renovado imprimiu silenciosamente sem trocar `override.crt`. Em produção, planeje janela, responsável e rollback. Não substitua material ativo antes de validar o novo. Validade da folha nunca deve ultrapassar o período útil da raiz; as validades 30/45/90 dias são experimentais, não política definitiva.

```powershell
# Executar na pasta da PKI de laboratório, com $openssl definido
if (Test-Path renovacao) { throw 'Use um diretorio novo para preservar historico' }
New-Item -ItemType Directory renovacao -ErrorAction Stop | Out-Null
& $openssl genpkey -algorithm RSA -aes-256-cbc -pkeyopt rsa_keygen_bits:2048 -out renovacao/private-key.pem
if ($LASTEXITCODE -ne 0) { throw 'Falha na chave' }
& $openssl req -new -key renovacao/private-key.pem -out renovacao/foodmanager.csr -subj '/C=BR/O=ERP Company/OU=FoodManager/CN=FoodManager Printing Test'
if ($LASTEXITCODE -ne 0) { throw 'Falha no CSR' }
& $openssl x509 -req -in renovacao/foodmanager.csr -CA root-ca.crt -CAkey root-ca.key -CAserial root-ca.srl -out renovacao/digital-certificate.txt -days 45 -sha256 -extfile signing.ext
if ($LASTEXITCODE -ne 0) { throw 'Falha na emissao' }
& $openssl verify -trusted root-ca.crt renovacao/digital-certificate.txt
& $openssl x509 -in renovacao/digital-certificate.txt -noout -serial -dates -fingerprint -sha256
Copy-Item root-ca.crt renovacao/root-ca.crt -ErrorAction Stop
```

Execute o assinador com `$pki\renovacao` (nova senha). Registre resultados, altere a referência ativa só após aceite e preserve o histórico público. Em rotação programada, rollback ao certificado anterior só se ainda confiável e válido; nunca reativar uma chave comprometida. Renovar não revoga automaticamente a folha anterior. A raiz tem ciclo próprio; troca de raiz exige redistribuição de confiança com plano de transição. Não presumir que o QZ aceita duas raízes simultaneamente sem teste.

## 6. Bloqueio local e resposta a incidente

Na PoC, `qz-tray-console.exe --block <certificado>` não efetivou bloqueio para a folha previamente autorizada. Não considerar retorno do comando prova de revogação. A causa no código foi apenas hipótese investigada, não confirmada para o binário instalado. A alternativa validada: Advanced → Site Manager → Blocked → + → Browse; escolher somente certificado público original pelo caminho absoluto; confirmar fingerprint; remover a mesma folha de Allowed (não remover raiz nem folha renovada); reiniciar QZ. Testar folha bloqueada (Connection blocked by client, zero PRN) e folha renovada (PRN aceito). O usuário confirmou ausência de arquivo para folha bloqueada. Documentar fingerprint completo via ferramenta local e escopo da conta/estação; prefixos históricos `30815d18` e `065ecb93` são referências de UI, não SHA-256 completos.

Bloqueio local não é revogação X.509 centralizada. O procedimento de emissão experimental `openssl x509 -req` não mantém por si um banco de CA/CRL gerenciado. Para produção, definir PKI com inventário, emissão, revogação e distribuição verificável de bloqueios ou mecanismo de confiança equivalente. Avaliar comportamento offline, CRL indisponível, versão QZ, remoção de autorizações conflitantes e política de fail-closed. Não tratar CRL da QZ como revogação da CA própria.

Se houver suspeita de comprometimento: suspender imediatamente assinaturas do certificado no backend; identificar estações e pedidos em trânsito; isolar assinador/segredo; emitir nova chave/folha por autoridade intacta ou substituir a raiz se comprometida; distribuir bloqueio às estações; verificar aplicação em cada uma, testar novo certificado e reconciliar tarefas incertas antes de normalizar. Estações sem confirmação devem ficar fora do fluxo automatizado até validação. Registrar incidente e preservar logs sem segredos. Bloqueio central e revogação ainda são requisitos, não recursos implementados.

## 7. Administração e manutenção futura

Requisito confirmado pelo usuário: Administração Técnica → Certificados digitais. Mostrar metadados públicos: nome, finalidade, produto/ambiente, emissor, série, fingerprint, emissão, vencimento, dias restantes, situação, estações, última verificação e histórico. Nunca exibir chaves privadas ou senhas. Separar validade temporal, status administrativo e status de confiança/bloqueio confirmado por estação; usar desconhecido/desatualizado se não houver telemetria. Alertas de 30/15/7 dias propostos (a aprovar), com escalonamento e verificação de raiz e folhas. Rotação, revogação e geração pelo painel não estão autorizadas automaticamente; exigir MFA, permissão técnica, auditoria, confirmação e processo seguro; raiz offline. ERP Certificate Core é proposta futura. Registrar responsáveis, periodicidade, RPO/RTO, armazenamento seguro, teste de restauração e custo operacional antes da produção.

## 8. Referências técnicas

Documentação oficial consultada em 15/12/2026: [QZ Signing](https://qz.io/docs/signing), [Command Line](https://qz.io/docs/command-line), [Using QZ Tray](https://qz.io/docs/using-qz-tray). Referências complementares: [OpenSSL verify](https://docs.openssl.org/3.5/man1/openssl-verify/), [OpenSSL dgst](https://docs.openssl.org/3.5/man1/openssl-dgst/). A documentação QZ descreve compatibilidade de versões; validar na versão instalada. A política de produção depende de aprovação e homologação.
