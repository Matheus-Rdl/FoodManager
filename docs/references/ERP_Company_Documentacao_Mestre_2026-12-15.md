# ERP Company — Documentação mestre de arquitetura

**Versão:** 1.0 — alinhamento conceitual aprovado em 15/12/2026  
**Escopo:** ERP Company, FoodManager e DanceManager  
**Estado:** 8/8 capítulos aprovados; 138 itens nas listas de aprovação.  
**Prioridade vigente:** entregar o FoodManager primeiro, pensando na compatibilidade futura com a ERP Company.

> Aprovação arquitetural não é autorização de implementação, migração, contratação de infraestrutura ou alteração de produção. Os repositórios, builds, testes e bancos reais não foram auditados nesta etapa. As listas abaixo consolidam as decisões aprovadas; exemplos, nomes técnicos, modelos físicos, preços e prioridades de implementação continuam sujeitos à validação indicada. A redação dos itens do capítulo 01 é consolidada, não uma transcrição literal integral.

## 0. Diretriz executiva e precedência

- FoodManager: prioridade de entrega. Preservar o trabalho até a referência do Commit 17, verificar o estado real e retomar seu roadmap específico. Não esperar a construção do ERP central para entregar o sistema.
- DanceManager: manter produção, dados, estabilidade e correções necessárias; não migrar automaticamente.
- ERP Company: arquitetura central aprovada, implementação futura. Aplicar princípios compatíveis às entregas especializadas sem antecipar complexidade desnecessária.
- O capítulo 06 revisado (v0.2) substitui as propostas de banco operacional único e preferência inicial por PostgreSQL da versão anterior. Modelo D: banco e credencial por empresa, cluster operacional compartilhado inicialmente; expansão por clusters/projetos conforme demanda. Localização física do ERP Master, tecnologia final e provedor ainda pendentes.
- Monorepo modular: proposta futura, não requisito para entregar FoodManager. Monorepo organiza código; monólito modular organiza aplicação; cluster é infraestrutura; banco individual isola dados empresariais.

## 1. Cadastro central de empresas

A unidade central é a empresa (tenant), não o produto comercial. Uma empresa pode ter vários segmentos, módulos, unidades e usuários. Marcas como FoodManager e DanceManager são opcionais e não condicionam a capacidade técnica. Identificadores empresariais são imutáveis; ativação depende de validações mínimas; inativação não exclui automaticamente o histórico.

### Decisões aprovadas (20)
1. Empresa como unidade central da plataforma.
2. Produtos comerciais opcionais na estrutura empresarial.
3. Módulos configuráveis individualmente.
4. Possibilidade de múltiplos segmentos.
5. Previsão de matrizes e filiais.
6. Identidade visual independente dos módulos.
7. Controle de situação operacional.
8. Vínculos de usuários com múltiplas empresas.
9. Preservação de histórico e auditoria.
10. Isolamento das configurações empresariais.
11. Conta única para acessar múltiplas empresas.
12. Seleção e troca de ambiente empresarial.
13. Vínculos mediante convite e aceitação.
14. Funções e permissões independentes por empresa.
15. Possibilidade de acumular funções.
16. Restrições de acesso por unidade ou filial.
17. Desligamento independente e preservação de histórico.
18. Privacidade dos demais vínculos empresariais.
19. Previsão futura de dashboard consolidado.
20. Separação entre administração global e empresarial.

**Modelo lógico:** Users, Companies, CompanyMemberships, Roles, Permissions, CompanyUnits. Uma identidade global pode possuir vários vínculos, cada um com papéis, status e unidades autorizadas. O backend valida cada operação; desligar um vínculo revoga o acesso correspondente, sem excluir a identidade global. O cadastro operacional de pessoas é separado do usuário autenticado. A implantação deve reconciliar as regras legadas de login e recuperação de senha; não há alteração automática nos sistemas existentes.

## 2. Categorias e segmentos

Categoria classifica uma área ampla; segmento identifica a atividade; modelo de implantação sugere uma configuração inicial; módulo fornece uma capacidade; marca identifica comercialmente a solução. Segmento não é autorização de acesso.

