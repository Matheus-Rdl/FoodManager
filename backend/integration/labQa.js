/* ERP COMPANY — FOODMANAGER
 * @file integration/labQa.js
 * @module QA
 * @layer Tests
 * @description EN: Interactive isolated browser lab / PT: Laboratório interativo com navegador isolado
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.24.1
 * @status Development
 * @scope Test
 * @history 2026-12-29 | 0.24.1 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-23 | 0.24.0 | Matheus Rodrigues | TEST | Isolated PDV preview / Prévia isolada do PDV
 * @history 2026-12-23 | 0.23.0 | Matheus Rodrigues | TEST | Combined cash and menu lab / Laboratório conjunto de Caixa e Cardápio
 * @history 2026-12-23 | 0.22.2 | Matheus Rodrigues | TEST | Integrated cash lab / Laboratório integrado de Caixa
 * @history 2026-12-23 | 0.22.1 | Matheus Rodrigues | TEST | Cash lab mode / Modo de laboratório do Caixa
 * @history 2026-12-22 | 0.22.0 | Matheus Rodrigues | TEST | Operational menu scenarios and fixtures / Cenários e exemplos do cardápio operacional
 * @history 2026-12-22 | 0.21.0 | Matheus Rodrigues | TEST | Price confirmation and persistence scenarios / Cenários de confirmação e persistência de preços
 * @erpCore Specific
 */
import { fileURLToPath } from 'node:url';
import { startLab } from './lab27.js';
import { labOrigin, createLabApi, loginLabOwner, seedQaTeam } from './qaLabFixtures.js';

