<!-- ERP COMPANY — FOODMANAGER
@file ARCHITECTURE.md
@module Documentation
@layer Documentation
@description EN: Approved architecture and implementation boundaries / PT: Arquitetura técnica e integração futura
@author ERP Company (elaboração assistida; responsável pela aprovação: Cedeck Sylvain)
@created 2026-12-15
@lastModified 2026-12-15
@modifiedBy ERP Company (elaboração assistida)
@version 1.0.1
@status Development
@scope Documentação do produto / Product documentation
@erpCore Adaptable
@history 2026-12-15 | 1.0.1 | ERP Company | DOCS | Commit 19 status / Registro do Commit 19
@history 2026-12-15 | 1.0.0 | ERP Company | DOCS | Initial release / Primeira entrega documental
-->
# Arquitetura técnica e integração futura

**ERP Company · FoodManager | Versão documental 1.0.1 | 15/12/2026**  
**Marco:** Commit 18 aplicado por confirmação do responsável (hash e testes pós-aplicação pendentes); Commit 19 autorizado, implementação inicial entregue, instalação e validação HTTP pendentes. A versão documental não é a versão 1.0.0 do software.

## 1. Decisão de arquitetura

FoodManager é o produto operacional prioritário; não dependerá de ERP Master, identidade global, licenciamento central, monorepo ou extração de Financeiro Core. A arquitetura central v1.0 (8 capítulos, 138 decisões) rege compatibilidade futura; preservar regras específicas e dados. A decisão não autoriza migrar ou alterar DanceManager.

| Camada | Atual (verificado na cópia) | Arquitetura aprovada / planejada |
|---|---|---|
| Frontend | React 19, Chakra 3, Vite 8, Router 7, JavaScript | Features por domínio, componentes compartilháveis, carregamento sob demanda quando validado |
| Rotas | HashRouter, URLs em português | BrowserRouter, caminhos técnicos em inglês, fallback do host sem capturar API/assets |
| Backend | Fundação local entregue; Express/HTTP pendentes de instalação e validação | Node 24 LTS de referência, Express 5, JS ESM, Mongoose 9; validar versões e dependências antes de instalar |
| Persistência | Financeiro e home em memória/demo | MongoDB como referência inicial; validar plano/replica set/isolamento |
| Segurança | Não comprovada | Sessões e autorização no servidor, auditoria, MFA técnico, dispositivos, testes de isolamento |
| Impressão | PoC local QZ Tray | Estação centralizada, fila MongoDB persistente e assinatura autorizada no backend |

## 2. Topologia operacional de referência

```text
PC recepção / tablet (HTTPS, mesma origem)
                |
       FoodManager frontend
                |
       API /api/v1 (backend modular)
       |                |               |
    Segurança        Domínios       Integração impressão
       |                |               |
 foodmanager_core  Gerenciador DB     Fila por empresa
 (registro/ident.)      |               |
      Cluster operacional compartilhado inicialmente
       |                                |
 banco empresa A + credencial A    banco B + credencial B
 (unidades A1/A2 no mesmo banco)    (empresa futura)
```

Diagrama lógico, não infraestrutura implantada. A estação autorizada da recepção consome tarefas de impressão e comunica com QZ local por WSS. Tablet só envia ao backend; não precisa instalar QZ. O ERP Master futuro pode administrar cadastros e catálogos por contratos compatíveis, não por acesso direto aos bancos operacionais. Não presumir `foodmanager_core` existente.

## 3. Isolamento, dados e infraestrutura