### Decisões aprovadas (12)
1. Cadastro dinâmico de categorias e segmentos pela central ERP.
2. Separação entre categorias, segmentos, modelos, módulos e marcas.
3. Um segmento principal por empresa ativa.
4. Possibilidade de segmentos secundários de diferentes categorias.
5. Modelos de implantação opcionais e reutilizáveis.
6. Múltiplos modelos para um mesmo segmento.
7. Configuração individual independente dos modelos.
8. Versionamento e histórico dos modelos.
9. Alterações sem propagação automática para empresas existentes.
10. Inativação de classificações com preservação do histórico.
11. Separação entre classificação, licenciamento e permissões.
12. Auditoria e controle administrativo das classificações.

**Exemplo:** escola de dança com cafeteria pode combinar mensalidades, PDV e financeiro no mesmo ambiente empresarial. Alterar segmento não remove módulos automaticamente. Aplicar um modelo exige validação e confirmação; alterar a versão do modelo não altera empresas já configuradas. Entidades conceituais: Categories, Segments, CompanySegments, DeploymentTemplates, CompanyModules.

## 3. Catálogo de módulos e dependências

O catálogo central controla módulos existentes, versões, recursos, dependências e disponibilidade. Cadastrar um módulo não cria código funcional. Distinguir núcleo técnico obrigatório, módulos de negócio compartilhados, especializados e integrações.

### Decisões aprovadas (16)
1. Catálogo central de módulos reutilizáveis.
2. Separação entre núcleo obrigatório, módulos compartilhados, especializados e integrações.
3. Independência entre módulos, segmentos e marcas comerciais.
4. Hierarquia de módulos, funcionalidades, ações, permissões e parâmetros.
5. Configuração individual de módulos por empresa.
6. Dependências obrigatórias, opcionais, condicionais e de versão.
7. Validação de incompatibilidades e prevenção de dependências circulares.
8. Confirmação antes de habilitar dependências adicionais.
9. Bloqueio de desativação quando existirem módulos dependentes.
10. Preservação de dados e tratamento de obrigações pendentes.
11. Separação entre disponibilidade, licenciamento, ativação e permissão.
12. Ciclo de desenvolvimento, testes, homologação e publicação.
13. Versionamento e liberação gradual de funcionalidades.
14. Preferência por base de código compartilhada, sem duplicação por cliente.
15. Comunicação entre módulos sem duplicidade financeira.
16. Auditoria das alterações e descontinuação controlada.

**Catálogo candidato (não inventário de código pronto):** CORE-AUTH, CORE-TENANT, CORE-IAM, CORE-AUDIT; MOD-FIN, MOD-PEOPLE, MOD-CONTRACT, MOD-SUB, MOD-PRODUCT, MOD-STOCK, MOD-SALES, MOD-POS, MOD-CASH, MOD-SCHEDULE, MOD-EVENT, MOD-CLASS, MOD-ATTEND, MOD-PRIVATE, MOD-MENU, MOD-KITCHEN, MOD-DELIVERY; INT-PRINT, INT-PAY, INT-BANK, INT-MSG, INT-TAX.

**Dependências ilustrativas a validar:** Mensalidades → Contratos + Financeiro; Contratos → Pessoas; PDV → Produtos + Financeiro + Caixa; Cozinha → PDV + Cardápio; Delivery → PDV. Módulo em encerramento permite resolver obrigações pendentes; inativo não significa exclusão de dados. Entidades: ModuleCatalog, ModuleVersions, ModuleDependencies, ModuleFeatures, CompanyModules.

## 4. Personalização de menus, dashboards e funcionalidades

A interface compartilhada será composta a partir dos módulos, licenças, configurações e permissões. Personalização visual não modifica identificadores técnicos nem substitui segurança no backend.

