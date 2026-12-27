/* ERP COMPANY — FOODMANAGER
 * @file tests/ordersQa.test.mjs
 * @module Pedidos
 * @layer Tests
 * @description EN: Orders presentation and lab transitions / PT: Apresentação e transições de pedidos no QA
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Orders UI model / Modelo visual dos pedidos
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {initialOrdersQa,ordersQaTransition,projectOrders} from '../src/features/orders/ordersQaModel.js'
import {isActive,metrics,selectOrders,waiting,nextAction} from '../src/features/orders/ordersView.js'
import {current,total} from '../src/features/pdv/previewModel.js'
const now=Date.UTC(2026,11,27,19),base=()=>initialOrdersQa('computer',now),act=(s,type,fields={})=>ordersQaTransition(s,{type,now,...fields})
test('36.1: active payment and preparation are independent',()=>{const rows=projectOrders(base());assert.deepEqual(metrics(rows),{active:6,prep:3,ready:2,unpaid:3});assert.equal(isActive(rows.find(o=>o.number===37)),true);assert.equal(isActive({...rows[0],settled:true}),false)})
test('36.1: indicators combine with modality, state and payment',()=>{const rows=projectOrders(base());const f={metric:'prep',mode:'salao',stage:'Aguardando preparo',payment:'Pago'};assert.deepEqual(selectOrders(rows,f,now).map(o=>o.number),[39]);assert.deepEqual(selectOrders(rows,{...f,metric:'ready'},now),[]);assert.equal(selectOrders(rows,{query:'#042'},now)[0].number,42)})
test('36.1: confirmation creates same order for PDV and center, draft preserved',()=>{let s=act(base(),'add',{productId:'qa-product-1'});s=act(s,'new');s=act(s,'add',{productId:'qa-product-1',qty:2});s=act(s,'select',{id:1});s=act(s,'confirm');const o=projectOrders(s).find(o=>o.number===43);assert.equal(o.stage,'Aguardando preparo');assert.equal(o.totalCents,1400);assert.equal(total(s.drafts.find(d=>d.id===2)),2800);assert.equal(current(s).lines.length,0)})
test('36.1: authorized next actions, direct ready, independent payment and history',()=>{let s=act(base(),'qa-stage',{id:39,stage:'Pronto'});assert.equal(nextAction(projectOrders(s).find(o=>o.number===39)).stage,'Concluído');s=act(s,'qa-stage',{id:39,stage:'Concluído'});assert.equal(selectOrders(projectOrders(s),{tab:'history'},now)[0].number,39);assert.equal(isActive(projectOrders(s).find(o=>o.number===37)),true);assert.strictEqual(act(s,'qa-stage',{id:40,stage:'Concluído'}),s)})
test('36.1: simulated edit retains identity, payment protection and drafts',()=>{const s=base();const draft=structuredClone(s.drafts);const o=s.orders.find(o=>o.id===42);const next=act(s,'qa-edit',{id:42,quantities:[2],reason:'QA'});assert.equal(next.orders.length,s.orders.length);assert.equal(next.orders.find(x=>x.id===42).lines[0].qty,2);assert.equal(next.orders.find(x=>x.id===42).lines[0].price,o.lines[0].price);assert.deepEqual(next.drafts,draft);assert.strictEqual(act(s,'qa-edit',{id:39,quantities:[2],reason:'QA'}),s);assert.strictEqual(act(s,'qa-edit',{id:42,quantities:[2],reason:''}),s)})
test('36.1: closed, offline, unauthorized and conflict scenarios cannot change orders',()=>{for(const value of ['closed','offline','expired','conflict']){const s=act(base(),'scenario',{value});assert.strictEqual(act(s,'qa-stage',{id:42,stage:'Pronto'}),s);assert.strictEqual(act(s,'qa-edit',{id:42,quantities:[2],reason:'QA'}),s)}const s=act(base(),'profile',{role:'attendant'});assert.equal(projectOrders(s).every(o=>o.totalCents===null&&!o.canEdit&&!o.canPay),true);assert.strictEqual(act(s,'qa-stage',{id:42,stage:'Pronto'}),s)})
test('36.1: 50 active orders, stable sequence and ordering',()=>{let s=base();for(let i=0;i<44;i++)s=act(s,'qa-arrival',{now:now+i*1000});const rows=projectOrders(s);assert.equal(rows.length,50);assert.equal(new Set(rows.map(o=>o.id)).size,50);assert.equal(selectOrders(rows,{sort:'new'},now+44000)[0].number,86);assert.equal(waiting(rows.find(o=>o.number===39),now),42)})