- Empresa é a unidade central. ID imutável, escopo de estabelecimento/unidade e credenciais de menor privilégio. Banco individual por empresa no cluster inicialmente compartilhado; matriz e filiais no mesmo banco empresarial por padrão. Não implementar gestão completa de filiais no MVP.
- Backend resolve contexto autorizado (vínculo, empresa, unidade, perfil, ação); subdomínio/host apenas ajuda a identificar a empresa, nunca concede permissão. Não aceitar `companyId` do cliente como autoridade. Registrar referências de infraestrutura/segredos protegidas; nunca enviar credenciais ao frontend.
- Mongoose com conexões explícitas por empresa (`createConnection` como referência), cache/pools limitados, descarte seguro, sem modelo/default connection como fallback de tenant. Validar índices, versionamento de schema, provisionamento, limites de capacidade e restauração individual.
- Instantes em UTC; data operacional e data de vencimento/calendário em America/Sao_Paulo conforme domínio, competência YYYY-MM. Dinheiro em centavos inteiros, limites e validação no servidor. Transações para operações críticas em topologia Mongo compatível; idempotência e reconciliação.
- DEV/STG/PROD separados. Provedor, plano, custo, capacidade e valores numéricos RPO/RTO/retenção pendentes de validação; 06.11.1 e 06.11.4 permanecem adiados. Não contratar ou publicar sem autorização. Backups restauráveis, recuperação individual, HTTPS, monitoramento e rollback são gates de produção.

## 4. Fronteiras dos módulos

| Módulo / domínio | Dono de quê | Efeito / interface |
|---|---|---|
| Pessoas e identidade | Cadastro operacional separado de usuário/vínculo | Autorizações e referências de colaborador |
| Produtos | Preço, adicionais, disponibilidade, histórico | PDV usa snapshot validado no backend |
| PDV / Pedidos | Itens, numeração, pagamento e estado operacional | Comanda, delivery e caixa consultam a mesma origem |
| Caixa | Sessão, conferência, aprovação e divergências | Fechamento aprovado gera efeitos financeiros uma vez |
| Delivery | Região, taxa, atribuição, custódia, remuneração | Custódia não é receita nem despesa; remuneração e pagamento são obrigações distintas |
| Compras | Aquisição, categorias, vínculo com pagamento | Financeiro registra obrigação/liquidação sem dupla despesa |
| Financeiro | Obrigações, liquidações, receitas, despesas, estornos | Referência à origem, separação bruto/realizado/previsto |
| Impressão | Intenção, tarefa por via, tentativas, evidência e estado incerto | Nunca cria venda ou pagamento; retry seguro |
| Relatórios / dashboard | Consultas e projeções derivadas | Não duplicar registros de origem |

A estrutura pretendida é monólito modular: `backend/src/config`, `core`, `database`, `modules`, `integrations`, `shared`, `app`, entrada do servidor; árvore candidata, não diretórios já criados. Cada módulo mantém controller fino, serviço de aplicação, regras/validação, modelos/data access e interfaces públicas. Não gravar modelos de outro domínio diretamente. Usar `sourceType`, `sourceId`, `sourceKey` (nomes a confirmar no contrato) e chaves de idempotência para ligar efeitos. Definir interfaces no início do backend. A persistência mínima que os fluxos dependentes exigem precisa existir antes de liberar integração; proposta de ajuste de ordem ainda sujeita a aprovação, sem renumerar commits automaticamente.

## 5. API e segurança

REST/JSON HTTPS sob `/api/v1`, mesma origem quando possível, erros estruturados Problem Details, revisão otimista, paginação padrão 20 (10/20/50/100, máx. 100), validação de payload, limites, retry idempotente e confirmação em caso de resposta incerta. OpenAPI protegido quando implementado. Polling inicial pedidos/delivery 5 s, caixa 10 s, produtos 15 s (ajustar/pausar e medir); não estender sessão por polling. Contingência em papel, sem prometer offline automático.

