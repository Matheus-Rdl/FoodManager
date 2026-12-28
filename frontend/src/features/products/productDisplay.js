/* ERP COMPANY — FOODMANAGER
 * @file src/features/products/productDisplay.js
 * @module Products
 * @layer UI
 * @description EN: Shared display helpers / PT: Auxiliares de apresentação
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.2.1 | Matheus Rodrigues | FEAT | Shared cent parsing / Conversão de centavos compartilhada
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Shared product formatting and filters / Formatação e filtros compartilhados de produtos
 */
export const codeLabel = code => String(code).padStart(2,'0')
export const money = cents => (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
export const normalized = v => String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim()
export function parseCents(value) {
  const text=String(value).trim()
  if(!/^\d{1,7}(?:[,.]\d{1,2})?$/.test(text)) return null
  const [whole,decimal='']=text.replace(',','.').split('.')
  const cents=Number(whole)*100+Number(decimal.padEnd(2,'0'))
  return cents
}
export function parsePrice(value) { const cents=parseCents(value); return cents>0?cents:null }
export function filteredRows(rows, { search='',category='',filling='',status='all',sort='code',ascending=true }={}) {
  const q=normalized(search)
  return rows.filter(p=>(!category||p.category===category)&&(!filling||p.filling===filling)&&(status==='all'||(status==='active'&&p.active)||(status==='inactive'&&!p.active)||(status==='available'&&p.active&&p.availability==='available')||(status==='unavailable'&&p.active&&p.availability!=='available'))&&(!q||normalized([codeLabel(p.code),p.name,p.filling,p.brand,p.flavor,p.volume].join(' ')).includes(q)))
    .sort((a,b)=>{const cmp=sort==='name'?a.name.localeCompare(b.name,'pt-BR'):sort==='price'?a.priceCents-b.priceCents:a.code-b.code;return (ascending?1:-1)*cmp||a.code-b.code})
}
export const statusText=p=>!p.active?'Inativo':p.availability==='available'?'Disponível':p.availability==='next'?'Até próximo expediente':p.availability==='manual'?'Até liberação manual':'Aguardando liberação'