### Decisões aprovadas (16)
1. Estrutura visual compartilhada entre os sistemas.
2. Identidade visual individual e possibilidade de White Label.
3. Menus e submenus construídos dinamicamente.
4. Personalização de nomes, ícones, grupos e ordem dos menus.
5. Independência entre organização visual e arquitetura dos módulos.
6. Dashboards personalizados por empresa e perfil.
7. Biblioteca central de componentes e indicadores.
8. Permissões aplicadas tanto à interface quanto aos serviços de dados.
9. Separação entre funcionalidades, parâmetros e preferências pessoais.
10. Configurações por empresa, unidade e usuário com herança controlada.
11. Proteção de regras estruturais e parâmetros obrigatórios.
12. Pré-visualização das configurações por perfil.
13. Rascunhos, validação e publicação controlada.
14. Versionamento, auditoria e restauração de configurações compatíveis.
15. Preservação do histórico sem alterações retroativas automáticas.
16. Interface responsiva, acessível e evolução progressiva da personalização.

**Diretrizes:** distinguir regras estruturais, políticas protegidas, funcionalidades opcionais, parâmetros empresariais/locais e preferências pessoais. Mudanças operacionais devem ter vigência; revogação de acesso não aguarda publicação visual. Componentes, filtros, formulários e gráficos reutilizáveis. Editor visual avançado, White Label completo e dashboards configuráveis não são dependências da primeira entrega FoodManager. Entidades candidatas: MenuDefinitions, CompanyMenus, WidgetCatalog, DashboardLayouts, FeatureDefinitions, SettingDefinitions, CompanySettings, UnitSettings, UserPreferences, BrandingSettings, ConfigurationVersions.

## 5. Núcleos compartilhados e extensões específicas

ERP Core é a infraestrutura obrigatória; Financeiro Core é um módulo de negócio reutilizável, não requisito universal de toda empresa. Cada domínio é dono de seus dados e regras. O módulo de origem calcula e acompanha a operação comercial; o financeiro registra seus efeitos monetários e referências.

### Decisões aprovadas (18)
1. Separação entre ERP Core e núcleos de negócio compartilhados.
2. Financeiro Core reutilizável entre diferentes segmentos.
3. Responsabilidades e propriedade dos dados claramente delimitadas por módulo.
4. Separação entre cobranças, recebimentos e movimentações financeiras.
5. Comunicação financeira rastreável e sem duplicidade.
6. Pagamentos parciais, divididos e estornos integrados às operações de origem.
7. Reutilização de cadastros e regras comuns sem compartilhamento indevido de dados empresariais.
8. Extensões específicas sem duplicação integral dos módulos.
9. Classificação de solicitações em configuração, funcionalidade, extensão, módulo ou integração.
10. Comunicação por interfaces e contratos definidos.
11. Mecanismos de consistência, recuperação de falhas e conciliação.
12. Preferência inicial por arquitetura de monólito modular, sujeita à auditoria técnica.
13. Separação lógica do código por responsabilidades.
14. Integrações externas encapsuladas em componentes próprios.
15. Análise de impacto antes de alterações compartilhadas.
16. Testes automatizados e regressão entre módulos.
17. Evolução gradual da infraestrutura e das ferramentas de desenvolvimento.
18. Preservação dos sistemas existentes durante o planejamento e a integração.

**Financeiro:** receitas, despesas, contas, títulos a pagar/receber, recebimentos, pagamentos, transferências, estornos, conciliação e extrato. Cobrança gerada não equivale a dinheiro recebido. Preservar origem, identificador de operação e precisão monetária (centavos ou decimal exato). Idempotência, confirmação real, transações quando aplicáveis, recuperação e conciliação. Estorno preserva lançamento original; não implica automaticamente cancelamento da cobrança. PDV calcula pedido, Delivery calcula taxa, Caixa controla sessões/gaveta, Mensalidades controla recorrência, Particulares controla aulas/pacotes. Integrações externas e eventos usam interfaces definidas, sem gravações cruzadas livres.

**Estrutura candidata:** módulos com domínio, aplicação, infraestrutura, interfaces, configurações, permissões e testes. Monólito modular inicial é preferência; microsserviços apenas quando necessidades mensuradas justificarem. Não extrair módulos antes de verificar código real.

## 6. Bancos de dados, segurança e isolamento — versão revisada

Esta seção substitui a proposta inicial de banco compartilhado por registros. Mantém a decisão do FoodManager de bancos operacionais individuais e credenciais restritas, com cluster inicialmente compartilhado. MongoDB é referência inicial para prova de conceito, não escolha tecnológica definitiva.

