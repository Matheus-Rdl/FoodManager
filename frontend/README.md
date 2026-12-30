<!-- ERP COMPANY — FOODMANAGER
@file frontend/README.md
@module Documentation
@layer Documentation
@description EN: Local web client and integrated testing / PT: Interface local e testes integrados
@author ERP Company (elaboração assistida)
@created 2026-12-18
@lastModified 2026-12-29
@modifiedBy Matheus Rodrigues
@version 1.9.5
@status Development
@scope MVP
@erpCore Adaptable
@history 2026-12-29 | 1.9.5 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
@history 2026-12-29 | 1.9.4 | Matheus Rodrigues | FEAT | Administrative delivery frontend QA / Frontend administrativo Delivery QA
@history 2026-12-23 | 1.9.3 | Matheus Rodrigues | DOCS | Release 0.21.0 candidate and cash QA records / Candidata 0.21.0 e registros de QA do Caixa
@history 2026-12-22 | 1.9.2 | Matheus Rodrigues | DOCS | Release candidate and confirmed module acceptance / Candidata de versão e aceite confirmado do módulo
@history 2026-12-22 | 1.9.1 | Matheus Rodrigues | DOCS | Header history reconciliation / Conciliação do histórico do cabeçalho
@history 2026-12-21 | 1.9.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
@history 2026-12-19 | 1.8.0 | ERP Company | DOCS | Sticky profile / Navegação fixa do perfil
-->

## 43.3 — Administração persistente do Delivery (29/12/2026)

Base confirmada localmente: `07fc0f263e7d07a7414e152a8c7c15071316e177` (main, limpa). 43.2 encerrada: 16 arquivos, 467/467 hashes após aplicação, QA local frontend 32/32, navegador 1/1, manual 10/10 e build 5,04 s. Autorização explícita da 43.3 sem produção. Candidata 43.3 não aplicada localmente nem commitada. FoodManager 0.21.0; 0.22.0 planejada, Print Agent 0.3.0 preservado. 42/71 etapas encerradas (59,2% nominal, não prontidão).

- API autenticada GET/POST `/api/v1/delivery/regions` e POST `/api/v1/delivery/regions/minimum`; rota `/delivery` real protegida. `/minhas-entregas` preservada; laboratório 43.2 isolado permanece disponível. Nenhuma mudança no PDV, pedidos, pagamentos ou impressão.
- `delivery_regions_v1`: sequência imutável por empresa/unidade/escopo QA. `delivery_settings_v1`: sequência de valor mínimo por empresa/escopo QA, unidade originadora auditada. Valores em centavos, revisão otimista por sequência com `_id_` único e escrita majority+j. Eventos `from/to` preservam cadastro, taxas e status. Sem exclusão, migração ou importação comercial. Auditoria reutiliza `security_audit_v1` e `security_pending_v1`; recuperação de auditoria pendente. API exibe até 100 eventos ao administrador, armazena todos. Reconstrução lê eventos da sequência, monitorar crescimento antes da escala; sem índice adicional nesta candidata.
- Direitos 196–201 e 207: proprietário/gestor administram, gerente/recepção consultam conforme acesso efetivo. Consulta 201 pode ser atribuída apenas por função pelo mecanismo existente (`jobOnly`), sem concessão individual ou automática a novas funções; ações administrativas não delegáveis. Escopo resolvido pelo servidor, revisão/autorizações revalidadas antes da gravação, conflito 409, resultado incerto exige nova consulta. Sem transação distribuída com mudanças de autorização; manter verificações existentes.
- Valor mínimo inicialmente desligado, zero; ao desligar preserva o último valor configurado. Critério de cálculo no pedido será validado na 43.4. Dados MAT-02 separados para conferência, não semeados. Duplicidade exige confirmação, não elimina registros. Usuário somente consulta não recebe histórico administrativo.
- Engenharia: Node 22.16.0, 92/92 execuções focadas aprovadas, incluindo 15 novos testes backend e 4 novos API frontend. MongoDB/Playwright/React/Vite ausentes no ambiente: integrações reais, navegador, navegação completa e build/lint local pendentes. Teste HTTP com dublê corrigido; expectativa antiga da lista delegável em teste de catálogo alinhada à lista existente, sem remover direitos. Nenhuma dependência adicionada. Não contar execuções sobrepostas como casos únicos.
- Próximo: aplicar com preflight, rodar QA MongoDB e navegador em laboratório sintético, homologar e confirmar commit. 43.4: endereço/taxa snapshot no pedido, regras de pendência e recebimento antecipado, opção A de bloqueio das duas vias até endereço completo e confirmação; não implementado na 43.3. 43.5: QA integrado e fechamento. Lint global, chunk Vite e fiscal permanecem pendentes; demonstração 04/01/2027 com risco alto, sem produção.

## 43.2 — Frontend administrativo de regiões e taxas (29/12/2026)

Base local confirmada pelo responsável: `0aa2755282040520a83359bf5733b731d8cd1f01` (main, árvore limpa; 42.5 commitada, 30 arquivos, 462 inserções, 119 remoções). FoodManager 0.21.0, Print Agent QA 0.3.0; 0.22.0 planejada, não lançada. Etapas 01–42 encerradas no escopo documentado, 42/71 = 59,2% nominal. 43.1 concluída: cinco rodadas e opção A aprovadas, prévia 0.1.2 aceita. Matheus Rodrigues autorizou 43.2 frontend em laboratório, sem produção. Base de engenharia reconstruída de entregas incrementais, 459/459 hashes verificados com manifesto final 42.5; HEAD e estado da cópia Windows exigem preflight.

