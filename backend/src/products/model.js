/* ERP COMPANY — FOODMANAGER
 * @file src/products/model.js
 * @module Products
 * @layer Domain
 * @description EN: Product and filling rules / PT: Regras de produtos e recheios
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-22
 * @modifiedBy Matheus Rodrigues
 * @version 0.4.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-22 | 0.4.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | FEAT | Independent extra domain / Domínio independente de acréscimos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
 */

import { randomUUID } from 'node:crypto';
import { HttpProblem } from '../core/http/problem.js';
import { normalize } from '../catalogs/model.js';

const check = condition => { if (!condition) throw new HttpProblem(422); };
export const validId = v => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
export const validRevision = v => Number.isSafeInteger(v) && v >= 0 && v < Number.MAX_SAFE_INTEGER;
export const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const exact = (value, fields) => check(object(value) && Object.keys(value).length === fields.length && fields.every(k => Object.hasOwn(value,k)));
function text(value, max, required = false) {
  check(typeof value === 'string' && value.length <= max && !/\p{Cc}/u.test(value));
  const result = value.trim().replace(/\s+/gu,' ');
  check(!required || result.length > 0);
  return result;
}
const kinds = ['prepared','beverage','other'];
const common = ['name','description','categoryId','subcategoryId','fillingId','kind','beverage'];
export const validPrice = v => Number.isSafeInteger(v) && v > 0;

// EN: Classify independently of category labels. PT: Classificar sem depender do nome da categoria.
export function validateReferences(state, value) {
  const {entries, fillings} = state;
  check(validId(value.categoryId) && (value.subcategoryId === null || validId(value.subcategoryId)) &&
    (value.fillingId === null || validId(value.fillingId)));
  const category = entries.find(e => e.id === value.categoryId && e.type === 'product_category');
  check(category?.active === true && !category.parentId);
  if (value.subcategoryId !== null) {
    const sub = entries.find(e => e.id === value.subcategoryId && e.type === 'product_category');
    check(sub?.active === true && sub.parentId === category.id);
  }
  if (value.fillingId !== null) check(value.kind === 'prepared' && fillings.some(f => f.id === value.fillingId && f.active === true));
}
function fields(state,value,create) {
  exact(value,[...common,...(create ? ['priceCents'] : [])]);
  check(kinds.includes(value.kind));
  validateReferences(state,value);
  let beverage = null;
  if (value.kind === 'beverage') {
    exact(value.beverage,['brand','flavor','volume']);
    beverage = {brand:text(value.beverage.brand,80,true),flavor:text(value.beverage.flavor,80,true),volume:text(value.beverage.volume,40,true)};
  } else check(value.beverage === null);
  const result = {name:text(value.name,120,true),description:text(value.description,500),categoryId:value.categoryId,
    subcategoryId:value.subcategoryId,fillingId:value.fillingId,kind:value.kind,beverage};
  if (create) { check(validPrice(value.priceCents)); result.priceCents=value.priceCents; }
  return result;
}
export function productRights(allow) {
  return { read:allow('product.read') === true, create:['product.create','product.initialPrice'].every(k => allow(k) === true),
    edit:allow('product.edit') === true, classify:allow('product.classify') === true,
    disable:allow('product.disable') === true, enable:allow('product.enable') === true,
    fillings:allow('product.filling') === true, price:allow('product.read')===true && allow('product.price')===true };
}
export function createProduct(state,value,code,id=randomUUID()) {
  check(validPrice(code) && validId(id));
  return {type:'product',id,code,...fields(state,value,true),saleUnit:'unit',active:true,availability:'pending'};
}
export function editProduct(state,old,value,rights) {
  check(old?.type === 'product');
  const next = fields(state,value,false);
  const detailsChanged = ['name','description'].some(k => next[k] !== old[k]) || JSON.stringify(next.beverage) !== JSON.stringify(old.beverage);
  const classificationChanged = ['categoryId','subcategoryId','fillingId','kind'].some(k => next[k] !== old[k]);
  if ((detailsChanged && !rights.edit) || (classificationChanged && !rights.classify)) throw new HttpProblem(403);
  if (!detailsChanged && !classificationChanged) throw new HttpProblem(409);
  return {...old,...next};
}
export function changeStatus(state,old,active) {
  check(old?.type === 'product' && typeof active === 'boolean');
  if (old.active === active) throw new HttpProblem(409);
  if (active) validateReferences(state,old);
  // EN: No sale authorization before 32.2. PT: Nenhuma autorização de venda antes de 32.2.
  return {...old,active,availability:'pending',availabilityAt:null};
}
export function prepareFilling(state,id,value) {
  exact(value,['name','active']);
  check(typeof value.active === 'boolean');
  const old = id === null ? null : state.fillings.find(f => f.id === id);
  if (id !== null && !old) throw new HttpProblem(404);
  check(old || value.active);
  const name = text(value.name,80,true);
  if (state.fillings.some(f => f.id !== id && normalize(f.name) === normalize(name))) throw new HttpProblem(409);
  if (old && !value.active && state.products.some(p => p.active === true && p.fillingId === old.id)) throw new HttpProblem(409);
  if (old && old.name === name && old.active === value.active) throw new HttpProblem(409);
  return {record:{type:'product_filling',id:id ?? randomUUID(),name,active:value.active},
    action:!old?'created':old.active===value.active?'edited':value.active?'enabled':'disabled'};
}
// EN: Generic category API must not invalidate active product references.
// PT: A API genérica de categorias não pode invalidar referências de produtos ativos.
export function protectCategory(products,change) {
  const {record}=change;
  if (record.type === 'product_category' && record.active === false && products.some(p => p.active === true &&
      (p.categoryId === record.id || p.subcategoryId === record.id))) throw new HttpProblem(409);
}

