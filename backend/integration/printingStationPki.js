/* ERP COMPANY — FOODMANAGER
 * @file integration/printingStationPki.js
 * @module Printing
 * @layer Tests
 * @description EN: Protected laboratory PKI loading / PT: Carregamento protegido da PKI de laboratório
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic lab only
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FIX | Hidden passphrase and local chain / Senha oculta e cadeia local
 */
import {createInterface} from 'node:readline';
import {Writable} from 'node:stream';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {X509Certificate} from 'node:crypto';
import {certificateSigner} from '../src/printing/stationService.js';

// EN: No echo, history, argv, environment variable or file for the passphrase.
// PT: Sem eco, histórico, argumento, variável de ambiente ou arquivo para a senha.
export function readHiddenPassword({input=process.stdin,output=process.stdout,timeout=120000,label='Senha da chave privada de laboratório (digitação oculta): '}={}){
  if(!input.isTTY||!output.isTTY||typeof input.setRawMode!=='function')return Promise.reject(Error('Terminal interativo obrigatório.'));
  return new Promise((resolve,reject)=>{
    const sink=new Writable({write(_chunk,_encoding,done){done();}});
    const originalRaw=!!input.isRaw;
    const rl=createInterface({input,output:sink,terminal:true,historySize:0,removeHistoryDuplicates:true});
    let finished=false,timer;
    const finish=(error,value)=>{
      if(finished)return;finished=true;clearTimeout(timer);
      rl.line='';rl.close();if(!!input.isRaw!==originalRaw)input.setRawMode(originalRaw);
      sink.end();output.write('\n');
      if(error)reject(error);else resolve(value);
    };
    rl.once('line',line=>{if(!line||Buffer.byteLength(line,'utf8')>1024)return finish(Error('Senha vazia ou inválida.'));finish(null,Buffer.from(line,'utf8'));});
    rl.once('SIGINT',()=>finish(Error('Entrada cancelada.')));
    rl.once('close',()=>finish(Error('Entrada encerrada.')));
    rl.once('error',()=>finish(Error('Falha na entrada.')));
    timer=setTimeout(()=>finish(Error('Tempo de entrada esgotado.')),timeout);
    output.write(label);
  });
}

export async function withLabKey(key,readSecret,useKey){
  let secret;
  try{
    const encrypted=key.includes('BEGIN ENCRYPTED PRIVATE KEY')||key.includes('Proc-Type: 4,ENCRYPTED');
    if(!encrypted)return useKey(key);
    secret=await readSecret();
    if(!Buffer.isBuffer(secret)||!secret.length||secret.length>1024)throw Error('Entrada inválida.');
    return useKey({key,passphrase:secret});
  }finally{if(Buffer.isBuffer(secret))secret.fill(0);key.fill(0);}
}

// EN: Verify the existing local CA, not the OS/QZ trust store. No trust changes.
// PT: Verificar a CA local existente, não o repositório de confiança Windows/QZ. Sem alterações de confiança.
export function verifyLabChain(certificate,rootCertificate,now=Date.now()){
  const leaf=new X509Certificate(certificate),root=new X509Certificate(rootCertificate);
  if(!root.ca||leaf.ca||!root.verify(root.publicKey)||!leaf.checkIssued(root)||!leaf.verify(root.publicKey))throw Error('Cadeia local inválida.');
  for(const cert of [leaf,root])if(!Number.isFinite(now)||now<Date.parse(cert.validFrom)||now>=Date.parse(cert.validTo))throw Error('Certificado fora da validade.');
}

export async function loadLabSigner(dir,{readSecret=readHiddenPassword,onPhase=()=>{}}={}){
  onPhase('PKI_ARQUIVOS');
  const cert=await readFile(join(dir,'digital-certificate.txt'),'utf8');
  const root=await readFile(join(dir,'root-ca.crt'));
  onPhase('PKI_CADEIA');verifyLabChain(cert,root);
  onPhase('PKI_CHAVE');const key=await readFile(join(dir,'private-key.pem'));
  const signer=await withLabKey(key,readSecret,material=>certificateSigner(cert,material));
  return {cert,signer};
}
