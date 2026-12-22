/* ERP COMPANY — FOODMANAGER
 * @file src/features/products/previewModel.js
 * @module Products
 * @layer Domain
 * @description EN: Isolated sample catalog and preview rules / PT: Catálogo fictício e regras da prévia
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Experimental
 * @scope QA only
 * @erpCore Specific
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Visual QA / Prévia visual
 */
// EN: In-memory fixture only; never connect this adapter to commercial APIs.
// PT: Dados exclusivamente em memória; nunca conectar este adaptador às APIs comerciais.
export const categories = ['Salgados', 'Doces', 'Bebidas']
export const fillings = ['Carne', 'Frango', 'Calabresa', 'Queijo', 'Palmito', 'Brócolis', 'Escarola', 'Atum', 'Chocolate', 'Doce de leite', 'Outros']
export const roles = {
  owner: { label: 'Proprietário', manage: true, history: true, availability: true },
  manager: { label: 'Gestor', manage: true, history: true, availability: true },
  supervisor: { label: 'Gerente', manage: false, history: true, availability: true },
  reception: { label: 'Recepção', manage: false, history: false, availability: true },
}
const menu = [
  ['Carne',14,'Carne'],['Carne com Queijo',14,'Carne'],['Carne com Ovo',14,'Carne'],['Carne com Catupiry',15,'Carne'],['Carne com Cheddar',15,'Carne'],['Carne com Ovo e Queijo',16,'Carne'],['Carne com Ovo e Catupiry',16,'Carne'],['Carne com Ovo e Cheddar',16,'Carne'],['Carne Seca com Queijo',25,'Carne'],['Carne Seca com Catupiry',25,'Carne'],
  ['Frango',14,'Frango'],['Frango com Catupiry',14,'Frango'],['Frango com Cheddar',14,'Frango'],['Frango com Queijo',14,'Frango'],['Frango Caipira',15,'Frango','Catupiry e milho'],['Frango com Bacon, Milho e Catupiry',16,'Frango'],['Frango com Bacon, Milho e Cheddar',16,'Frango'],['Frango com Bacon, Milho e Queijo',16,'Frango'],['Frango com Palmito e Queijo',19,'Frango'],['Corinthiano',19,'Frango','Frango, calabresa, bacon, catupiry e queijo'],['Palmerense',19,'Brócolis','Brócolis, calabresa, bacon, catupiry e queijo'],
  ['Calabresa',15,'Calabresa'],['Calabresa com Queijo',15,'Calabresa'],['Calabresa com Cheddar',16,'Calabresa'],['Calabresa com Catupiry',16,'Calabresa'],['Calabresa com Ovo e Cheddar',17,'Calabresa'],['Calabresa com Ovo e Catupiry',17,'Calabresa'],['Baiano',17,'Calabresa','Calabresa, ovo, cebola e pimenta'],['Francês',19,'Calabresa','Calabresa, presunto, tomate, bacon e queijo'],
  ['Queijo',14,'Queijo'],['2 Queijos',15,'Queijo'],['3 Queijos',17,'Queijo'],['4 Queijos',19,'Queijo'],
  ['Bauru',15,'Outros'],['Pizza',14,'Outros'],['Brócolis com Queijo',14,'Brócolis'],['Escarola com Queijo',14,'Escarola'],['Palmito',14,'Palmito'],['Palmito com Queijo',15,'Palmito'],['Palmito com Catupiry',16,'Palmito'],['Portuguesa',16,'Outros','Presunto, ovo, cebola, ervilha e queijo'],['Atum com Queijo',20,'Atum'],
]
const sweets = [['Chocolate',16,'Chocolate'],['Doce de Leite',16,'Doce de leite'],['Doce de Leite com Banana',17,'Doce de leite'],['Chocolate com Banana',17,'Chocolate'],['Romeu e Julieta',17,'Outros'],['Prestígio',17,'Chocolate'],['Chocolate com Morango',17,'Chocolate']]
// EN: Specific beverage brands/volumes below are illustrative, not a confirmed inventory.
// PT: Marcas e volumes específicos abaixo são ilustrativos, não estoque confirmado.
const drinks = [['Coca-Cola 1 L',13,'Coca-Cola','Original','1 L'],['Guaraná 1,5 L',14,'Guaraná Antarctica','Original','1,5 L'],['Coca-Cola Lata',7,'Coca-Cola','Original','350 ml'],['Suco Del Valle Uva',7,'Del Valle','Uva','Lata']]
const record = (code, name, price, category, extra = {}) => ({ id: 'qa-product-' + code, code, name, priceCents: price * 100, category, filling: '', description: '', brand: '', flavor: '', volume: '', active: true, availability: 'available', history: [], ...extra })
export function initialPreview() {
  const products = [...menu.map((p,i)=>record(i+1,p[0],p[1],'Salgados',{filling:p[2],description:p[3]||''})), ...sweets.map((p,i)=>record(menu.length+i+1,p[0],p[1],'Doces',{filling:p[2]})), ...drinks.map((p,i)=>record(menu.length+sweets.length+i+1,p[0],p[1],'Bebidas',{brand:p[2],flavor:p[3],volume:p[4]}))]
  // EN: Synthetic statuses exercise filtering and both restoration modes.
  // PT: Situações fictícias exercitam filtros e os dois modos de restauração.
  products[3].availability='next'; products[14].availability='manual'; products[45].active=false
  const extras = ['Queijo','Catupiry','Cheddar','Bacon'].map((name,i)=>record(products.length+i+1,name,6,'Acréscimos'))
  return { products, extras, nextCode: products.length+extras.length+1, shift: 1 }
}
export const codeLabel = code => String(code).padStart(2,'0')
export const money = cents => (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
export const normalized = v => String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim()
export function parsePrice(value) {
  const text=String(value).trim()
  if(!/^\d{1,7}(?:[,.]\d{1,2})?$/.test(text)) return null
  const [whole,decimal='']=text.replace(',','.').split('.')
  const cents=Number(whole)*100+Number(decimal.padEnd(2,'0'))
  return cents>0?cents:null
}
export function validateDraft(draft,kind) {
  const name=String(draft.name??'').trim(), priceCents=parsePrice(draft.price)
  if(!name||name.length>120) throw new Error('Informe um nome de até 120 caracteres.')
  if(priceCents===null) throw new Error('Informe um preço válido, maior que zero, com até duas casas decimais.')
  if(kind==='extras') return {name,priceCents,category:'Acréscimos',description:String(draft.description??'').trim().slice(0,500),filling:'',brand:'',flavor:'',volume:''}
  if(!categories.includes(draft.category)) throw new Error('Selecione uma categoria.')
  const drink=draft.category==='Bebidas'
  const details=Object.fromEntries(['brand','flavor','volume'].map(k=>[k,drink?String(draft[k]??'').trim().slice(0,80):'']))
  if(drink&&Object.values(details).some(v=>!v)) throw new Error('Informe marca, sabor e tamanho da bebida.')
  const filling=drink?'':String(draft.filling??'')
  if(filling&&!fillings.includes(filling)) throw new Error('Recheio inválido.')
  return {name,priceCents,category:draft.category,filling,description:String(draft.description??'').trim().slice(0,500),...details}
}
export function filteredRows(rows, { search='',category='',filling='',status='all',sort='code',ascending=true }={}) {
  const q=normalized(search)
  return rows.filter(p=>(!category||p.category===category)&&(!filling||p.filling===filling)&&(status==='all'||(status==='active'&&p.active)||(status==='inactive'&&!p.active)||(status==='available'&&p.active&&p.availability==='available')||(status==='unavailable'&&p.active&&p.availability!=='available'))&&(!q||normalized([codeLabel(p.code),p.name,p.filling,p.brand,p.flavor,p.volume].join(' ')).includes(q)))
    .sort((a,b)=>{const cmp=sort==='name'?a.name.localeCompare(b.name,'pt-BR'):sort==='price'?a.priceCents-b.priceCents:a.code-b.code;return (ascending?1:-1)*cmp||a.code-b.code})
}
export function applyPreview(state,action,role='owner') {
  const access=roles[role]; if(!access) throw new Error('Perfil de simulação inválido.')
  if(action.type==='shift') {
    if(!access.manage) throw new Error('Ação não autorizada na simulação.')
    const restore=p=>p.active&&p.availability==='next'?{...p,availability:'available'}:p
    return {...state,shift:state.shift+1,products:state.products.map(restore),extras:state.extras.map(restore)}
  }
  const kind=action.kind==='extras'?'extras':'products', rows=state[kind]
  if(action.type==='create'||action.type==='edit') {
    if(!access.manage) throw new Error('Ação não autorizada na simulação.')
    const fields=validateDraft(action.draft,kind)
    if(action.type==='create') return {...state,nextCode:state.nextCode+1,[kind]:[...rows,{id:'qa-product-'+state.nextCode,code:state.nextCode,active:true,availability:'available',history:[],...fields}]}
    const old=rows.find(p=>p.id===action.id); if(!old) throw new Error('Registro não encontrado.')
    const changed=old.priceCents!==fields.priceCents
    if(changed&&!action.confirmPrice) throw new Error('Confirme a alteração do preço.')
    const history=changed?[{from:old.priceCents,to:fields.priceCents,at:action.at||new Date().toISOString(),operator:access.label},...old.history]:old.history
    return {...state,[kind]:rows.map(p=>p.id===old.id?{...p,...fields,history}:p)}
  }
  const old=rows.find(p=>p.id===action.id); if(!old) throw new Error('Registro não encontrado.')
  if(action.type==='status') {
    if(!access.manage) throw new Error('Ação não autorizada na simulação.')
    return {...state,[kind]:rows.map(p=>p.id===old.id?{...p,active:!p.active,availability:!p.active?'manual':p.availability}:p)}
  }
  if(action.type==='availability') {
    if(!access.availability||!old.active||(kind==='extras'&&!access.manage)) throw new Error('Ação não autorizada na simulação.')
    if(!['available','next','manual'].includes(action.value)) throw new Error('Disponibilidade inválida.')
    return {...state,[kind]:rows.map(p=>p.id===old.id?{...p,availability:action.value}:p)}
  }
  throw new Error('Operação não reconhecida.')
}
