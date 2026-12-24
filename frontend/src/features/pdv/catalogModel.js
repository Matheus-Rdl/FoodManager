/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/catalogModel.js
 * @module Frontend
 * @layer Model
 * @description EN: Shared catalog projection and grouping / PT: Projeção e agrupamento compartilhados do catálogo
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Shared catalog projection and grouping / Projeção e agrupamento compartilhados do catálogo
 */
import {normalized,codeLabel} from '../products/productDisplay.js'
export const available=p=>!!p?.active&&p.availability==='available'
// EN: Operational classification uses the explicit kind, legacy fixture rows use the existing fallback.
// PT: Classificação operacional usa o tipo explícito; linhas antigas da prévia usam a alternativa existente.
export const detailOf=p=>(p.productKind===undefined?(p.category==='Bebidas'||!!p.brand):p.productKind==='beverage')?{kind:'brand',value:p.brand||''}:{kind:'filling',value:p.filling||''}
export function contextualFilter(rows){
  const kinds=new Set(rows.map(p=>detailOf(p).kind))
  return {label:kinds.size>1?'Marca / Recheio':kinds.has('brand')?'Marca':'Recheio',values:[...new Set(rows.map(p=>detailOf(p).value).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))}
}
export function filterProducts(products,{query='',category='',detail='',sort='name'}={}){const q=normalized(query);return products.filter(p=>p.active&&(!category||p.category===category)&&(!detail||detailOf(p).value===detail)&&(!q||normalized([p.name,codeLabel(p.code),p.category,p.subcategory,p.filling,p.brand,p.flavor,p.volume].join(' ')).includes(q))).sort((a,b)=>sort==='code'?a.code-b.code:a.name.localeCompare(b.name,'pt-BR')||a.code-b.code)}
// EN: Group filtered rows by registered category and primary filling/brand, without copying products or changing their codes.
// PT: Agrupa resultados por categoria cadastrada e recheio principal/marca, sem duplicar produtos ou alterar códigos.
export function groupProducts(rows, catalog=rows){
  const categoryOf=p=>p.category||''
  const detailKey=p=>{const {kind,value}=detailOf(p);return JSON.stringify([kind,value])}
  const ranks=new Map()
  for(const p of catalog){if(!p.active)continue;const key=JSON.stringify([categoryOf(p),detailKey(p)]);ranks.set(key,Math.min(ranks.get(key)??Infinity,p.code))}
  const categories=new Map()
  for(const p of rows){
    if(!p.active)continue
    const category=categoryOf(p),key=detailKey(p),{kind,value}=detailOf(p)
    if(!categories.has(category))categories.set(category,{key:category,label:category||'Sem categoria',details:new Map()})
    const group=categories.get(category)
    if(!group.details.has(key))group.details.set(key,{key,label:value||(kind==='brand'?'Sem marca informada':'Sem recheio informado'),rows:[],rank:ranks.get(JSON.stringify([category,key]))??p.code})
    group.details.get(key).rows.push(p)
  }
  const known=catalog.every(p=>p.productKind===undefined)?['Salgados','Doces','Bebidas']:[]
  const priority=key=>{const i=known.indexOf(key);return i===-1?known.length:i}
  const byName=(a,b)=>a.name.localeCompare(b.name,'pt-BR')||a.code-b.code
  return [...categories.values()].sort((a,b)=>priority(a.key)-priority(b.key)||a.label.localeCompare(b.label,'pt-BR')).map(g=>({key:g.key,label:g.label,details:[...g.details.values()].sort((a,b)=>a.rank-b.rank||a.label.localeCompare(b.label,'pt-BR')).map(({key,label,rows})=>({key,label,rows:rows.sort(byName)}))}))
}