Decisões: uma unidade operacional inicial, sem seletor; preservar futura separação empresa/unidade no servidor. Delivery administrativo no menu lateral (regiões, central, entregadores, controle de valores, prestação de contas); operação no Caixa/PDV terá somente Central de entregas (44) e Entregadores (45). Regiões por bairro/região, sub-região/rua opcional, cadastro manual, pesquisa, taxa automática selecionada no PDV (43.4), possibilidade de nome repetido com aviso e confirmação, sem exclusão; situação ativa/inativa e histórico. MAT-02 TAXAS ENTREGAS.ods recuperada em ZIP, conferência de registros reais pendente; nenhuma importação ou persistência real. Mínimo por empresa opcional (subtotal dos produtos como referência provisória, a validar). Suspensão geral do Delivery, estimativa de entrega, importador de planilha e controle de desperdício adiados.

Opção A: registro de pedido incompleto somente após diálogo/lista de obrigatórios faltantes, asteriscos e destaque; preservar recebimentos antecipados conferidos sem duplicidade; bloquear ambas as vias e despacho enquanto incompleto. Após regularização, confirmar impressão das vias ainda não emitidas; pedido originalmente completo segue política automática, inclusive pagamento previsto na entrega. Via cozinha sem endereço/valores, controle interno de comanda; via cliente/entrega com endereço e valores, grampeada à embalagem. Troco previsto separado de recebimento efetivo e custódia do motoboy (46). Validar compatibilidade financeira e idempotência na 43.4; nenhuma destas regras de pedidos, pagamentos, impressão ou despacho foi implementada nesta candidata 43.2. Papel Delivery integrado pendente de equipamento; não repetir testes físicos anteriores sem razão.

Implementação candidata: componente React administrativo, editor lateral nativo, validação em centavos inteiros, pesquisa normalizada, filtros, paginação, confirmação de duplicidade e mudança de taxa, status, mínimo e histórico local fictício. Cinco exemplos, descarte ao sair/recarregar; sem acesso comercial, rede, armazenamento, dados reais ou impressão. Rota `/delivery` reservada em `pendingModules` com capacidade `delivery-admin` ainda não emitida pelo servidor; preservar `/minhas-entregas`, sem conceder permissão real. Laboratório separado em `delivery-qa.html`, dev Vite modo `qa-delivery` e loopback 127.0.0.1, sem API/proxy, reutiliza App/menu/tema reais com capacidades sintéticas apenas nessa entrada; outros módulos são referências, não operações. Build normal não importa a UI simulada. Backend operacional, PDV, pagamentos, agente e dependências inalterados. Permissões efetivas 196–207, MongoDB, histórico durável e integração comercial são próximos escopos; sem alterar banco nesta subetapa. Não publicar o laboratório.

QA engenharia Node 22.16.0: 65/65 execuções aprovadas (17 novas e 48 regressões de frontend/autorização); análise sintática de JS/JSX por TypeScript e node --check. Suíte completa de navegação bloqueada na importação de React, navegador bloqueado na importação de Playwright; build/lint real não executados por dependências ausentes. QA local em Node compatível, incluindo navegador e build normal, pendente. Não somar execuções repetidas. Sem aplicação local ou commit 43.2 confirmados. Risco da demonstração 04/01/2027 alto; não é autorização de implantação. Preservar lint global prévio, fiscal e demais pendências de 42.5; DanceManager inalterado.

### QA local 43.2 (Windows, dependências já instaladas)

```powershell
Set-Location C:\Projetos\FoodManager\frontend
node --test tests/deliveryRegions.test.mjs tests/navigation.test.mjs
npm run build
Set-Location C:\Projetos\FoodManager\backend
node --test integration/deliveryRegionsUi.test.js
Set-Location C:\Projetos\FoodManager\frontend
npm run dev -- --config vite.delivery.config.mjs --mode qa-delivery
```

Abrir `http://127.0.0.1:4179/delivery-qa.html`. Usar somente exemplos fictícios. A saída ou recarga descarta alterações; as telas normais continuam protegidas e não exibem o cadastro fictício. Encerrar com Ctrl+C. Testar cadastro, campos vermelhos, pesquisa por rua/bairro, duplicidade, confirmação de taxa, inativação, mínimo, histórico, navegação e resoluções. Não usar esta tela para operação real. 43.3 requer autorização específica após aceite.

**Histórico de metadados anterior preservado:**

- @history 2026-12-18 | 1.6.0 | ERP Company | DOCS | Job permissions / Permissões por função

---


## Atualização R42 — estado vigente

**R42 — 23/12/2026 — candidata 0.21.0, etapa 33.5 autorizada.** Última versão confirmada 0.20.0; HEAD informado `91127d39b66fb1d288aaf05e13fa3ff8287cab8a` (`test(caixa): consolida homologacao integrada`), main, árvore limpa e referências locais do remoto alinhadas. Base de 337 arquivos reconstruída do Git archive `1f7d3d4` + R38 + R40; CRC e SHA-256 dos manifestos conferidos. Equivalência integral ao HEAD local exige preflight; R40 foi aplicada manualmente e a saída dos nove hashes não foi enviada. Matheus autorizou 33.5. Frontend e backend candidatos 0.21.0, manifests e lockfiles gerados por `npm version` sem tag, scripts de ciclo de vida ou atualização de dependências; identidade de todas as demais propriedades JSON conferida. Nenhuma alteração de código comercial, scripts npm, dependências resolvidas, layout, schema, coleção, índice, migração ou produção.

