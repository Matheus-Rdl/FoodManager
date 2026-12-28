/* ERP COMPANY — FOODMANAGER
 * @file integration/printingFixtures.js
 * @module Printing
 * @layer Test
 * @description EN: Synthetic printing fixtures / PT: Dados fictícios de impressão
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP — stage 38, isolated templates
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Synthetic printing fixtures / Dados fictícios de impressão
 */
export const sample={businessName:'Pastelaria Dois Irmãos',number:27,displayDate:'28/12/2026 · 11:40',customerName:'Exemplo QA',mode:'dineIn',lines:[{qty:2,productKind:'prepared',code:'001',name:'Pastel de carne',baseCents:1200,extras:[{name:'Queijo',qty:1,priceCents:600}],note:'Sem cebola'},{qty:1,productKind:'prepared',code:'008',name:'Pastel de queijo',baseCents:1200},{qty:1,productKind:'beverage',code:'051',name:'Refrigerante',baseCents:600}],totalCents:4800};
export const sampleFor=mode=>({...structuredClone(sample),mode,...(mode==='delivery'?{deliveryFeeCents:500,totalCents:5300,address:'Rua Exemplo, 100 - Bairro Modelo - ref.: portão azul'}:{})});
