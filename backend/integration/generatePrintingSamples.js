/* ERP COMPANY — FOODMANAGER
 * @file integration/generatePrintingSamples.js
 * @module Printing
 * @layer Test
 * @description EN: Generate isolated binary samples / PT: Gera amostras binárias isoladas
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP — stage 38, isolated templates
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Generate isolated binary samples / Gera amostras binárias isoladas
 */
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {renderReceipt} from '../src/printing/escpos.js';
import {sampleFor} from './printingFixtures.js';
const dir=mkdtempSync(join(tmpdir(),'foodmanager-print38-'));
for(const mode of ['dineIn','takeaway','delivery'])for(const via of ['kitchen','customer'])writeFileSync(join(dir,`${mode}-${via}.bin`),renderReceipt(sampleFor(mode),{via}));
for(const event of ['change','cancel','reprint'])for(const via of ['kitchen','customer'])writeFileSync(join(dir,`${event}-${via}.bin`),renderReceipt(sampleFor('dineIn'),{via,event,reason:'Teste QA',changes:[{action:'add',qty:1,name:'Pastel de queijo'}]}));
console.log(dir);