**Estado e QA:** 33.1 prévia visual, 33.2 backend e sessão compartilhada (`1f7d3d4`), 33.3 integração com Cardápio (`ce0551d`) e 33.4 QA integrado (`91127d3`) tecnicamente encerradas. R39: 833/833 execuções locais sobrepostas, sintaxe/lint/build e MongoDB/navegador aprovados. R41: 36/36 execuções locais (23 Caixa, 6 Lab, 7 integradas), sintaxe e build aprovados; aceite rápido 5/5 confirmado, incluindo abertura, restauração de produto/acréscimo, bloqueios preservados, recarga e navegação. Não somar suítes. Homologação manual integral C01–C15, tablet físico, limpeza do Lab e aceite de cliente não comprovados; não marcar como aprovados. Build anterior Vite 8.4.1 com aviso de bundle 751,93 kB, não bloqueante. Falhas antes/depois da inserção e recriação HTTP aprovadas em MongoDB isolado; não equivalem a failover físico do banco, desligamento do SO ou recuperação agendada em produção. Medição BSON: 1.951 bytes para dois itens reais; 5.648.617 bytes para 10.000 itens sintéticos (33,67% de 16 MiB), não é teste de carga. Preservar R38–R41 e evidências originais.

**Fronteira funcional:** um expediente operacional por unidade, login individual, direitos 77/78/81 e veto efetivo, solicitação pela recepção, abertura por autorização explícita, data operacional permanece após meia-noite, sem valor inicial nem reforços/retiradas genéricos no MVP. Abertura persistida restaura somente ativos `next` bloqueados antes do instante de abertura, com revisão e marcador idempotente; não restaura manual, pending, inativos ou bloqueios no mesmo expediente. Duas gravações distintas, sem atomicidade entre Caixa e catálogo; recuperação por consulta, nunca repetir POST incerto. Não retroagir restauração a expedientes legados. Não usar versão antiga sobre eventos novos sem compatibilidade e estratégia aprovada. Venda, pagamentos, impressão comercial, encerramento/conferência e integração financeira ainda não disponíveis neste escopo. Sem nova autorização de produção.

**Continuidade:** 33.5 candidata, aplicação, QA da versão e commit pendentes; 80% técnico (4/5), não percentual de prontidão comercial. Após fechamento, planejar 34 (PDV PC/tablet, Salão/Viagem/Delivery), 35 (carrinho, adicionais e cálculo no servidor), 36 (pedidos e numeração), 37 (pagamentos e alterações); revalidar disponibilidade e preservar snapshots por inclusão, conciliar restauração antes de venda/fechamento e resolver consistência da intenção de impressão antes de 36. Preservar 38–71, R29, pendências Equipe/28.2, histórico de preços, agendamentos e gestão coletiva adiados. Meta 04/01/2027, risco alto. R37 documental externo não recuperado; não substituir Fontes integrais mais novas por cópias antigas. Histórico abaixo preservado e superado apenas quanto ao estado corrente.

**QA da candidata:** `npm test`, `npm run lint`, `npm run build` em Node compatível. Não confundir interface de Caixa com PDV implementado; vendas indisponíveis. A homologação física em tablet ainda não foi comprovada.

---

# Frontend local — estado vigente R27

**ERP Company · FoodManager | Versão documental 1.9.2 | 22/12/2026**

Produtos, Acréscimos, Preços e Cardápio: 31.1–32.2 commitados; aceite funcional do Cardápio e atualização das Fontes R26 confirmados pelo responsável em 22/12/2026. QA local da base 0.19.1: 814/814 execuções aprovadas, com sobreposição; frontend 364, backend 336, MongoDB 26, QA rápido 76, fixtures Lab 6, MongoDB Produtos 3 e navegador integrado 3. Lint, build e Lab aprovados; aviso de bundle 750,94 kB não bloqueante. Não somar resultados de outras revisões.

32.3 autorizado: versão do produto 0.20.0 preparada nesta entrega candidata a QA. Frontend e backend devem ser aplicados juntos. A versão 0.19.1 continua sendo a última confirmada no Git até a aplicação, validação e novo commit. Base informada `a4708b67d2aa92ac66a59085a0a4edb72e546104`; reconstrução ZIP 6bba665 + R21 + 32.1 + 32.2, hashes dos manifestos conferidos e 321 caminhos coincidentes com a cópia de trabalho. Preflight obrigatório; não equivale a conferir HEAD integral do PC. Sem consulta remota, mudança de lógica, dependências, schema, migração ou implantação.

O módulo `/produtos` integrado possui três abas; acesso operacional não concede cadastro administrativo. Preços existentes alteráveis mediante confirmação e direitos; disponibilidade sincronizada a cada 10 s enquanto visível e no foco, sem fallback fictício. No PC, em `frontend/`, execute `npm run lint` e `npm run build`; as suítes direcionadas são executadas pelo backend. Lab integrado pelo comando `npm run lab:qa:products:integrated` na pasta backend.