// EN: Extras are independent commercial records, not product categories or fillings.
// PT: Acréscimos são registros comerciais independentes, não categorias ou recheios.
export function extraRights(allow) {
  const read=['product.read','product.extra.read'].every(k=>allow(k)===true);
  return {read,create:read&&['product.extra.create','product.extra.initialPrice'].every(k=>allow(k)===true),
    edit:read&&allow('product.extra.edit')===true,disable:read&&allow('product.extra.disable')===true,
    enable:read&&allow('product.extra.enable')===true,price:read&&allow('product.extra.price')===true};
}
function extraFields(value,create) {
  exact(value,['name','description',...(create?['priceCents']:[])]);
  const result={name:text(value.name,120,true),description:text(value.description,500)};
  if(create){check(validPrice(value.priceCents));result.priceCents=value.priceCents;}
  return result;
}
export function createExtra(value,code,id=randomUUID()) {
  check(validPrice(code)&&validId(id));
  return {type:'product_extra',id,code,...extraFields(value,true),saleUnit:'unit',active:true,availability:'pending'};
}
export function editExtra(old,value) {
  check(old?.type==='product_extra');
  const next=extraFields(value,false);
  if(next.name===old.name&&next.description===old.description)throw new HttpProblem(409);
  return {...old,...next};
}
export function changeExtraStatus(old,active) {
  check(old?.type==='product_extra'&&typeof active==='boolean');
  if(old.active===active)throw new HttpProblem(409);
  return {...old,active,availability:'pending',availabilityAt:null};
}

// EN: One confirmed price change and optional cadastral edit, one immutable event.
// PT: Uma alteração confirmada de preço e edição cadastral opcional, um evento imutável.
export function prepareCommercialEdit(old,value,rights,editDetails){
  check(object(value));
  if(!Object.hasOwn(value,'priceChange'))return {record:editDetails(value),action:'edited'};
  const {priceChange,...details}=value;
  exact(priceChange,['previousCents','newCents']);
  check(validPrice(priceChange.previousCents)&&validPrice(priceChange.newCents));
  if(rights.price!==true)throw new HttpProblem(403);
  if(old.priceCents!==priceChange.previousCents||priceChange.newCents===old.priceCents)throw new HttpProblem(409);
  const record=Object.keys(details).length?editDetails(details):old;
  return {record:{...record,priceCents:priceChange.newCents},action:'priceChanged',priceChange:{previousCents:old.priceCents,newCents:priceChange.newCents}};
}

// EN: Operational permissions are independent of administration. PT: Direitos operacionais independem da administração.
export const availabilityStates=['pending','available','next','manual'];
export function menuRights(allow){
  const read=['menu.read','menu.availability.read'].every(k=>allow(k)===true);
  return {read,disable:read&&allow('product.availability.disable')===true,enable:read&&allow('product.availability.enable')===true,
    extraDisable:read&&allow('product.extra.availability.disable')===true,extraEnable:read&&allow('product.extra.availability.enable')===true};
}
export function prepareAvailability(old,destination,rights,at){
  check(['available','next','manual'].includes(destination)&&Number.isSafeInteger(at)&&at>0);
  if(!old||!old.active)throw new HttpProblem(404);
  if(!availabilityStates.includes(old.availability))throw new HttpProblem(503);
  const right=old.type==='product_extra'?(destination==='available'?'extraEnable':'extraDisable'):(destination==='available'?'enable':'disable');
  if(rights.read!==true||rights[right]!==true)throw new HttpProblem(403);
  if(old.availability===destination)throw new HttpProblem(409);
  return {record:{...old,availability:destination,availabilityAt:at},action:'availabilityChanged',availabilityChange:{previous:old.availability,next:destination}};
}
// EN: Pure future cashier contract; no public endpoint, timer or synthetic commercial shift.
// PT: Contrato puro para o Caixa futuro; sem rota pública, relógio ou turno comercial simulado.
export function eligibleNextShift(records,event,scope){
  check(object(event)&&validId(event.id)&&Number.isSafeInteger(event.openedAt)&&event.openedAt>0&&event.company===scope.company&&event.unit===scope.unit&&(event.labUnit??null)===(scope.labUnit??null));
  // EN: A trusted persisted opening timestamp must be reused for repeated IDs. PT: Repetições do ID conservam a abertura persistida.
  return records.filter(p=>p.active===true&&p.availability==='next'&&Number.isSafeInteger(p.availabilityAt)&&p.availabilityAt<event.openedAt).map(p=>p.id);
}