### Decisões aprovadas (12)
1. Estender à ERP Company a arquitetura de bancos individuais por empresa já aprovada no FoodManager.
2. Criar o ERP Master como banco administrativo central independente.
3. Manter MongoDB como referência inicial, sujeito à prova de conceito e auditoria técnica.
4. Separar credenciais empresariais e armazenar segredos de maneira protegida.
5. Centralizar o registro de bancos, conexões e localização da infraestrutura.
6. Automatizar o provisionamento e a inicialização dos módulos.
7. Manter matrizes e filiais no banco da respectiva empresa, por padrão.
8. Preparar evolução para múltiplos clusters e projetos de infraestrutura.
9. Adotar backups do ERP Master e dos bancos individuais, com recuperação testada.
10. Definir posteriormente provedor, plano, retenção, RPO e RTO conforme custos e testes.
11. Adotar as políticas complementares de segurança, suporte temporário, auditoria, arquivos privados e LGPD.
12. Preservar bancos e código existentes até a integração autorizada.

**Topologia de referência:** frontend/backend compartilhados → autenticação e autorização → ERP Master e gerenciador de conexões → banco operacional da empresa autorizada. ERP Master contém empresas, identidades, vínculos, catálogos, licenças, configurações globais e referências de infraestrutura. Segredos em gerenciador protegido. Bancos operacionais contêm dados de negócio; unidades são identificadas dentro do banco. Um cluster operacional pode servir múltiplos bancos; cluster dedicado é possibilidade futura, não padrão inicial. Localização física do Master ainda aberta.

**Segurança:** menor privilégio, MFA para acessos privilegiados, revogação de sessões, escopo por empresa/unidade/módulo/ação, autorização no servidor; credenciais empresariais separadas; suporte autorizado, temporário, restrito e auditável; logs protegidos sem senhas/tokens; segregação de arquivos, caches, filas e exportações; ambientes DEV/STG/PROD separados. A separação por banco não substitui controles da aplicação. Privacidade, retenção e resposta a incidentes devem ser definidas e verificadas conforme a LGPD e normas aplicáveis. Backups restauráveis, recuperação individual sem afetar demais clientes; testes de restauração e de isolamento obrigatórios. RPO/RTO e retenção numérica ainda não aprovados.

## 7. Administração, licenciamento e manutenção

Central global administra o ciclo de vida do cliente, sem acesso operacional automático aos dados privados. Estado comercial, operacional, financeiro, licenciamento e infraestrutura são distintos. A ERP Company poderá usar seu próprio banco operacional e Financeiro Core para gerir sua operação.

### Decisões aprovadas (22)
1. Central administrativa integrada para gestão da ERP Company.
2. Ciclo de vida completo dos clientes, da prospecção ao encerramento.
3. Separação entre situações comerciais, operacionais, financeiras e técnicas.
4. Modelo comercial combinado de planos e módulos individuais.
5. Independência entre modelos de implantação, planos, contratos e licenças.
6. Planos comerciais versionados e condições contratuais personalizadas.
7. Licenciamento centralizado por empresa, módulo, recurso e limite.
8. Períodos de teste e demonstração configuráveis.
9. Ampliação e redução de contratação com validação das dependências.
10. Política gradual de inadimplência, suspensão e reativação.
11. Preservação de dados e tratamento seguro de operações pendentes.
12. Contingência de licenciamento limitada e sujeita a controles de segurança.
13. Separação entre faturamento da plataforma e financeiro operacional dos clientes.
14. Possibilidade de a ERP Company utilizar seu próprio ERP para gestão interna.
15. Controle de cobranças, pagamentos, estornos e conciliação sem duplicidades.
16. Portal comercial do cliente com permissões específicas.
17. Central de suporte, chamados e classificação de prioridades.
18. Publicações controladas, versionamento e recuperação de atualizações.
19. Monitoramento de infraestrutura e migrações por empresa.
20. Perfis administrativos independentes e auditoria das operações.
21. Evolução progressiva da central e integração com os roadmaps especializados.
22. Definição posterior dos preços, SLAs, prazos comerciais e fornecedores.