Próximo: 33 — abertura e sessão compartilhada do Caixa, data operacional e bloqueios. Restaurar `next` somente por abertura real posterior, confiável e idempotente; não restaurar `manual`, `pending`, inativos nem no mesmo expediente. 34–37: PDV, carrinho, pedidos e pagamentos; revalidar disponibilidade no servidor e preservar snapshots de preço por inclusão. Sem bloqueio de venda real ou restauração automática já integrados. Manter 38–71 e prazo operacional 04/01/2027 (risco alto); sem autorização de produção. Pendências de Equipe e 21 cenários 28.2, agendamentos 30.5.6, gestão coletiva 30.6 e consulta visual de histórico de preços, gráfico e reajuste coletivo mantidos; não cancelados.

---

## Documento anterior integral preservado (histórico)

# FoodManager — Frontend

**Guia 1.8.0 · 30.4.3 · 0.18.0-rc.3**

## 30.5.1 · Equipe e funções acumuladas · 0.19.0-rc.1

Publique frontend e backend juntos. O perfil usa uma lista de funções sem ordem de prioridade. A conta gerenciada recebe a união das permissões das funções ativas da unidade, respeitando vetos e controles de sessão. Atribuir funções não cria login. Remover todas as funções retira as permissões profissionais e mantém a conta cadastrada.

Em vínculos antigos com várias funções, confira as permissões na aba Profissional antes de confirmar a nova regra. Até a confirmação, vale o acesso anterior. O histórico mantém os campos antigos para leitura compatível. As seções anteriores descrevem o comportamento de cada versão.

No frontend execute `npm run build`. No backend, com MongoDB de testes Alpha e Beta configurado, execute `npm run lab:30.5.1`. Use somente dados fictícios em janela privativa.

## 30.4.3 · Perfil individual e aba Acesso

A barra de navegação de 52 px permanece visível durante a rolagem da área principal, com abas horizontais, identificação compacta, retorno à equipe e edição conforme autorização. A rota /conta é mantida; o rótulo passa a Acesso. O cadastro, o editor, os vínculos profissionais e as operações de conta permanecem integrados às APIs reais. O painel consulta apenas o conjunto configurado da função principal via catálogo autorizado; não representa direitos efetivos, e não expõe vetos individuais. Se a consulta for recusada ou indisponível, não presume permissões. Sem impressão ou redefinição comercial de senha. Dados pessoais e histórico profissional existente são preservados; histórico geral permanece no 30.5.

Validação local completa, homologação integrada e implantação pendentes nesta entrega.

---


## 30.4.2 · Consolidação técnica de contas — 0.18.0-rc.2

O perfil individual mantém a estrutura de Pessoas já existente. A etapa visual aprovada permanece reservada para 30.4.3; a interface desta entrega apenas integra as decisões de autorização. A conta é criada explicitamente com senha provisória de 24 horas. Para contas gerenciadas, as permissões seguem a função principal atual; funções adicionais não acumulam acessos e os vetos legados prevalecem. A simulação do catálogo não concede direitos. Contas sem marcador de gerenciamento não são convertidas automaticamente.

A aba de conta oferece suspensão, reativação, revogação de sessões e encerramento somente quando autorizado pelo servidor. A redefinição de senha não é uma operação comercial: solicitar ao administrador técnico pelo procedimento existente. O modelo e a interface não enviam resetPassword, mesmo se uma API antiga indicar disponibilidade. As credenciais iniciais continuam apenas em memória do componente.

Usar Node 24/26 compatível com o projeto e instalar dependências exatamente dos lockfiles. Executar `npm test`, `npm run lint`, `npm run build` e `npm run build -- --mode demonstracao`. Para testar o módulo com o backend, usar o build normal e o laboratório `lab:30.4.2` do backend. Verificar mudanças de permissões durante sessão, ações disponíveis e erros sem repetir gravação. A versão visual aprovada não foi implementada nesta etapa. Não houve confirmação de aplicação local, homologação ou produção.

---

## Referências anteriores preservadas

## 30.3.4 · Menus e permissões por função

Em Configurações → Funções e cargos, use Editar → Permissões. Pesquise uma ação, marque as desejadas, confira os menus previstos e confirme o resumo ao salvar. A seleção em grupo age sobre as opções visíveis e editáveis do grupo. Limpar seleção atinge todas as editáveis. Para uma função inativa, salve a reativação antes de editar permissões. Em Histórico, consulte versões da função, operador, data, campos alterados e ações incluídas ou retiradas.

Em Simular combinação de funções, selecione funções ativas já salvas. A simulação calcula a união das ações na unidade da sessão. Uma ação presente em duas funções conta uma vez. Ao desmarcar uma, são retiradas apenas as ações que perderam sua última origem. Não há alteração das contas ou dos menus de quem já está conectado. A autorização inicial por conta pertence ao 30.4. O cadastro de uma função não habilita login.

### Contrato e limites

O catálogo recebe actions na propriedade value da função. Omitir o campo preserva as escolhas da versão anterior. Uma lista vazia remove todas as escolhas se o operador tiver autoridade. Entradas antigas sem o campo representam conjunto vazio. A sequência de revisões compartilhada em catalogs_v1 protege a edição simultânea. Em conflito, anote as mudanças, cancele, atualize e revise. A trilha usa eventos catalog.created e catalog.edited nas respectivas operações.

O servidor exige settings.read, catalog.functions e perfil de gestão com direito de administrar acessos sem veto. Mudanças só podem atingir ações delegáveis permitidas ao operador. A lista inicial contém staff.create, order.dineIn, order.takeaway, order.delivery e sales.total. As quatro primeiras indicam os menus Pessoas ou Vendas / PDV. Consultar o faturamento não abre uma tela financeira completa e segue sujeito às regras de conferência cega. A lista de modelos não implementa o PDV. Não usar a simulação para autorizar requisições.

