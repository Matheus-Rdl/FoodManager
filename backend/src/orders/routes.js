/* ERP COMPANY — FOODMANAGER
 * @file src/orders/routes.js
 * @module Orders
 * @layer HTTP
 * @description EN: Lab-only authenticated order API / PT: API autenticada de Pedidos restrita ao laboratório
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.5
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.5 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.4 | Matheus Rodrigues | FEAT | Manual print intent backend / Backend de solicitações manuais de impressão
 * @history 2026-12-27 | 0.1.3 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | FEAT | Financial backend and targeted QA / Backend financeiro e QA direcionado
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Accept optional validated general note / Aceitar observação geral opcional validada
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Lab-only authenticated order API / API autenticada de Pedidos restrita ao laboratório
 */
import {HttpProblem} from '../core/http/problem.js';
import {validateBody,sendData} from '../core/http/contract.js';
import {cashStore} from '../cash/repository.js';
import {id,revision} from '../pdv/model.js';
import {text,orderNote} from './model.js';
import {orderStore} from './repository.js';
import {createOrderService} from './service.js';
import {createPaymentService} from '../payments/service.js';
import {catalogStore} from '../catalogs/repository.js';
import {createManualPrintService,manualRules,recoveryRules} from '../printing/manualService.js';
import {printQueueStore} from '../printing/queueRepository.js';
import {menuStore} from '../products/repository.js';
export function mountOrders(app,{auth,connections,guard,handle,readToken,pdv}){
  const service=createOrderService({pdv,readCash:ctx=>cashStore(connections,ctx).load(),storeFor:ctx=>orderStore(connections,ctx)});
  const payments=createPaymentService({readCash:ctx=>cashStore(connections,ctx).load(),storeFor:ctx=>orderStore(connections,ctx),readMenu:(ctx,verify)=>menuStore(connections,ctx).view(verify),readConfig:async ctx=>{
    const [methods,terminals]=await Promise.all(['payments','terminals'].map(kind=>catalogStore(connections,ctx,kind).load(undefined,{level:'majority'})));
    return {methods:methods.entries,terminals:terminals.entries,revisions:[methods.revision,terminals.revision]};
  }});
  const manual=createManualPrintService({readCash:ctx=>cashStore(connections,ctx).load(),storeFor:ctx=>orderStore(connections,ctx),jobsFor:ctx=>printQueueStore(connections,ctx)});
  const root='/api/v1/orders';
  const run=(fn,status=200)=>handle(async(req,res)=>{
    if(req.method==='GET'&&req.body!==undefined)throw new HttpProblem(400);
    let context;const verify=async()=>{context=await auth.pdvContext(readToken(req,res),res.locals.device);return context;};
    try{sendData(res,await fn(verify,req,res.locals.input),status);}
    catch(error){if(error instanceof HttpProblem&&error.status===403&&context)await context.trail.record('access.denied',{actor:context.actor,deviceId:context.deviceId});throw error;}
  });
  const confirmationRules={workspaceId:id,draftId:id,expectedRevision:revision,operationId:id,customerName:text};
  const confirmLegacy=validateBody(confirmationRules),confirmWithNote=validateBody({...confirmationRules,note:orderNote});
  app.post(root+'/confirm',guard,(req,res,next)=>(req.body&&Object.hasOwn(req.body,'note')?confirmWithNote:confirmLegacy)(req,res,next),run((verify,req,input)=>service.confirm(verify,input),201));
  app.get(root+'/confirmation/:draftId',guard,run((verify,req)=>service.receipt(verify,req.params.draftId)));
  app.get(root+'/current/:after',guard,run((verify,req)=>{if(!/^(0|[1-9]\d{0,15})$/.test(req.params.after))throw new HttpProblem(422);return service.list(verify,Number(req.params.after));}));
  app.get(root+'/:orderId',guard,run((verify,req)=>service.detail(verify,req.params.orderId)));
  app.get(root+'/:orderId/printing',guard,run((verify,req)=>manual.list(verify,req.params.orderId)));
  app.post(root+'/:orderId/printing',guard,validateBody(manualRules),run((verify,req,input)=>manual.request(verify,req.params.orderId,input)));
  app.post(root+'/:orderId/printing/recovery',guard,validateBody(recoveryRules),run((verify,req,input)=>manual.recover(verify,req.params.orderId,input)));
  app.get(root+'/:orderId/financial',guard,run((verify,req)=>payments.detail(verify,req.params.orderId)));
  app.get(root+'/:orderId/payment-options',guard,run((verify,req)=>payments.options(verify,req.params.orderId)));
  app.post(root+'/:orderId/financial',guard,validateBody({operationId:id,expectedRevision:revision,action:v=>typeof v==='string'&&v.length<=32,input:v=>v!==null&&typeof v==='object'&&!Array.isArray(v)}),run((verify,req,input)=>payments.command(verify,req.params.orderId,input)));
  app.post(root+'/:orderId/financial/preview',guard,validateBody({operationId:id,expectedRevision:revision,action:v=>v==='edit',input:v=>v!==null&&typeof v==='object'&&!Array.isArray(v)}),run((verify,req,input)=>payments.previewEdit(verify,req.params.orderId,input)));
  app.post(root+'/:orderId/commands',guard,validateBody({operationId:id,expectedRevision:revision,action:v=>['start','ready','complete'].includes(v)}),run((verify,req,input)=>service.command(verify,req.params.orderId,input)));
}
