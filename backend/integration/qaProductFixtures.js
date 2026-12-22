/* ERP COMPANY — FOODMANAGER
 * @file integration/qaProductFixtures.js
 * @module QA
 * @layer Test
 * @description EN: Isolated persistent product samples / PT: Exemplos persistentes de produtos isolados
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Persistent isolated product samples / Exemplos persistentes de produtos isolados
 */
import {initialPreview,categories,fillings} from '../../frontend/src/features/products/previewModel.js';
const root='/api/v1/products',catalog='/api/v1/catalogs';
const ensure=(ok)=>{if(!ok)throw new Error('Escopo ou catálogo de teste inválido.');};
// EN: Use only authenticated API and a fresh synthetic unit. PT: Usar somente API autenticada e unidade sintética nova.
export async function seedQaProducts(api,scope){
  ensure(scope?.company==='alpha'&&/^lab_[a-f0-9]{24}$/.test(scope.unit)&&typeof scope.username==='string');
  async function verify(){const s=await api.get('/api/v1/auth/session');ensure(s.company===scope.company&&s.unit===scope.unit&&s.username===scope.username);}
  await verify();
  let view=await api.get(root);
  ensure(view.rights?.create===true&&view.rights?.fillings===true&&view.rights?.disable===true&&view.rows.length===0&&view.categories.length===0&&view.fillings.length===0);
  for(const [i,name] of categories.entries()){
    await verify();
    const before=await api.get(catalog);
    await api.post(catalog,{id:null,type:'product_category',revision:before.revision,value:{name,description:'Categoria fictícia QA',active:true,color:'#013E34',position:i+1,parentId:'',expenseId:''}});
  }
  view=await api.get(root);
  for(const name of fillings){await verify();view=await api.post(root+'/fillings',{revision:view.revision,id:null,value:{name,active:true}});}
  const {products}=initialPreview();
  for(const p of products){
    await verify();
    const category=view.categories.find(c=>c.name===p.category),filling=view.fillings.find(f=>f.name===p.filling);
    ensure(category?.active===true&&(!p.filling||filling?.active===true));
    view=await api.create(root,{revision:view.revision,value:{name:p.name+' QA',description:p.description,kind:p.category==='Bebidas'?'beverage':'prepared',categoryId:category.id,subcategoryId:null,fillingId:filling?.id??null,beverage:p.category==='Bebidas'?{brand:p.brand,flavor:p.flavor,volume:p.volume}:null,priceCents:p.priceCents}});
    if(!p.active){await verify();const row=view.rows.find(r=>r.name===p.name+' QA');ensure(row?.active===true);view=await api.post(root+'/'+row.id+'/status',{revision:view.revision,active:false});}
  }
  ensure(view.rows.length===products.length&&view.rows.every(p=>p.availability==='pending'));
  return view.rows.length;
}