POST /api/v1/catalogs/jobs/preview recebe ids. POST /api/v1/catalogs/jobs/history exige também settings.history e recebe id e before. Comece com before nulo e repita com next até receber null. São 20 registros por página, com uma versão adicional interna para comparar a última linha. A configuração é por função e unidade. Nunca aceitar a unidade informada pelo cliente.

### Verificação e recuperação

Aplicar sobre o 30.3.3. No frontend, executar npm test, npm run lint e npm run build. No backend, executar npm run check e npm test. Reservar npm run test:mongodb ao banco isolado. Reiniciar o servidor e recarregar o navegador. Confirmar a combinação de duas funções com uma ação comum, remover uma, recarregar e consultar o histórico. Para desfazer uma escolha, salve novamente a seleção anterior. Para recuar o software, reverta o commit em uma cópia, recompile e reinicie. O 30.3.3 não preserva actions em novas edições. Suspenda edições de funções durante o recuo e restaure a versão compatível antes de retomá-las. Não apagar o histórico.

## Histórico de entregas anteriores

Os comandos de exclusão do 30.3.3 são históricos. O 30.3.4 não exige exclusões.


## 30.3.3 · Funções e cargos

Em Configurações → Funções e cargos, cadastre ou edite funções. A aba, o atalho, a rota e a API da antiga central foram retirados. O catálogo não recebe nem exibe o perfil sugerido. O servidor preserva o valor antigo em edições, sem usá-lo para conceder acesso. O histórico de vínculos continua disponível em Pessoas → Profissional.

Aplique os dois pacotes juntos, recompile o frontend com npm run build, reinicie o servidor e recarregue as abas. Clientes antigos podem receber HTTP 422 ao enviar o campo profile. O GET e os dois POST da antiga API de parâmetros devem responder 404. A lista de exclusões a seguir complementa o ZIP. Confira a base d418c99 antes de executar na raiz.

```powershell
git rm -- backend/src/parameters/model.js backend/src/parameters/routes.js backend/tests/parameters.test.js backend/integration/parameters.test.js frontend/src/features/settings/components/ParameterPanel.jsx frontend/src/features/settings/components/parameters.css frontend/src/features/settings/services/parameters.js frontend/tests/parameters.test.mjs
```

Confira git status --short. Execute npm run check e npm test no backend, npm test, npm run lint e npm run build no frontend. No laboratório isolado, rode npm run test:mongodb. Valide uma função com vínculo ativo, edite o nome e confira contagens e histórico. Nenhuma migração é necessária. Para recuar após o commit, reverta apenas o commit 30.3.3 com git revert, recompile e reinicie a versão anterior em ambiente de teste. Preserve o banco.

Os direitos efetivos permanecem como estavam. A próxima proposta é administrar menus e ações por função na unidade. Parâmetros técnicos e personalizações por usuário foram adiados.

## Histórico dos incrementos retirados

As orientações dos itens 30.3.2 e 30.3.1 abaixo são apenas históricas.


## 30.3.2 · Central de parâmetros

Com o build normal, acesse Configurações → Parâmetros, em `/configuracoes/parametros`. A rota também aceita `?funcao=ID` para consultar uma única função da unidade. Em Funções e cargos, clique em Editar e depois em Parâmetros. Salve alterações de cadastro antes de mudar de tela. Uma função precisa estar cadastrada para ter um atalho.

A central apresenta o perfil sugerido. Pesquise por função ou perfil e alterne entre ativas, inativas e todas. Para remover a sugestão, use Restaurar padrão e Salvar. O relógio abre o histórico quando autorizado. Cada versão corresponde a uma edição da função. O perfil pode permanecer igual entre duas versões. A sugestão não cria conta nem concede acesso.

A API e os direitos são os mesmos do 30.3.1. A consulta de funções inativas na central é somente para leitura. Um conflito bloqueia nova gravação. Anote o valor escolhido, descarte o rascunho e atualize antes de tentar de novo. Na demonstração, as áreas integradas de funções e parâmetros permanecem ocultas.

Para testar, edite uma função fictícia nos dois caminhos e confirme o valor ao reabrir. Verifique o histórico, a restauração, o descarte de rascunho e o conflito em duas abas. Para recuar, restaure os nove arquivos alterados do 30.3.1 e retire somente os quatro arquivos novos do 30.3.2 em uma cópia de trabalho. Recompile o frontend e reinicie o servidor. Os valores persistidos continuam no catálogo. Não há migração.


## 30.3.1 · Perfil sugerido por função

A API usa os dados da unidade autenticada. Esta entrega mantém a tela de funções. O 30.3.2 acrescentou a aba da central. O perfil sugerido não concede login, direitos ou acesso a outra unidade. A versão de pré-lançamento mantém os pacotes alinhados. Não há dependência nova.


## Vínculos e funções por unidade

O laboratório cria 11 contas temporárias. Ative o navegador em janela privativa com o proprietário e o código exibido no terminal. Entre na mesma janela. Mantenha as credenciais somente na sessão de laboratório. Ctrl+C encerra o laboratório e limpa os dados da execução.