Autenticação local aprovada: identificador `nome.sobrenome` normalizado por empresa; sessão opaca no servidor, cookie HttpOnly/Secure/SameSite, CSRF, rotação e revogação. Senha: Argon2id, mínimo 8 com número e caractere especial, máximo 128, bloquear comuns/comprometidas; sem troca periódica automática. Provisória individual de uso único (24 h), troca obrigatória; redefinição pelo técnico e revogação. Inatividade 60 min, aviso 5 min, máximo 12 h; expiração não fecha caixa. RBAC com múltiplos perfis, negar por padrão, autoridade no backend e MFA técnico. OIDC/passkeys futuros.

Dispositivos: identificar/monitorar todos; autorização prévia dos operacionais conforme política aprovada (gerente/recepção/atendimento); acesso remoto de proprietários com restrições sensíveis; técnico com dispositivo autorizado e MFA. Motoboy futuro consulta própria, monitorado, sem impor autorização prévia inicial. Revogar dispositivo e sessões, registrar eventos e permitir autorização por responsável. Estação de impressão com identidade independente. Não usar identificação de navegador como única prova criptográfica.

## 6. Financeiro, módulos opcionais e dashboards

A base financeira existe no frontend, com dados fictícios. O financeiro inicial da pastelaria é simplificado; manter código de contas/transferências, mas desabilitar funcionalidade por empresa no MVP conforme decisão 06.12.21; backend também deve negar acesso. Não remover históricos. Núcleo financeiro reutilizável no futuro; caixa aprovado, vendas/recebimentos/taxas, recorrências e estornos têm responsabilidades separadas. Cadastro de módulos e menus com IDs estáveis, funcionalidades por empresa, permissões e registro de widgets; personalização avançada/White Label global não é dependência do MVP. Open Finance futuro opcional via parceiro adequado, consentimento e conciliação; não integrar banco agora.

## 7. Impressão e certificação

Escolha QZ Tray condicionada à homologação; Elgin i9 Full 2 SKU 2020. Duas vias automáticas por modalidade, fila persistente por via e outbox/intenção consistente com pedido. Assinatura no backend, validação de estação/empresa/tarefa/payload/replay, chave privada protegida e CA raiz fora das estações operacionais (apenas certificado público da CA distribuído). Não usar a PoC como serviço de produção. Bloqueio local manual e renovação sob mesma raiz demonstrados; revogação central, bloqueio via terminal e modo estrito pendentes. Estado incerto após falha exige verificação, sem reenviar às cegas. Aprovado requisito Administração Técnica → Certificados digitais. Alertas 30/15/7 dias são proposta de política, não automação instalada.

## 8. Compatibilidade com a ERP Company

| Aplicar agora | Preparar / deixar para depois |
|---|---|
| Banco e credencial por empresa, escopo por unidade | ERP Master global e provisionamento central |
| Contratos de domínio e interfaces locais | Extração de bibliotecas, monorepo e catálogo global |
| Autenticação e administração locais | Identidade global, licenças e portal comercial |
| Marca FoodManager, menus coerentes e flags | White Label/editor completo e modelos multissetoriais |
| Segurança, backups, observabilidade | Integração/migração DanceManager autorizada separadamente |

## 9. Divergências e decisões que não podem ser inventadas

O documento de 10/12 é histórico: saldo inicial/reforços de caixa, quantidade de vias e nomes de abas possuem revisões posteriores. Ver `docs/requirements/REQUIREMENTS.md` e preservar o original. Provedor/plano, preços do cardápio, remuneração de entregadores, matriz de permissões completa e detalhes fiscais permanecem pendentes. A decisão de MongoDB central é referência sujeita a prova de conceito, não promessa de capacidade de um plano. Commit 19: fundação local com Express 5.3.0 declarado, JS ESM, configuração validada, /api/v1/health, Problem Details e entrada HTTP. Restrição temporária a 127.0.0.1 e development/test; não expor em rede. Banco, autenticação e integração não implementados. Node 24 LTS referência; série 26 admitida para verificação local. Lockfile e integração HTTP pendentes por EAI_AGAIN no npm. Ver backend/README.md e docs/validation/COMMIT19.md.
