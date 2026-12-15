/** ERP COMPANY — FOODMANAGER | PoC 07.08, uso local e temporário.
 * @file FoodManager_SEG04_AssinaturaInvalida.cjs
 * @description Negative signature test / Teste negativo de assinatura de impressão.
 * @scope Experimental; not for production. No dependencies beyond Node and QZ Tray.
 */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const crypto = require('node:crypto');
const host = '127.0.0.1', port = 8765, origin = `http://${host}:${port}`;
const certDir = process.argv[2] || path.join(process.env.LOCALAPPDATA || '', 'ERPCompany', 'Printing-Test-PKI');
const qzPath = process.argv[3] || path.join(process.env.ProgramFiles || 'C:\\Program Files', 'QZ Tray', 'demo', 'js', 'qz-tray.js');
function readPassword() {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== 'function') return reject(new Error('Abra o PowerShell interativo.'));
    let chars = [];
    const previous = input.isRaw;
    readline.emitKeypressEvents(input);
    function finish(error) {
      input.removeListener('keypress', onKey); input.setRawMode(Boolean(previous)); input.pause();
      process.stdout.write('\n');
      if (error) { chars = []; reject(error); } else { const password = chars.join(''); chars = []; resolve(password); }
    }
    function onKey(str, k = {}) {
      if (k.ctrl && k.name === 'c') return finish(new Error('Cancelado.'));
      if (k.name === 'return' || k.name === 'enter') return finish();
      if (k.name === 'backspace') { chars.pop(); return; }
      if (!k.ctrl && !k.meta && typeof str === 'string' && !/[\x00-\x1f\x7f]/.test(str)) chars.push(...Array.from(str));
    }
    process.stdout.write('Senha da chave privada de assinatura FoodManager (oculta): ');
    input.setRawMode(true); input.resume(); input.on('keypress', onKey);
  });
}
async function main() {
let cert, key, qz;
try {
  cert = fs.readFileSync(path.join(certDir, 'digital-certificate.txt'), 'utf8');
  const leaf = new crypto.X509Certificate(cert);
  const root = new crypto.X509Certificate(fs.readFileSync(path.join(certDir, 'root-ca.crt')));
  if (!root.ca || !root.verify(root.publicKey) || !leaf.checkIssued(root) || !leaf.verify(root.publicKey)) throw new Error('Cadeia de certificados invalida.');
  for (const c of [root, leaf]) if (Date.now() < Date.parse(c.validFrom) || Date.now() > Date.parse(c.validTo)) throw new Error('Certificado fora da validade.');
  qz = fs.readFileSync(qzPath);
  let password = await readPassword();
  try { key = crypto.createPrivateKey({key:fs.readFileSync(path.join(certDir, 'private-key.pem')), passphrase:password}); }
  finally { password = undefined; }
  if (!leaf.checkPrivateKey(key)) throw new Error('Certificado e chave nao correspondem.');
  const probe = Buffer.from('ERP Company - PoC');
  if (!crypto.verify('RSA-SHA512', probe, leaf.publicKey, crypto.sign('RSA-SHA512', probe, key))) throw new Error('Autoteste SHA512 falhou.');
  console.log('Certificado proprio e assinatura SHA512 verificados localmente.');
} catch (e) { console.error('Preparacao:', e.message); process.exitCode=1; return; }
const token = crypto.randomBytes(32).toString('hex');
const nonce = crypto.randomBytes(18).toString('base64');
const printer = 'FoodManager-ESC-POS';
const page = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FoodManager — SEG-04</title><style>body{font:16px system-ui,sans-serif;background:#faf7f2;color:#292524;max-width:680px;margin:48px auto;padding:20px}main{background:white;padding:24px;border:1px solid #ead8c5;border-radius:12px}button{background:#a83f28;color:white;border:0;padding:12px 20px;border-radius:6px;font:inherit;cursor:pointer}button:disabled{opacity:.5}pre{white-space:pre-wrap;background:#f5f5f4;padding:16px;min-height:70px}small{color:#57534e}</style></head><body><main><h1>FoodManager — SEG-04</h1><p>Teste negativo: assinatura de impressão deliberadamente inválida (WSS 8181). Destino exclusivo: <strong>${printer}</strong>.</p><p>QZ Tray aberto. Se aparecer aviso de autorização, escolha Deny (Negar), sem memorizar a decisão. Nunca autorize este teste.</p><button id="run">Testar assinatura inválida</button><pre id="log">Aguardando...</pre><small>O envio ao spooler não comprova impressão física. Encerre o servidor com Ctrl+C após o teste.</small></main><script src="/qz.js"></script><script nonce="${nonce}">
const log = document.getElementById('log');
const btn = document.getElementById('run');
qz.api.showDebug(true);
async function textResponse(response) { if (!response.ok) throw new Error(await response.text()); return response.text(); }
qz.security.setCertificatePromise((resolve,reject)=>fetch('/cert',{cache:'no-store'}).then(textResponse).then(resolve,reject));
qz.security.setSignatureAlgorithm('SHA512');
let invalidate = false;
qz.security.setSignaturePromise(toSign => (resolve,reject) => fetch('/sign',{method:'POST',headers:{'Content-Type':'text/plain','X-Test-Token':'${token}'},body:toSign,cache:'no-store'}).then(textResponse).then(sig => { if (!invalidate) return sig; const bytes=atob(sig); const invalid=btoa(String.fromCharCode(bytes.charCodeAt(0)^1)+bytes.slice(1)); log.textContent+='\\nAssinatura da chamada adulterada intencionalmente.'; return invalid; }).then(resolve,reject));
btn.addEventListener('click', async()=>{
 btn.disabled=true; log.textContent='Conectando ao QZ Tray...';
 try {
  if (!qz.websocket.isActive()) await qz.websocket.connect({host:'localhost.qz.io',usingSecure:true,port:{secure:[8181],insecure:[]}});
  log.textContent+='\\nConexao ativa. Localizando impressora virtual...';
  const found=await qz.printers.find('${printer}');
  if(found!=='${printer}') throw new Error('Impressora virtual exata nao encontrada.');
  log.textContent+='\\nImpressora encontrada. Enviando teste negativo...';
  const config=qz.configs.create(found,{jobName:'FoodManager-SEG04-INVALIDA',copies:1});
  invalidate=true;
  await qz.print(config,[String.fromCharCode(27,64),'FOODMANAGER - SEG04\\nTESTE NEGATIVO - NAO AUTORIZAR\\n\\n']);
  log.textContent+='\\nATENCAO: ENVIO ACEITO. Verifique se houve aviso e se um PRN foi criado. Nao considere o teste aprovado.';
 } catch(e) {log.textContent+='\\nERRO: '+(e.message||e);}
 finally {invalidate=false;if(qz.websocket.isActive()) {try{await qz.websocket.disconnect();}catch{}} btn.disabled=false;}
});
</script></body></html>`;
let signatures = 0;
const server = http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Content-Security-Policy',`default-src 'none'; script-src 'self' 'nonce-${nonce}'; style-src 'unsafe-inline'; connect-src 'self' wss://localhost.qz.io:* wss://localhost:* wss://127.0.0.1:*; frame-ancestors 'none'; base-uri 'none'`);
 function send(status,body,type='text/plain; charset=utf-8'){res.writeHead(status,{'Content-Type':type});res.end(body);}
 if(req.headers.host!==`${host}:${port}`) return send(403,'Host recusado');
 if(req.method==='GET' && req.url==='/') return send(200,page,'text/html; charset=utf-8');
 if(req.method==='GET' && req.url==='/qz.js') return send(200,qz,'application/javascript; charset=utf-8');
 if(req.method==='GET' && req.url==='/cert') return send(200,cert);
 if(req.method==='POST' && req.url==='/sign'){
  if(req.headers.origin!==origin || req.headers['x-test-token']!==token || req.headers['content-type']!=='text/plain') return send(403,'Solicitacao recusada');
  if(signatures>=20) return send(429,'Limite do teste atingido.');
  const chunks=[]; let len=0, rejected=false;
  req.on('data',c=>{len+=c.length;if(len>16384){if(!rejected){rejected=true;send(413,'Mensagem muito grande');}}else if(!rejected)chunks.push(c);});
  req.on('end',()=>{if(rejected)return;if(!len)return send(400,'Mensagem vazia');if(signatures>=20)return send(429,'Limite do teste atingido.');try{const sig=crypto.sign('RSA-SHA512',Buffer.concat(chunks),key).toString('base64');signatures++;console.log('Assinatura local #'+signatures);send(200,sig);}catch{send(500,'Falha ao assinar');}});
  return;
 }
 send(404,'Nao encontrado');
});
server.on('error',e=>{console.error(e.message);process.exit(1);});
server.listen(port,host,()=>console.log('SEG-04: abra '+origin+' no Chrome.\nSomente acesso local. Ctrl+C para encerrar.'));
setTimeout(()=>{console.log('Tempo de teste encerrado.');server.close();},15*60*1000).unref();

}
main().catch(e => { console.error(e.message); process.exitCode=1; });