import { seedQaProducts, seedQaExtras, seedQaMenu } from './qaProductFixtures.js';
const integrated = process.argv.includes('--products-integrated');
const products = process.argv.includes('--products') || integrated;
const cash = process.argv.includes('--cash');
const pdv = process.argv.includes('--pdv');
const cashIntegrated = process.argv.includes('--cash-integrated');
const delivery = process.argv.includes('--delivery-integrated');
if ([cash, cashIntegrated, products, pdv, delivery].filter(Boolean).length > 1) throw new Error('Escolha somente um modo de laboratório.');
const webRoot = pdv ? fileURLToPath(new URL('../../frontend/dist-qa-pdv/', import.meta.url)) : cash ? fileURLToPath(new URL('../../frontend/dist-qa-cash/', import.meta.url)) : products ? fileURLToPath(new URL(integrated ? '../../frontend/dist-qa-products-integrated/' : '../../frontend/dist-qa-products/', import.meta.url)) : undefined;
let lab, browser, context;
let finish;
const stopped = new Promise(resolve => { finish = resolve; });
let stopping = false;
const stop = () => { stopping = true; finish(); };
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
let phase = 'Verificar Playwright';
try {
  if (!process.stdout.isTTY) throw new Error('Terminal interativo obrigatório.');
  const { chromium } = await import('playwright');
  phase = 'Iniciar laboratório local isolado';
  lab = await startLab(webRoot);
  labOrigin(lab.origin);
  if (!stopping) {
    phase = 'Abrir Chromium do Playwright';
    browser = await chromium.launch({ headless: false });
    browser.once('disconnected', stop);
    // EN: Nonpersistent context; no real user profile, traces, cookies export or credential URLs.
    // PT: Contexto não persistente; sem perfil real, rastros, exportação de cookies ou credenciais em URL.
    context = await browser.newContext({ viewport: null });
    phase = 'Ativar dispositivo e autenticar proprietário';
    const api = createLabApi(context.request, lab.origin);
    const owner = lab.accounts[0];
    const scope = await loginLabOwner(api, owner, lab.code);
    phase = 'Criar equipe fictícia e histórico';
    const fixtures = delivery ? {count:0} : await seedQaTeam(api, owner, scope);
    let productCount = 0, extraCount = 0;
    if ((integrated || cashIntegrated) && !stopping) {
      phase = 'Cadastrar produtos fictícios no escopo isolado';
      productCount = await seedQaProducts(api, scope);
      phase = 'Cadastrar acréscimos fictícios no escopo isolado';
      if(!stopping) extraCount = await seedQaExtras(api,scope);
      phase = 'Preparar disponibilidade fictícia';
      if(!stopping) await seedQaMenu(api,scope,{includeExtraNext:cashIntegrated});
    }
    if (!stopping) {
      phase = 'Abrir interface e conferir sessão restaurada';
      const page = await context.newPage();
      page.once('close', stop);
      await page.goto(lab.origin + (delivery ? '/delivery' : pdv ? '/vendas' : cash ? '/vendas' : cashIntegrated ? '/vendas' : products ? '/produtos' : '/'), { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.locator('.fm-operator-id').filter({ hasText: owner.username }).waitFor({ state: 'attached', timeout: 30000 });
      if (!stopping) {
        console.log(`FoodManager QA • ${fixtures.count} profissionais fictícios • proprietário autenticado.`);
        if (delivery) {
          await page.getByRole('region',{name:'Regiões e taxas',exact:true}).waitFor({timeout:30000});
          console.log('Delivery integrado: unidade sintética, cadastro inicial vazio, sem impressão ou pagamentos.');
        }
        if (pdv) {
          await page.getByRole('region',{name:'PDV — laboratório QA',exact:true}).waitFor({timeout:30000});
          console.log('PDV: produtos, pedidos e pagamentos fictícios em memória; sem venda, cobrança ou impressão real.');
        }
        if (cashIntegrated) {
          await page.getByRole('region',{name:'Caixa — integrado',exact:true}).waitFor({timeout:30000});
          await page.getByRole('button',{name:'Abrir Caixa',exact:true}).waitFor({timeout:30000});
          console.log(`Caixa + Cardápio integrados: ${productCount} produtos e ${extraCount} acréscimos fictícios persistidos via API; vendas indisponíveis.`);
          console.log('Antes de abrir, consulte Produtos > Cardápio; depois abra o Caixa e confira a restauração dos itens até próximo expediente.');
        }
        if (cash) {
          await page.getByRole('region', { name: 'Caixa — laboratório QA', exact:true }).waitFor({ timeout: 30000 });
          console.log('Caixa: prévia em memória, perfis e dispositivos simulados; sem vendas ou impressão real.');
        }
        if (products) {
          await page.getByRole('region', { name: integrated ? 'Produtos — integrado' : 'Produtos — laboratório QA' }).waitFor({ timeout: 30000 });
          if (integrated) {
            await page.getByRole('button', { name: /Novo produto/ }).waitFor({timeout:30000});
            await page.getByRole('cell', {name:'Carne QA',exact:true}).waitFor({timeout:30000});
            console.log(`Produtos: ${productCount} produtos e ${extraCount} acréscimos fictícios, todos persistidos via API, permissões reais. Recarregue a página para verificar; fechar o laboratório limpa apenas a unidade sintética.`);
            console.log('32.1: altere o preço pelo lápis, confira os valores, cancele ou confirme e recarregue a página. Histórico de consulta adiado.');
            console.log('32.2: Cardápio com disponibilidade real por unidade; restauração automática ocorre na abertura real do Caixa.');
          } else console.log('Produtos: prévia em memória. Perfis simulados; nenhum produto é persistido.');
        }
        console.log((delivery ? 'Cadastre somente regiões fictícias.' : pdv ? 'Use os controles de cenário do PDV.' : cashIntegrated ? 'Use a abertura real do Caixa no ambiente sintético.' : cash ? 'Use os controles de cenário do Caixa.' : products ? 'Use as três abas de Produtos.' : 'Use o menu Equipe.') + ' Feche a janela ou pressione Ctrl+C para encerrar o laboratório.');
        await stopped;
      }
    }
  }
} catch {
  // EN: Do not print raw exceptions: request errors may contain secrets.
  // PT: Não imprimir exceções brutas: erros de requisição podem conter segredos.
  if (!stopping) { console.error('Falha no QA interativo — etapa: ' + phase + '. Confira build, Playwright e MongoDB de teste.'); process.exitCode = 1; }
} finally {
  // EN: Browser first; reuse existing scoped cleanup. PT: Navegador primeiro; reutilizar limpeza isolada existente.
  try { await context?.close(); } catch { /* browser may already be closed */ }
  try { await browser?.close(); } catch { /* browser may already be closed */ }
  try { await lab?.close(); } catch { console.error('Limpeza incompleta; revise apenas o banco de teste.'); process.exitCode = 1; }
  process.removeListener('SIGINT', stop);
  process.removeListener('SIGTERM', stop);
  if (!process.exitCode) console.log('Laboratório encerrado.');
}
