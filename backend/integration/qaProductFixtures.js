/* ERP COMPANY — FOODMANAGER
 * @file integration/qaProductFixtures.js
 * @module QA
 * @layer Test
 * @description EN: Isolated persistent product samples / PT: Exemplos persistentes de produtos isolados
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-23
 * @version 0.4.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.4.0 | Matheus Rodrigues | TEST | Extra availability in combined lab / Disponibilidade de acréscimo no laboratório conjunto
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | TEST | Operational menu scenarios and fixtures / Cenários e exemplos do cardápio operacional
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | TEST | Isolated extra fixtures / Exemplos isolados de acréscimos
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

// EN: Seed extras only after the pristine 53-product fixture, using the same session and revision.
// PT: Semear acréscimos somente após os 53 produtos intactos, com a mesma sessão e revisão.
export async function seedQaExtras(api,scope){
  ensure(scope?.company==='alpha'&&/^lab_[a-f0-9]{24}$/.test(scope.unit)&&typeof scope.username==='string');
  const path=root+'/extras';
  async function verify(){const s=await api.get('/api/v1/auth/session');ensure(s.company===scope.company&&s.unit===scope.unit&&s.username===scope.username);}
  await verify();
  const products=await api.get(root);
  let view=await api.get(path);
  ensure(products.rights?.extraRead===true&&products.rows.length===53&&products.rows.every((p,i)=>p.code===i+1&&p.availability==='pending')&&view.revision===products.revision&&view.rows.length===0&&view.rights?.read===true&&view.rights?.create===true);
  for(const [i,name] of ['Queijo','Catupiry','Cheddar','Bacon'].entries()){
    await verify();
    view=await api.create(path,{revision:view.revision,value:{name:name+' QA',description:'Acréscimo fictício QA',priceCents:600}});
    ensure(view.rows.length===i+1&&view.rows[i].code===54+i&&view.rows[i].name===name+' QA'&&view.rows[i].availability==='pending'&&view.rows[i].priceCents===600&&view.rows[i].active===true);
  }
  return view.rows.length;
}

// EN: Prepare mixed availability exclusively in a fresh isolated catalog. PT: Preparar disponibilidades apenas no catálogo isolado recém-criado.
export async function seedQaMenu(api,scope,{includeExtraNext=false}={}){
  ensure(scope?.company==='alpha'&&/^lab_[a-f0-9]{24}$/.test(scope.unit)&&typeof scope.username==='string');
  const verify=async()=>{const s=await api.get('/api/v1/auth/session');ensure(s.company===scope.company&&s.unit===scope.unit&&s.username===scope.username);};
  const path=root+'/menu';await verify();let view=await api.get(path);
  ensure(view.rows.length===56&&view.rows.filter(r=>r.kind==='product').length===52&&view.rows.filter(r=>r.kind==='extra').length===4&&view.rows.every(r=>r.active===true&&r.availability==='pending')&&['read','enable','disable','extraEnable','extraDisable'].every(k=>view.rights?.[k]===true));
  for(const [i,row] of view.rows.entries()){
    if(i===2)continue;
    await verify();const availability=i===3||(includeExtraNext&&i===52)?'next':i===4?'manual':'available';
    view=await api.post(path+'/'+row.id+'/availability',{revision:view.revision,kind:row.kind,availability});
    ensure(view.rows.find(r=>r.id===row.id)?.availability===availability);
  }
  return view.rows.length;
}