**Fluxo comercial:** prospecção → proposta → contrato → cadastro → implantação → homologação → ativação → acompanhamento → renovação/encerramento. Plano comercial define pacote; assinatura define vigência/ciclo; licença define direitos; ativação e permissões são verificadas separadamente. Revisões de planos não alteram contratos retroativamente. Suspensão comercial gradual, sem interromper indevidamente operações em andamento; incidentes de segurança podem exigir bloqueio imediato. Faturamento da plataforma e finanças do cliente não se misturam. Suporte com chamados, prioridades P0–P3, escopo e histórico; SLA futuro. Publicação com análise de impacto, testes, homologação, monitoramento e recuperação.

## 8. Integração e evolução do FoodManager e DanceManager

Fundação central independente, incorporação progressiva após auditoria. Não criar ERP completo antes de entregar o FoodManager. Manter produção DanceManager e seus próprios requisitos e roadmap. A aprovação não autoriza reorganizar, migrar ou alterar repositórios.

### Decisões aprovadas (22)
1. Construção da fundação central da ERP Company de maneira independente.
2. Preservação do FoodManager até a referência do Commit 17.
3. Preservação do DanceManager em produção.
4. Auditoria dos componentes existentes antes do reaproveitamento.
5. Reutilização progressiva de código e regras de negócio compatíveis.
6. Manutenção das identidades comerciais FoodManager e DanceManager.
7. Integração modular sem duplicação desnecessária de sistemas.
8. Monorepo modular como proposta sujeita à avaliação técnica.
9. Preservação dos repositórios existentes durante a transição.
10. Definição de um responsável pela gravação de cada dado operacional.
11. Migrações progressivas com rastreabilidade e backups.
12. Conciliação financeira e validação detalhada dos dados migrados.
13. Associação segura das identidades e usuários existentes.
14. Homologação, testes de segurança e autorização antes das transições.
15. Plano de recuperação que preserve operações posteriores à migração.
16. Continuidade independente do desenvolvimento do FoodManager.
17. Continuidade da manutenção do DanceManager em produção.
18. Roadmap macro da ERP Company com evolução gradual.
19. Manutenção de roadmaps específicos por projeto.
20. Padrões de commits incrementais, testes reais e documentação.
21. Separação dos três chats e comunicação das decisões compartilhadas.
22. Consolidação da documentação mestre antes da implementação da plataforma central.

**Reaproveitamento candidato:** DanceManager — UI, pessoas, contratos, mensalidades, turmas, particulares e financeiro. FoodManager — arquitetura multiempresa, produtos/cardápio, PDV, caixa, cozinha, delivery e impressão, além de componentes financeiros. Auditoria determina o que reutilizar, adaptar, reconstruir ou manter independente. Não confundir requisitos com código pronto.

**Migração:** inventário → mapeamento → backup restaurável → prova de conceito → importação experimental isolada → conciliação por registros e saldos → testes de segurança e fluxos → homologação → autorização → transição e monitoramento. Capturar/reconciliar operações posteriores à cópia inicial. Definir fonte de escrita por operação. Plano de retorno deve preservar transações do novo ambiente. Não vincular contas por semelhança de nome; validar identidades.

## 9. Visão consolidada da arquitetura-alvo

```text
ERP Company — central administrativa
  ERP Master (empresas, identidades, vínculos, catálogo, licenças)
  Frontend compartilhado / navegação e identidade configuráveis
  Backend modular / ERP Core (segurança, autorização, auditoria)
      Módulos de negócio: Financeiro, Pessoas, Contratos, Produtos...
      Extensões: Mensalidades, Turmas, Particulares, Cozinha, Delivery...
      Integrações: pagamentos, bancos, impressão, comunicação...
  Gerenciador de conexões e segredos
      Cluster operacional inicial (compartilhado)
          Banco A + credencial A — escola de dança
          Banco B + credencial B — pastelaria
          Banco C + credencial C — outro cliente
      Clusters/projetos adicionais conforme capacidade e demanda
```

Diagrama lógico futuro, não infraestrutura atualmente implantada. A identidade comercial pode continuar independente da combinação de módulos. Cada banco empresarial tem seus próprios dados; ERP Master não concentra as operações privadas. Financeiro interno da ERP Company pode ter banco operacional próprio.

## 10. Roadmap macro central (futuro, sem datas ou autorização automática)

