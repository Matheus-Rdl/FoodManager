/* ERP COMPANY — FOODMANAGER
 * @file src/people/routes.js
 * @module People
 * @layer HTTP
 * @description EN: People directory and personal records / PT: Cadastro e consulta de pessoas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.16.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import { HttpProblem } from '../core/http/problem.js';
import { sendData, validateBody } from '../core/http/contract.js';
import { lookupPostal } from '../settings/postal.js';
import { cpfNumber, object, rights, validId } from './model.js';
import { peopleStore } from './repository.js';

const root='/api/v1/people';
export function mountPeople(app,{auth,connections,guard,handle,readToken}) {
  // EN: Resolve identity on the server. PT: Revalidar o mesmo vínculo antes de gravar e responder.
  function run(permitted,operation) {
    return handle(async(req,res)=>{
      let initial;
      const input=res.locals.input;
      async function verify() {
        const ctx=await auth.peopleContext(readToken(req,res),res.locals.device,[]);
        if ((initial && initial!==ctx.rights) || !permitted(rights(ctx),input)) {
          await ctx.trail.record('access.denied',{actor:ctx.actor,deviceId:ctx.deviceId});
          throw new HttpProblem(403);
        }
        initial=ctx.rights;
        return ctx;
      }
      const ctx=await verify();
      const data=await operation(await peopleStore(connections,ctx),input,verify);
      await verify();
      sendData(res,data);
    });
  }
  app.get(root,guard,run(a=>a.create || a.read,store=>store.directory()));
  app.post(root+'/search',guard,validateBody({cpf:v=>typeof v==='string' && v.length<=14}),
    run(a=>a.full,(store,{cpf})=>store.directory(cpfNumber(cpf))));
  app.post(root+'/detail',guard,validateBody({id:validId}),run(a=>a.read,(store,{id})=>store.read(id)));
  app.post(root+'/work',guard,validateBody({id:validId}),run(a=>a.read,(store,{id})=>store.work.view(id)));
  app.post(root+'/source',guard,validateBody({code:n=>Number.isSafeInteger(n) && n>0}),
    run(a=>a.full && a.link,(store,{code})=>store.work.source(code)));
  app.post(root+'/assign',guard,validateBody({id:validId,revision:n=>Number.isSafeInteger(n) && n>=0,value:object}),
    run(a=>a.link,(store,input,verify)=>store.work.save(input,verify)));
  app.post(root+'/fields',guard,validateBody({label:v=>typeof v==='string'}),
    run(a=>a.fields,(store,{label},verify)=>store.addField(label,verify)));
  app.post(root+'/cep',guard,validateBody({zip:v=>typeof v==='string' && /^\d{8}$/.test(v)}),
    run(a=>a.full && (a.create || a.edit),async(_store,{zip})=>({address:await lookupPostal(zip)})));
  app.post(root,guard,validateBody({id:v=>v===null || validId(v),
    revision:v=>Number.isSafeInteger(v) && v>=0 && v<Number.MAX_SAFE_INTEGER,value:object}),
    run((a,{id})=>id===null?a.create:a.edit,(store,input,verify)=>store.save(input,verify)));
}
