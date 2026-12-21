/* ERP COMPANY — FOODMANAGER
 * @file src/people/routes.js
 * @module People
 * @layer HTTP
 * @description EN: People directory and personal records / PT: Cadastro e consulta de pessoas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FIX | Restrict commercial history / Restringir histórico comercial
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Individual history / Histórico individual
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Technical reset boundary / Limite da redefinição técnica
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Account lifecycle routes and validation / Rotas e validação do ciclo de vida das contas
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FEAT | Account management routes / Rotas de gerenciamento de contas
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import { HttpProblem } from '../core/http/problem.js';
import { sendData, validateBody } from '../core/http/contract.js';
import { lookupPostal } from '../settings/postal.js';
import { accountBinding } from '../catalogs/jobRights.js';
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
  app.post(root+'/history',guard,validateBody({id:validId,actor:v=>v===null || typeof v==='string',from:v=>v===null || Number.isSafeInteger(v),to:v=>v===null || Number.isSafeInteger(v),type:v=>typeof v==='string',cursor:v=>v===null || object(v),export:v=>typeof v==='boolean'}),
    run(()=>false,(store,input)=>store.history(input)));
  // EN: Retain internal history, but never expose it to commercial clients.
  // PT: Preservar histórico interno sem expô-lo a clientes comerciais.
  app.post(root+'/work',guard,validateBody({id:validId}),run(a=>a.read,async(store,{id})=>({...await store.work.view(id),history:[]})));
  app.post(root+'/source',guard,validateBody({code:n=>Number.isSafeInteger(n) && n>0}),
    run(a=>a.full && a.link,(store,{code})=>store.work.source(code)));
  app.post(root+'/assign',guard,validateBody({id:validId,revision:n=>Number.isSafeInteger(n) && n>=0,value:object}),
    run(a=>a.link,(store,input,verify)=>store.work.save(input,verify)));

  app.post(root+'/lifecycle',guard,validateBody({id:validId,revision:n=>Number.isSafeInteger(n) && n>=0 && n<Number.MAX_SAFE_INTEGER,command:object}),
    run(a=>a.read && a.link && a.edit,(store,input,verify)=>store.work.changeLifecycle(input,verify)));

  // EN: Account status is restricted to authorized management.
  // PT: A situação da conta é restrita à gestão autorizada.
  app.post(root+'/account',guard,validateBody({id:validId}),
    run(a=>a.manageAccount===true,async(store,{id})=>store.accountStatus(id)));

  // EN: Resolve account permissions from all selected jobs on the server.
  // PT: Resolver as permissões da conta pelas funções selecionadas no servidor.
  app.post(root+'/account/create',guard,validateBody({id:validId,
    username:v=>typeof v==='string' && /^[a-z0-9][a-z0-9._-]{2,127}$/.test(v.trim().toLowerCase())}),
    handle(async(req,res)=>{
      const token=readToken(req,res);
      const device=res.locals.device;
      const input=res.locals.input;
      // EN: Never cache account creation responses.
      // PT: Nunca armazenar respostas de criação de contas em cache.
      res.setHeader('Cache-Control','no-store');
      async function resolveBinding(ctx,id) {
        if (rights(ctx).manageAccount!==true) throw new HttpProblem(403);
        const store=await peopleStore(connections,ctx);
        const job=await store.accountJob(id);
        if (job.id!==id || job.company!==ctx.company || job.unit!==ctx.unit) throw new HttpProblem(403);
        return accountBinding(job.jobs,ctx);
      }
      const data=await auth.createAccount(token,device,input,resolveBinding);
      sendData(res,data);
    }));

  // EN: Validate account lifecycle operations against the current person and unit.
  // PT: Validar operações do ciclo da conta conforme a pessoa e a unidade atuais.
  app.post(root+'/account/manage',guard,validateBody({id:validId,
    action:v=>typeof v==='string' &&
      ['suspend','reactivate','resetPassword','revokeSessions','terminate'].includes(v)}),
    handle(async(req,res)=>{
      const token=readToken(req,res);
      const device=res.locals.device;
      const input=res.locals.input;
      // EN: Never cache account management; password resets remain technical-only.
      // PT: Não armazenar gestão de contas em cache; redefinição permanece exclusiva do técnico.
      res.setHeader('Cache-Control','no-store');
      async function resolveTarget(ctx,id,action) {
        if (rights(ctx).manageAccount!==true) throw new HttpProblem(403);
        const store=await peopleStore(connections,ctx);
        const target=await store.accountTarget(id,action);
        if (!target || target.id!==id || target.company!==ctx.company || target.unit!==ctx.unit ||
            typeof target.username!=='string' || !target.username ||
            target.action!==action) throw new HttpProblem(403);
        return target;
      }
      // EN: The authentication service revalidates the trusted target before each write.
      // PT: O serviço de autenticação revalida o vínculo confiável antes de cada gravação.
      const data=await auth.manageAccount(token,device,input,resolveTarget);
      sendData(res,data);
    }));

  app.post(root+'/fields',guard,validateBody({label:v=>typeof v==='string'}),
    run(a=>a.fields,(store,{label},verify)=>store.addField(label,verify)));
  app.post(root+'/cep',guard,validateBody({zip:v=>typeof v==='string' && /^\d{8}$/.test(v)}),
    run(a=>a.full && (a.create || a.edit),async(_store,{zip})=>({address:await lookupPostal(zip)})));
  app.post(root,guard,validateBody({id:v=>v===null || validId(v),
    revision:v=>Number.isSafeInteger(v) && v>=0 && v<Number.MAX_SAFE_INTEGER,value:object}),
    run((a,{id})=>id===null?a.create:a.edit,(store,input,verify)=>store.save(input,verify)));
}