| Fase | Escopo | Estado |
|---|---|---|
| 00 | Alinhamento e documentação mestre | Alinhamento aprovado; documentação v1.0 consolidada |
| 01 | Auditoria dos projetos existentes e inventário técnico | Pendente |
| 02 | Fundação tecnológica, prova de conceito, ambientes e padrões | Pendente |
| 03 | ERP Core/Master, empresas, identidade, permissões, bancos | Pendente |
| 04 | Catálogos, dependências, modelos e licenciamento básico | Pendente |
| 05 | Interface compartilhada e configurações | Pendente |
| 06 | Módulos de negócio compartilhados | Pendente |
| 07 | Extensões e integração especializada | Pendente |
| 08 | Homologação, conciliação e transições autorizadas | Pendente |
| 09 | Expansão comercial e automações | Pendente |

**Precedência:** o roadmap central não é pré-requisito de entrega do FoodManager. As etapas indispensáveis de segurança, backups, testes e recuperação para sua própria produção devem existir antes da implantação, mesmo sem ERP Master completo. A manutenção necessária do DanceManager permanece contínua.

## 11. Padrões de trabalho

- Verificar branch, último commit, alterações locais, versões e dependências antes de planejar mudanças.
- Alterações incrementais autorizadas; preservar dados e contratos funcionais; Conventional Commits em português.
- Quando a entrega utilizar ZIP, incluir somente arquivos novos/alterados; não substituir repositórios completos sem autorização.
- Executar builds e testes reais; registrar comandos, resultados e pendências, sem declarar validação fictícia.
- Atualizar roadmap, decisão, impacto e próximo passo; separar proposta, aprovação, implementação, publicação e validação.
- Não migrar bancos, contratar serviços ou publicar em produção sem plano e autorização específicos.

## 12. Pendências técnicas e comerciais

| Pendência | Resolução |
|---|---|
| Estado real dos repositórios e commits | Auditoria local por projeto |
| Código reaproveitável e fronteiras reais | Inventário e testes |
| MongoDB definitivo, organização monorepo, tecnologias | Auditoria e prova de conceito |
| Provedor, plano, localização física do ERP Master e clusters | Estudo técnico e financeiro |
| Capacidade, conexões, credenciais, expansão | Testes e dimensionamento |
| Backups, retenção, RPO/RTO e restauração individual | Validação de infraestrutura |
| Regras legadas de autenticação, endereçamento e senha | Revisão dos requisitos aplicáveis |
| Preços, planos, reajustes, tolerância, SLAs, cobrança e emissão fiscal | Planejamento comercial/operacional |
| Sequência e cronograma de integração | Análise de risco e autorização |

## 13. Handoff imediato — FoodManager

Retomar o chat FoodManager antes de iniciar a implementação central. Referência: Commit 17, a verificar (não reverter automaticamente commits posteriores se existirem). Conferir roadmap próprio, requisitos aprovados e pendências; verificar frontend/backend, último commit, build/testes, segurança, estado do banco e alterações locais. Avaliar respostas dos proprietários, cardápio, taxas de delivery e remuneração dos entregadores. Não repetir decisões já aprovadas; divergências relevantes devem ser trazidas ao chat ERP Company. Propor a próxima entrega incremental somente após identificar o estado real, com foco no funcionamento e na entrega ao cliente. Preservar requisitos específicos de caixa, pedidos, pagamentos, produção e delivery, sem importar regras de outros segmentos automaticamente.

**Princípio final:** entregar FoodManager primeiro; desenvolver com fronteiras reutilizáveis quando fizer sentido; ERP Company futuramente; DanceManager estável durante todo o processo.

## Registro de aprovação

| Capítulo | Itens aprovados |
|---|---:|
| 01 | 20 |
| 02 | 12 |
| 03 | 16 |
| 04 | 16 |
| 05 | 18 |
| 06 revisado | 12 |
| 07 | 22 |
| 08 | 22 |
| **Total** | **138** |

Este documento consolida o alinhamento aprovado; não substitui a especificação detalhada de cada projeto, as regras numeradas de cada capítulo no histórico, nem as auditorias de implementação. Os wireframes interativos anteriores são demonstrações, não software instalado.