1. Cadastre duas funções em Configurações → Funções e cargos. Crie uma pessoa fictícia em Pessoas.
2. No perfil, abra Profissional. Informe tipo, data e função principal. Escolha uma adicional e salve. A conta de acesso permanece independente.
3. Promova a adicional e escolha se deseja manter a anterior. Confira o histórico, os totais em Funções e cargos e o filtro Ver pessoas. A função em uso deve recusar inativação.
4. Em outra sessão autorizada, confira a restrição para gerente e o conflito de versões. Se houver conflito, recarregue e revise os dados antes de repetir a alteração.
5. Com autoridade sobre duas unidades da mesma empresa, use Vincular pessoa de outra unidade na unidade de destino e consulte o código. A pessoa compartilhada mantém o mesmo código. Edite seus dados pessoais na origem. O laboratório interativo padrão fornece uma unidade por execução. Os testes de integração cobrem a segunda unidade no repositório.

A API usa POST em /api/v1/people/work, /source e /assign sob o mesmo prefixo de pessoas. Cada alteração grava um evento assignment em catalogs_v1 no fluxo de categorias e funções. A chave única da revisão serializa alterações concorrentes e pode gerar conflito também se uma categoria mudar. A projeção mais recente por pessoa define o vínculo ativo. O histórico preserva os nomes das funções na data da alteração. Os tipos digitados por gestores autorizados ficam disponíveis na empresa. Use somente nomes de tipos, sem dados pessoais.

Para investigar divergências, compare a revisão do catálogo, o último evento de cada pessoa e o histórico de atribuições. Não altere eventos diretamente. Antes de voltar à versão anterior, interrompa escritas de catálogo e vínculos. A anterior desconhece os bloqueios e contagens. Preserve o banco e use uma cópia isolada para validar qualquer recuperação. Não há migração, modificação de credenciais ou dependência nova.


Interface local para gestão de uma operação de alimentação. O cliente React consome a API do FoodManager na mesma origem. Esta versão é de desenvolvimento e usa ambientes de teste. O frontend e o backend estão na versão `0.17.0`.

**Primeira instalação** — use Node 24 e npm. Na raiz, execute `npm ci --prefix frontend` e `npm ci --prefix backend` em uma instalação nova, com os respectivos arquivos de lock. O comando reinstala as dependências de cada pasta. Prepare o [ambiente local do backend](../backend/README.md) com os bancos de teste alpha e beta. O 30.1 não acrescenta dependências à base do 29.3.

## Abrir o FoodManager em laboratório

Para testar a aplicação com login, API e dados fictícios, use o PowerShell na raiz do projeto. O caminho abaixo corresponde à instalação de desenvolvimento no Windows. Na primeira instalação, prepare as dependências e o MongoDB antes de prosseguir.

```powershell
Set-Location C:\Projetos\FoodManager
Set-Location .\frontend
npm run build
if ($LASTEXITCODE -ne 0) { throw "Falha ao compilar a interface." }
Set-Location ..\backend
npm run lab:30.2
```

1. Mantenha aberto o terminal interativo. O laboratório escolhe uma **porta livre a cada execução**. Use os links desta execução.
2. Em uma janela privativa nova, abra a segunda URL, terminada em `/configurar`. Use a conta de proprietário com o sufixo exibido, os dados temporários e o código de ativação daquela execução. O código vale por 30 minutos. Não compartilhe nem grave a saída do laboratório.
3. Após ativar o navegador, entre com a mesma conta. Se necessário, abra a primeira URL na mesma janela. Para trocar de operador, use **Sair do Sistema**.
4. Abra **Pessoas** no menu principal para testar o cadastro sem login. Em **Configurações**, confira **Categorias**, **Funções e cargos**, **Meios de pagamento** e **Maquininhas**. O acesso depende das permissões do perfil.
5. Para encerrar, pressione Ctrl+C no terminal do laboratório. O encerramento normal limpa os dados do cenário gerado. Uma nova execução cria outra unidade de teste.

A compilação normal grava os arquivos em `frontend/dist`. Repita o build após modificar a interface. Os comandos `npm run lab:27.2` e `npm run lab:29.2` apontam para o mesmo laboratório. Use `npm run lab:30.2` para identificar a entrega vigente.

## Escolher o comando certo

