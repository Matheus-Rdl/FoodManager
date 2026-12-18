/* ERP COMPANY — FOODMANAGER
 * @file src/parameters/routes.js
 * @module Parameters
 * @layer HTTP
 * @description EN: Job parameters / PT: Parâmetros de funções
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.17.0-rc.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.17.0-rc.1 | Matheus Rodrigues | FEAT | Parameter API / API de parâmetros por função
 */

import { HttpProblem } from '../core/http/problem.js';
import { sendData,validateBody } from '../core/http/contract.js';
import { catalogStore } from '../catalogs/repository.js';
import { changeProfile,historyPage,profile,snapshot } from './model.js';

const root = '/api/v1/parameters';
const target = {
  key:v => v === profile.key,
  id:v => typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v),
};
export function mountParameters(app,{auth,connections,guard,handle,readToken}) {
  // EN: Same authority as the catalog. PT: Nenhum direito novo pelo caminho alternativo.
  async function access(req,res,history = false) {
    const required = ['settings.read','catalog.functions'];
    if (history) required.push('settings.history');
    const current = () => auth.settingsContext(readToken(req,res),res.locals.device,required);
    const ctx = await current();
    const verify = async () => {
      const fresh = await current();
      if (fresh.rights !== ctx.rights || fresh.company !== ctx.company ||
          fresh.unit !== ctx.unit || fresh.deviceId !== ctx.deviceId) throw new HttpProblem(403);
    };
    return {store:catalogStore(connections,ctx),verify,history:ctx.allow('settings.history')};
  }
  app.get(root,guard,handle(async(req,res) => {
    const {store,verify,history} = await access(req,res);
    const data = snapshot(await store.load(),history);
    await verify();
    sendData(res,data);
  }));
  app.post(root,guard,validateBody({
    ...target, revision:v => Number.isSafeInteger(v) && v >= 0 && v < Number.MAX_SAFE_INTEGER,
    value:v => profile.options.includes(v),
  }),handle(async(req,res) => {
    const {store,verify,history} = await access(req,res);
    const state = await store.load();
    const change = changeProfile(state,res.locals.input);
    if (change) await store.append(state.revision+1,change,verify);
    const data = snapshot(change ? await store.load() : state,history);
    await verify();
    sendData(res,data);
  }));
  app.post(root+'/history',guard,validateBody({
    ...target,before:v => v === null || (Number.isSafeInteger(v) && v > 0),
  }),handle(async(req,res) => {
    const {store,verify} = await access(req,res,true);
    const {id,before} = res.locals.input;
    const data = historyPage(await store.functionPage(id,before));
    await verify();
    sendData(res,data);
  }));
}
