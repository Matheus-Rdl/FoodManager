/* ERP COMPANY — FOODMANAGER
 * @file src/features/products/integratedModel.js
 * @module Products
 * @layer Domain
 * @description EN: Persistent product presentation and exact drafts / PT: Projeção e rascunhos de produtos persistentes
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-22
 * @version 0.4.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-22 | 0.4.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | FEAT | Extra drafts and validation / Rascunhos e validação de acréscimos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Integrated product model and rights / Modelo integrado de produtos e direitos
 */
import {parsePrice,filteredRows} from './productDisplay.js'
export const kinds=[['prepared','Preparado'],['beverage','Bebida'],['other','Outro']]
export function displayRows(snapshot){
  return snapshot.rows.map(p=>({...p,category:snapshot.categories.find(c=>c.id===p.categoryId)?.name??'Categoria não localizada',subcategory:snapshot.categories.find(c=>c.id===p.subcategoryId)?.name??'',filling:snapshot.fillings.find(f=>f.id===p.fillingId)?.name??'',brand:p.beverage?.brand??'',flavor:p.beverage?.flavor??'',volume:p.beverage?.volume??''}))
}
export function listProducts(rows,filters){
  return filteredRows(rows.filter(p=>(!filters.category||p.categoryId===filters.category)&&(!filters.filling||p.fillingId===filters.filling)&&(!filters.subcategory||p.subcategoryId===filters.subcategory)),{...filters,category:'',filling:''})
}
export function productDraft(record){
  return record?{name:record.name,description:record.description,categoryId:record.categoryId,subcategoryId:record.subcategoryId??'',fillingId:record.fillingId??'',kind:record.kind,brand:record.beverage?.brand??'',flavor:record.beverage?.flavor??'',volume:record.beverage?.volume??'',price:(record.priceCents/100).toFixed(2).replace('.',',')}:{name:'',description:'',categoryId:'',subcategoryId:'',fillingId:'',kind:'prepared',brand:'',flavor:'',volume:'',price:''}
}
const text=(value,max,required=false)=>{
  if(typeof value!=='string'||value.length>max||/\p{Cc}/u.test(value)||required&&!value.trim())throw new Error('Revise os campos de texto.')
  return value.trim().replace(/\s+/gu,' ')
}
export function productValue(d,snapshot,record){
  const rights=snapshot.rights
  if(record?!(rights.edit||rights.classify||rights.price===true):!rights.create)throw new Error('Operação não autorizada.')
  const original=record?productDraft(record):null
  if(original&&Object.keys(original).filter(k=>k!=='price').every(k=>d[k]===original[k])){
    const change=confirmedPrice(d,record,rights);
    if(change)return {priceChange:change};
  }
  if(!kinds.some(([k])=>k===d.kind))throw new Error('Tipo inválido.')
  if(!snapshot.categories.some(c=>c.id===d.categoryId&&!c.parentId&&c.active))throw new Error('Selecione uma categoria ativa.')
  if(d.subcategoryId&&!snapshot.categories.some(c=>c.id===d.subcategoryId&&c.parentId===d.categoryId&&c.active))throw new Error('Selecione uma subcategoria ativa da categoria.')
  if(d.fillingId&&(d.kind!=='prepared'||!snapshot.fillings.some(f=>f.id===d.fillingId&&f.active)))throw new Error('Selecione um recheio ativo.')
  const value={name:text(d.name,120,true),description:text(d.description,500),categoryId:d.categoryId,subcategoryId:d.subcategoryId||null,fillingId:d.fillingId||null,kind:d.kind,beverage:d.kind==='beverage'?{brand:text(d.brand,80,true),flavor:text(d.flavor,80,true),volume:text(d.volume,40,true)}:null}
  if(record){
    const details=['name','description','beverage'].some(k=>JSON.stringify(record[k])!==JSON.stringify(value[k]))
    const classification=['categoryId','subcategoryId','fillingId','kind'].some(k=>record[k]!==value[k])
    if(details&&!rights.edit||classification&&!rights.classify)throw new Error('Alteração não autorizada.')
    const change=confirmedPrice(d,record,rights)
    if(!details&&!classification){if(change)return {priceChange:change};throw new Error('Nenhuma alteração cadastral.')}
    if(change)value.priceChange=change
  }else{
    value.priceCents=parsePrice(d.price)
    if(value.priceCents===null)throw new Error('Informe preço positivo, com até duas casas decimais.')
  }
  return value
}

export function extraDraft(record){
  return record?{name:record.name,description:record.description,price:(record.priceCents/100).toFixed(2).replace('.',',')}:{name:'',description:'',price:''}
}
export function extraValue(d,snapshot,record){
  const rights=snapshot.rights
  if(rights.read!==true||(record?!(rights.edit===true||rights.price===true):rights.create!==true))throw new Error('Operação não autorizada.')
  const value={name:text(d.name,120,true),description:text(d.description,500)}
  if(record){
    const changed=value.name!==record.name||value.description!==record.description, change=confirmedPrice(d,record,rights)
    if(changed&&rights.edit!==true)throw new Error('Alteração não autorizada.')
    if(!changed){if(change)return {priceChange:change};throw new Error('Nenhuma alteração cadastral.')}
    if(change)value.priceChange=change
  }
  else{value.priceCents=parsePrice(d.price);if(value.priceCents===null)throw new Error('Informe preço positivo, com até duas casas decimais.')}
  return value
}

// EN: The server independently checks both prices and the catalog revision.
// PT: O servidor confere ambos os preços e a revisão do catálogo de forma independente.
function confirmedPrice(d,record,rights){
  if(rights.price!==true||d.price===(record.priceCents/100).toFixed(2).replace('.',','))return null
  const newCents=parsePrice(d.price)
  if(newCents===null)throw new Error('Informe preço positivo, com até duas casas decimais.')
  return newCents===record.priceCents?null:{previousCents:record.priceCents,newCents}
}

// EN: Explicit operational rights, not administrative rights. PT: Direitos operacionais explícitos, não administrativos.
export function menuDestinations(row,rights){
  if(row?.active!==true||rights?.read!==true)return []
  const extra=row.kind==='extra'
  return [...(rights[extra?'extraEnable':'enable']===true?['available']:[]),...(rights[extra?'extraDisable':'disable']===true?['next','manual']:[])].filter(v=>v!==row.availability)
}
export function menuTabs(pages){
  return [['products','products-admin'],['menu','products-menu'],['extras','products-extras']].filter(([,cap])=>pages.includes(cap)).map(([tab])=>tab)
}