| Objetivo | Pasta e comando | Como acessar |
|---|---|---|
| Testar a aplicação completa com contas temporárias | backend · `npm run lab:30.2` | URLs dinâmicas impressas pelo laboratório |
| Abrir um ambiente local já provisionado | backend · `npm run start:web` | [Abrir a interface na porta padrão](http://127.0.0.1:3001/). Se PORT mudou, ajuste o endereço |
| Executar somente a API | backend · `npm start` ou `npm run dev` | O segundo comando observa alterações no código do servidor |
| Trabalhar no cliente Vite | frontend · `npm run dev` | URL exibida pelo Vite. O servidor isolado não inicia a API nem configura o login integrado |
| Inspecionar a compilação estática | frontend · `npm run preview` | URL exibida pelo Vite após o build |

**Se o terminal mostrar apenas `/api/v1/health`**, o link é de diagnóstico. Com `start:web`, abra a raiz do mesmo endereço. Com `npm start`, encerre o processo antes de iniciar `start:web` na mesma porta. Sem empresa, unidade, contas e dispositivo provisionados, prefira o laboratório.

## Onde encontrar cada recurso

A navegação usa React Router e caminhos de navegador. Para testar uma URL direta, utilize a mesma origem e o navegador já autorizado. A ausência de uma opção no menu pode indicar falta de permissão.

| Caminho | Uso e limite atual |
|---|---|
| `/` | Entrada e início conforme a sessão |
| `/configurar` | Ativação inicial no laboratório ou no modo de configuração explícito |
| `/configuracoes` | Primeira seção permitida |
| `/configuracoes/estabelecimento` | Identidade, empresa, contato, endereço e horários |
| `/configuracoes/operacao` | Atendimento, limites de tempo, avisos sonoros e região |
| `/configuracoes/categorias` | Receitas, despesas, produtos e compras conforme autorização |
| `/configuracoes/funcoes` | Funções, setor, cor e sugestão de perfil. Nenhum login é criado pela função |
| `/configuracoes/pagamentos` | Dinheiro, Pix, crédito e débito. Configure nome, ordem e disponibilidade para salão, viagem e delivery |
| `/configuracoes/maquininhas` | Código físico, apelido, operadora, meios aceitos e uso no balcão ou delivery |
| `/financeiro` | Visões financeiras disponíveis segundo o acesso. Parte dos dados é demonstrativa |
| `/cadastros` | Pessoas da unidade, filtros, ordenação e cadastro sem login |
| `/cadastros/:personId/resumo` | Visão geral da pessoa, com verificação de acesso |
| `/cadastros/:personId/dados` | Dados pessoais conforme a permissão do operador |

### Pessoas · roteiro do 30.1

1. Em **Pessoas → Nova pessoa**, informe nome completo e telefone. O cadastro fica ativo, sem vínculo profissional ou conta de usuário. O número sequencial é atribuído pelo servidor.
2. No perfil de proprietário ou gestor autorizado, expanda documentos, endereço, contato de emergência e campos adicionais. O CPF é opcional. Se informado, precisa ser válido e único na empresa. Informe o CEP ou preencha o endereço manualmente. Uma resposta do ViaCEP não deve substituir campos já editados.
3. A foto é opcional. Use PNG ou JPEG de até 5 MB. O navegador reduz a imagem para JPEG de até 256 px e 24.000 bytes. A opção Câmera solicita captura em dispositivos compatíveis e pode abrir o seletor de arquivos. A listagem mantém as iniciais e o perfil abre a foto.
4. Campos personalizados são de texto, com rótulo de até 60 caracteres e valor de até 160. Adicionar um campo grava a definição para toda a empresa imediatamente, mesmo se a ficha for cancelada depois. O valor digitado só é gravado ao salvar a ficha.
5. Cadastre outras pessoas. Pesquise por nome, preferência, telefone ou código. A busca por CPF completo é separada e restrita. Clique nos indicadores para filtrar, ajuste a ordem e escolha 5, 10, 20 ou 50 por página. A listagem recebe o resumo da unidade e faz a paginação em memória.
6. Abra **Dados pessoais** e use **Anterior** ou **Próximo**. A ordem e a aba acompanham a navegação. A seta de retorno a Pessoas recupera os filtros e a posição na mesma sessão. O recarregamento mantém a aba pela URL e limpa filtros em memória. Filtros pessoais não são gravados em armazenamento persistente.
7. Use **Editar** para corrigir dados. Se outra pessoa tiver salvo antes, preserve as mudanças digitadas, feche a ficha e recarregue para conferir a versão atual. Um conflito de CPF também pode gerar a resposta 409.

O gerente tem acesso básico a nome, nome de preferência, telefone e e-mail. A concessão isolada de cadastro não abre a lista nem o perfil. Vínculos, funções por colaborador e concessão de acesso ficam nas entregas seguintes. O modo de demonstração não fornece uma base paralela de pessoas. Use o laboratório integrado com dados sintéticos.

### Conferência rápida do 29.2

Em uma unidade de laboratório, configure crédito para Salão e Viagem. Em seguida, cadastre uma maquininha fictícia que aceite crédito no Balcão. A linha deve indicar os canais compatíveis quando a unidade os tiver habilitado e o operador puder consultar os meios. Recarregue, pesquise pelo código, abra o histórico e confira o comportamento ao tentar repetir o código.

- Os quatro tipos começam sem configuração. O primeiro salvamento ativa o meio. Menores posições aparecem primeiro. Empates seguem a ordem Dinheiro, Pix, Crédito e Débito.
- O código físico é normalizado para maiúsculas. Mesmo após inativação ou troca de código, outra máquina não pode reutilizar o código reservado.
- A unidade pode configurar os meios gradualmente. O aviso de modalidade sem meio ativo informa que há uma configuração incompleta.
- Vendas com pagamento misto, confirmação de Pix, custódia de máquinas e recebíveis dependem de módulos posteriores. Nunca use cartões, dados pessoais ou transações reais em um teste.

## Organização e manutenção

| Caminho relativo a frontend | Responsabilidade |
|---|---|
| `src/main.jsx`, `src/App.jsx` e `src/theme/` | Inicialização, composição visual e identidade em terracota e bege |
| `src/routes/router.jsx` | Rotas e tratamento de páginas ausentes |
| `src/layouts/components/navigation.js` | Identificadores, caminhos principais e módulos pendentes |
| `src/components/global/` | Indicadores, filtros, tabelas, gráficos e mensagens reutilizáveis |
| `src/features/people/` | People.jsx controla lista e perfil, Editor.jsx cuida do formulário e model.js agrupa consultas, filtros e validações |
| `src/features/auth/` | Sessão, autorização de navegador, acesso às páginas e troca de senha |
| `src/features/home/` e `src/features/financial/` | Início, consultas financeiras, componentes e dados de demonstração |
| `src/features/settings/pages/SettingsPage.jsx` | Seções visíveis, edição e tratamento de conflitos |
| `src/features/settings/components/` | Preferências, CEP, catálogos, pagamentos e equipamentos |
| `src/features/settings/services/` | API de preferências e serviços de catálogos e pagamentos |
| `tests/` | Testes automatizados com o executor do Node |

O frontend usa React 19, Chakra UI 3, Emotion, React Router 7, React Icons, Vite 8 e ESLint 10. Confira as versões resolvidas em `package-lock.json`. A API verifica os direitos do operador a cada ação. O cliente jamais recebe credenciais do MongoDB. A área financeira ainda combina recursos demonstrativos com categorias persistidas. Não use dados exibidos em demonstração para conciliação real.

## Verificação e recuperação

Na pasta frontend, execute separadamente e interrompa em caso de erro.

```powershell
npm test
npm run lint
npm run build -- --mode demonstracao
npm run build
```

O modo `demonstracao` altera o comportamento das telas de configuração e lançamentos. Ele não substitui a API de autenticação. Os dois builds usam a mesma saída. Deixe a compilação normal por último para acessar os novos cadastros.

**Laboratório de 18/12/2026** — 250 testes aprovados, ESLint e ambas as compilações concluídas. O Vite sinalizou um pacote acima de 500 kB. No Chromium, a lista e o perfil foram testados em 1280, 768 e 390 px. O teste usou foto por arquivo e resposta simulada do CEP. A câmera física e o serviço externo real permanecem pendentes.

| Sintoma | Procedimento |
|---|---|
| Interface antiga ou seção ausente | Confira o perfil, a URL e o modo. Gere o build normal, reinicie o servidor integrado e recarregue |
| Tela de acesso recusado | Confira a unidade, a sessão e o navegador autorizado. Use a conta apropriada para o teste |
| Conflito ao salvar | Copie o rascunho antes de atualizar. Confira duplicidades e compare a versão recém-carregada |
| Falha na busca de CEP | Preencha o endereço manualmente e confira os campos antes de salvar |
| Falha após atualização do código | Preserve os arquivos locais. Identifique o último par compatível de frontend e backend e recompile antes de validar |

## Histórico recente e próximos passos

| Entrega | Referência e resultado funcional |
|---|---|
| 27.1 · 88a17f8 | Menus e rotas condicionados ao acesso |
| 27.2 · 42753db | Atividade, expiração de sessão e autorização de navegadores |
| 28.1 · 9f91e05 | Demonstração de estabelecimento e preferências |
| 28.2 · 4ba6186 | Persistência das configurações, auditoria e consulta de CEP |
| 29.1 · 6eac0dd | Categorias e funções. A mensagem do Git mencionava pagamentos, mas os 23 arquivos conferidos pertencem à primeira parte |
| 29.2 | Meios de pagamento e maquininhas. Aplicação confirmada pelo responsável. Hash Git ainda não informado |
| 29.3 | Atualização dos dois README. Versões funcionais e dependências preservadas |
| 30.1 | Cadastro sem login, consulta e edição de pessoas, navegação e campos adicionais. Entrega de laboratório · aplicação local e Git a confirmar |
| 30.2 | Vínculo profissional, funções, filtros, contagens e histórico em 0.16.0 |
| 30.1.1 | Alinhamento dos pacotes em 0.15.0, sem mudanças de funcionalidades, scripts ou dependências |

O próximo incremento planejado é o 30.2. O restante do 30 inclui vínculos, parâmetros, permissões, ciclo profissional e operações coletivas. A homologação manual integrada de 28.2, 29 e 30 está programada para depois do 30, incluindo ViaCEP real, entrada manual, permissões, conflitos de edição e tablet físico. Os testes automatizados não encerram essa etapa.

### Versão comum dos pacotes

A partir do 30.1.1, frontend e backend compartilham a versão de entrega. A numeração do roteiro e as versões editoriais dos README continuam independentes. O pacote 30.1.1 alinha o frontend à versão 0.15.0 já usada pelo backend. O laboratório continua com `npm run lab:30.2`.

Antes de cada entrega, confira os dois manifestos e os dois arquivos de lock. Se houver nova versão funcional, alinhe os dois pacotes e os metadados de raiz dos respectivos locks. Preserve dependências fora do escopo. Na raiz do projeto, use este comando de leitura para detectar divergências.

```powershell
node -e "const versions = ['frontend','backend'].flatMap(d => { const p = require('./'+d+'/package.json'), l = require('./'+d+'/package-lock.json'); return [p.version,l.version,l.packages[''].version] }); console.log(versions); if (!versions[0] || new Set(versions).size !== 1) process.exit(1)"
```

O resultado esperado para o 30.2 é uma lista com seis valores iguais a `0.16.0`. Se houver diferenças, confira os arquivos da entrega antes de instalar ou atualizar qualquer dependência.

### Revisão documental em cada entrega

Conferir os dois README em cada incremento. Atualizar os arquivos afetados quando mudarem comandos, requisitos, rotas, contratos, dados, permissões, manutenção ou testes. Registrar versão documental e histórico, separar resultados de laboratório e aplicação local, incluir apenas os documentos alterados no pacote e indicar o impacto nas Fontes. Manter credenciais, tokens, arquivos de ambiente e dados reais fora da documentação.
