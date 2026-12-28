/* ERP COMPANY — FOODMANAGER
 * @file tests/printing.test.js
 * @module Printing
 * @layer Test
 * @description EN: Template byte and boundary tests / PT: Testes de bytes e limites dos modelos
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.5
 * @status Development
 * @scope MVP — stage 38, isolated templates
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.5 | Matheus Rodrigues | FIX | Kitchen typography and customer byte regression / Tipografia e regressão dos bytes do cliente
 * @history 2026-12-28 | 0.1.4 | Matheus Rodrigues | FIX | Enlarged raster geometry checks / Testes de geometria raster ampliada
 * @history 2026-12-28 | 0.1.3 | Matheus Rodrigues | FIX | Modality and 46-column tests / Testes de modalidade e 46 colunas
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | FIX | Full printable width / Largura imprimível completa
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FIX | Width and emphasis checks / Verificação de largura e negrito
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Template byte and boundary tests / Testes de bytes e limites dos modelos
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {renderReceipt} from '../src/printing/escpos.js';
import {sampleFor} from '../integration/printingFixtures.js';
const has=(b,s)=>b.includes(Buffer.from(s,'ascii'));
for(const mode of ['dineIn','takeaway','delivery'])for(const via of ['kitchen','customer'])test(`${mode} ${via}: header, cut, confidentiality, layout`,()=>{
 const b=renderReceipt(sampleFor(mode),{via});assert.deepEqual([...b.subarray(0,5)],[27,64,27,116,2]);assert.deepEqual([...b.subarray(-3)],[29,86,1]);assert.ok(has(b,'#027'));assert.ok(has(b,'TESTE - SEM VALOR COMERCIAL'));
 assert.equal(has(b,'PASTEL DE CARNE (001)'),via==='kitchen');assert.equal(has(b,'24,00'),via==='customer');assert.equal(has(b,'6,00'),via==='customer');assert.equal(has(b,mode==='delivery'?'53,00':'48,00'),via==='customer');assert.equal(has(b,'PAGO'),false);assert.ok(b.includes(Buffer.from([29,118,48,0,69,0,160,0])));assert.equal(b.includes(Buffer.from([29,66,1])),false);assert.equal(has(b,'Rua Exemplo'),mode==='delivery'&&via==='customer');assert.ok(b.includes(Buffer.from([0x49,0x52,0x4d,0xc7,0x4f,0x53]))); // IRMÃOS, CP850
});
for(const via of ['kitchen','customer'])for(const event of ['change','cancel','reprint'])test(`${via} ${event}`,()=>{const b=renderReceipt(sampleFor('dineIn'),{via,event,reason:'Teste QA',changes:[{action:'add',qty:1,name:'Pastel de queijo'}]});assert.ok(has(b,'Motivo: Teste QA'));if(event!=='reprint')assert.equal(has(b,'PASTEL DE CARNE'),false);if(event==='change')assert.ok(has(b,'ADICIONAR:'));if(event==='cancel')assert.ok(has(b,'PEDIDO CANCELADO'));if(event==='reprint')assert.ok(has(b,'REIMPRESS'));});
test('reject invalid input and injected commands',()=>{for(const bad of ['x\x1b@','x\n','😀'])assert.throws(()=>renderReceipt({...sampleFor('dineIn'),businessName:bad},{via:'customer'}));assert.throws(()=>renderReceipt({...sampleFor('dineIn'),totalCents:1},{via:'customer'}));assert.throws(()=>renderReceipt(sampleFor('dineIn'),{via:'customer',event:'change'}));assert.throws(()=>renderReceipt({...sampleFor('delivery'),address:''},{via:'customer'}));});
test('long names wrap, all bytes deterministic, source unchanged',()=>{const s=sampleFor('dineIn');s.lines[0].name='A'.repeat(100);const before=JSON.stringify(s);const a=renderReceipt(s,{via:'customer'});assert.deepEqual(a,renderReceipt(s,{via:'customer'}));assert.equal(JSON.stringify(s),before);assert.ok(has(a,'A'.repeat(46)));});

for(const via of ['kitchen','customer'])test(`${via}: wider rules and reinforced emphasis`,()=>{for(const mode of ['dineIn','takeaway','delivery'])for(const event of ['original','change','cancel','reprint']){const b=renderReceipt(sampleFor(mode),{via,event,reason:'Teste QA',changes:[{action:'add',qty:1,name:'Pastel de queijo'}]});assert.ok(b.includes(Buffer.from('-'.repeat(46)+'\n')));assert.ok(b.includes(Buffer.from([27,71,1])));assert.ok(b.includes(Buffer.from([27,71,0])));assert.equal(b.includes(Buffer.from('-'.repeat(47))),false);}});
test('customer prices align at column 46',()=>{const b=renderReceipt(sampleFor('dineIn'),{via:'customer'});const rows=b.toString('latin1').split('\n');for(const v of ['24,00','12,00'])assert.ok(rows.some(row=>row.endsWith(v)&&row.length===46));});

// EN: Font A, zero extra spacing, and complete rules without a 47th column. PT: Fonte A, sem espaçamento extra e divisórias sem 47ª coluna.
test('explicit font A and zero extra spacing; approved printable width',()=>{
 for(const mode of ['dineIn','takeaway','delivery'])for(const via of ['kitchen','customer'])for(const event of ['original','change','cancel','reprint']){
  const b=renderReceipt(sampleFor(mode),{via,event,reason:'Teste QA',changes:[{action:'add',qty:1,name:'Pastel de queijo'}]});
  assert.ok(b.includes(Buffer.from([27,77,0,27,32,0,27,69,1,27,71,1])));
  const rules=b.toString('latin1').match(/-{32,}/g)||[];
  assert.equal(rules.length,['original','reprint'].includes(event)?2:1);
  assert.ok(rules.every(r=>r.length===46));
 }
});

// EN: All modalities, vias and events share a bounded raster. PT: Modalidades, vias e eventos compartilham raster limitado.
const prefix=Buffer.from([29,118,48,0,69,0,160,0]);
function raster(mode,via,event){
 const b=renderReceipt(sampleFor(mode),{via,event,reason:'Teste QA',changes:[{action:'add',qty:1,name:'Pastel de queijo'}]});
 const i=b.indexOf(prefix),end=i+8+69*160;assert.ok(i>=0);assert.equal(b.indexOf(prefix,end),-1);assert.ok(end<b.length);assert.equal(b[end],0x32);
 const data=b.subarray(i+8,end);return (x,y)=>(data[y*69+(x>>3)]>>(7-(x&7)))&1;
}
for(const mode of ['dineIn','takeaway','delivery'])test(`${mode}: 552 x 160 dots, white outer margins, both vias and all events`,()=>{
 for(const via of ['kitchen','customer'])for(const event of ['original','change','cancel','reprint']){
  const pixel=raster(mode,via,event);let ink=0;
  for(let y=0;y<160;y++)for(let x=0;x<552;x++){const v=pixel(x,y);if(y<16||y>=144)assert.equal(v,0);ink+=v;}
  assert.ok(ink>100);
  if(mode==='delivery'){for(let y=16;y<144;y++)for(let x=0;x<552;x++){if(y<40||y>=120||x<180||x>=372)assert.equal(pixel(x,y),1);}let white=0;for(let y=40;y<120;y++)for(let x=180;x<372;x++)white+=1-pixel(x,y);assert.ok(white>100);}
  else {for(let y=16;y<32;y++)for(let x=0;x<552;x++)assert.equal(pixel(x,y),0);for(let y=128;y<144;y++)for(let x=0;x<552;x++)assert.equal(pixel(x,y),0);}
 }
});
test('takeaway: 96-dot bags, same artwork on both sides and enlarged central label',()=>{
 const pixel=raster('takeaway','kitchen','original');let bags=0,letters=0;
 for(let y=32;y<128;y++)for(let x=0;x<96;x++){assert.equal(pixel(60+x,y),pixel(396+x,y));bags+=pixel(60+x,y);}
 for(let y=40;y<120;y++)for(let x=192;x<360;x++)letters+=pixel(x,y);
 assert.ok(bags>400&&letters>400);
});

// EN: Golden digests captured from 0.1.4, before the kitchen-only change. PT: Hashes da 0.1.4, antes do ajuste exclusivo da produção.
const customerGolden={"dineIn:original":"8318b046ebbb2f9e5e05672ec1139484c22696feeab4182fae6bf462da6c6179","dineIn:change":"89cfa5617658f907c69b697ce40717558f28db26deaca39de27b068b8fba7e53","dineIn:cancel":"62da63e30818dde2a23f2cea6c0e44324ae69e40b5c131aeb10638f511d9c88c","dineIn:reprint":"0ef0231114737d0095d5df7062b9e52b3b49f09ab4835444564ed90c4169db76","takeaway:original":"a773ba3632afeacaa581a1bc6a647dcb5874170ca28e353be69a2da5154d72c1","takeaway:change":"bc6223ab8595cb4faa54b5b93f9dad8703f8f4ecbe49c718a43ea7c5c5eaf3df","takeaway:cancel":"c4bbedd6bfb75e0209f57f3df3b6422de47c1f42fbe9d127c9c32cd7bebc7800","takeaway:reprint":"62d86cd2b6745916a10f574744c2d4717182fcbab3be7d73a5fa8a892b5bf219","delivery:original":"a9e6a4e44bb22ac826b27fbf23d2101360164f5bda03673f9a9522db03e438d1","delivery:change":"35e903086e5ccf17b620ef13a2c21911173565da5195a80a7e3cc0e310ca9f17","delivery:cancel":"701fea28a695308a123bcee0ddbcc7dcc0252e22c5d1f11edce7d426195aff2d","delivery:reprint":"8d1e63450f40ad61126e3c7ff5110e599297b2327daf1e148172282ed5717eb3"};
for(const [key,expected] of Object.entries(customerGolden))test(`41.4 layout • customer bytes unchanged ${key}`,()=>{const [mode,event]=key.split(':');const b=renderReceipt(sampleFor(mode),{via:'customer',event,reason:'Teste QA',changes:[{action:'add',qty:1,name:'Pastel de queijo'}]});assert.equal(createHash('sha256').update(b).digest('hex'),expected);});
// EN: Inspect only text after first rule, never bitmap bytes. PT: Inspeciona somente texto após primeira divisória, nunca o bitmap.
const ruleBytes=Buffer.from('-'.repeat(46)+'\n');
function operational(b){const i=b.indexOf(ruleBytes);assert.ok(i>=0);const body=b.subarray(i+ruleBytes.length);assert.deepEqual([...body.subarray(0,3)],[29,33,1]);return body;}
test('41.4 layout • kitchen original and reprint pad codes; preserve notes and elongated footer',()=>{for(const event of ['original','reprint']){const s=sampleFor('dineIn');s.lines[0].code=7;s.lines[1].code='049';s.lines[2].code=50;s.note='Sem gelo';const prior=structuredClone(s);const b=operational(renderReceipt(s,{via:'kitchen',event,reason:'Teste QA'}));assert.ok(has(b,'PASTEL DE CARNE (007)'));assert.ok(has(b,'PASTEL DE QUEIJO (049)'));assert.ok(has(b,'REFRIGERANTE (050)'));assert.ok(has(b,'Obs.: Sem cebola'));assert.ok(has(b,'Obs. pedido: Sem gelo'));assert.ok(b.includes(Buffer.concat([Buffer.from([29,33,0]),ruleBytes,Buffer.from([29,33,1])])));assert.ok(has(b,'3 preparado(s) / 1 bebida(s)'));assert.deepEqual(s,prior);}});
test('41.4 layout • kitchen add/remove/adjust and cancel use elongated body, real notes retained',()=>{const s=sampleFor('dineIn');const changes=[{action:'add',qty:1,name:'Bauru',code:34,note:'Sem cebola'},{action:'remove',qty:2,name:'Pastel',code:'007'},{action:'adjust',qty:1,name:'OBSERVAÇÃO DO PEDIDO',note:'Sem gelo'}];const b=operational(renderReceipt(s,{via:'kitchen',event:'change',reason:'Teste QA',changes}));assert.ok(has(b,'BAURU (034)'));assert.ok(has(b,'PASTEL (007)'));assert.ok(has(b,'Obs.: Sem cebola'));assert.ok(has(b,'Obs.: Sem gelo'));assert.ok(!has(b,'(undefined)'));assert.ok(!has(b,'Obs.: C'));assert.ok(has(b,'CONFERIR COM A RECEP'));assert.equal(b.indexOf(Buffer.from([29,33,0])),b.length-15);const cancel=operational(renderReceipt(s,{via:'kitchen',event:'cancel',reason:'Teste QA'}));assert.ok(has(cancel,'PEDIDO CANCELADO'));assert.ok(has(cancel,'CONFERIR COM A RECEP'));assert.equal(cancel.indexOf(Buffer.from([29,33,0])),cancel.length-15);});
test('41.4 layout • long names wrap at 46; codes above 999 not truncated; reject controls',()=>{const s=sampleFor('dineIn');s.lines[0].name='A'.repeat(100);s.lines[0].code=1007;s.lines[1].code='AB12';const b=operational(renderReceipt(s,{via:'kitchen'}));assert.ok(has(b,'(1007)'));assert.ok(has(b,'(AB12)'));assert.ok(has(b,'A'.repeat(46)));assert.ok(!has(b,'A'.repeat(47)));s.lines[0].code='7\x1b@';assert.throws(()=>renderReceipt(s,{via:'kitchen'}));assert.throws(()=>renderReceipt(sampleFor('dineIn'),{via:'kitchen',event:'change',reason:'QA',changes:[{action:'add',qty:1,name:'Bauru',code:'7\x1b@'}]}));});
