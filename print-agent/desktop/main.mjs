/* ERP COMPANY — FOODMANAGER
 * @file print-agent/desktop/main.mjs
 * @module Print Agent Desktop
 * @layer Infrastructure
 * @description EN: Isolated Windows desktop shell / PT: Interface desktop Windows isolada
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @status Development
 * @scope QA simulation and explicit bounded physical mode; no production
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.2.0 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Windows desktop shell / Janela desktop Windows
 */
import {app,BrowserWindow,Menu,Tray,session,dialog} from 'electron';
import path from 'node:path';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createDesktopRuntime} from './physicalMode.mjs';
import {startLocalUi} from '../print-agent/localServer.mjs';
import {readPreferences,withPreferences} from './preferences.mjs';
import {allowedRequest,windowOptions,createLifecycle,loginSettings,changeLogin} from './lifecycle.mjs';
const appId='com.erpcompany.foodmanager.printagent.qa';
const icon=fileURLToPath(new URL('./icon.ico',import.meta.url));
app.setName('FoodManager Print Agent QA');
const userData=path.join(app.getPath('appData'),'ERP Company','FoodManager Print Agent QA');
mkdirSync(userData,{recursive:true});app.setPath('userData',userData);
const locked=app.requestSingleInstanceLock();
if(!locked)app.quit();else{
  let win,tray,ui,runtime,lifecycle,timer,menuState='',ready=false;
  const show=()=>{if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.show();win.focus();}};
  const error=message=>dialog.showErrorBox('FoodManager Print Agent QA',message);
  const background=process.argv.includes('--background');
  app.on('second-instance',show);app.on('activate',show);
  app.on('window-all-closed',()=>{});
  app.on('before-quit',e=>{if(lifecycle)void lifecycle.beforeQuit(e);else if(!ready){/* Startup has not opened a runtime. / Inicialização sem núcleo aberto. */}});
  function menu(force=false){
    if(!tray||tray.isDestroyed())return;
    const s=runtime.snapshot();const installed=app.isPackaged&&process.platform==='win32';
    let auto=false;try{if(installed)auto=app.getLoginItemSettings(loginSettings(app,process.execPath)).openAtLogin;}catch{}
    const key=[s.phase,s.mode,auto,installed,lifecycle.exiting].join('|');if(!force&&key===menuState)return;menuState=key;
    tray.setToolTip('FoodManager Print Agent QA — '+({running:'Em execução',paused:'Pausado',blocked:'Bloqueado',offline:'Desconectado',unbound:'Não vinculado',pausing:'Pausando'}[s.phase]??'Encerrando'));
    const action=fn=>()=>{try{fn();}catch{error('Operação não confirmada. Confira o estado do agente.');}menu(true);};
    tray.setContextMenu(Menu.buildFromTemplate([
      {label:'FoodManager Print Agent QA — '+(s.mode==='physical'?'Físico autorizado (QA)':'Simulação'),enabled:false},
      {label:'Abrir agente',click:show},
      {label:s.phase==='running'?'Pausar agente':'Retomar agente',enabled:!lifecycle.exiting&&['running','paused'].includes(s.phase),click:action(()=>runtime.snapshot().phase==='running'?runtime.pause():runtime.resume())},
      {type:'separator'},
      {label:'Iniciar após entrar no Windows',type:'checkbox',checked:auto,enabled:installed&&!lifecycle.exiting,click:action(()=>changeLogin(app,process.execPath,!auto))},
      {type:'separator'},
      {label:'Encerrar agente',enabled:!lifecycle.exiting,click:()=>app.quit()}
    ]));
  }
  async function start(){
    if(process.platform!=='win32'||process.arch!=='x64')throw Error('Windows x64 obrigatório.');
    app.setAppUserModelId(appId);Menu.setApplicationMenu(null);
    const file=path.join(app.getPath('userData'),'preferences.json');const prefs=readPreferences(file);
    // EN: Physical authorization is interactive, never restored or accepted via command line.
    // PT: Autorização física interativa, nunca restaurada ou recebida por argumentos.
    runtime=withPreferences(createDesktopRuntime({intervalMs:prefs.value.intervalMs,confirmPhysical:async()=>{
      if(!win||win.isDestroyed()||!win.isVisible()||!win.isFocused()||lifecycle?.exiting)return false;
      const answer=await dialog.showMessageBox(win,{type:'warning',title:'Autorizar impressão física QA',message:'Autorizar até seis tentativas físicas de pedidos fictícios?',detail:'Confira papel e fila da ELGIN i9 FULL 2(USB). O agente ainda iniciará pausado e exigirá vínculo válido. Não utilize produção.',buttons:['Cancelar','Autorizar QA físico'],defaultId:0,cancelId:0,noLink:true});
      return answer.response===1&&!lifecycle?.exiting;
    }}),file);
    ui=await startLocalUi(runtime);
    lifecycle=createLifecycle({close:async()=>{clearInterval(timer);await ui.close();if(tray&&!tray.isDestroyed())tray.destroy();},hide:()=>win?.hide(),quit:()=>app.quit(),onError:()=>error('Encerramento não confirmado. Não reinicie nem repita tarefas sem conferir a fila.')});
    const isolated=session.fromPartition('foodmanager-qa-desktop',{cache:false});
    isolated.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
    isolated.setPermissionCheckHandler(()=>false);
    isolated.on('will-download',e=>e.preventDefault());
    isolated.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!allowedRequest(ui.origin,details.url,details.method)}));
    win=new BrowserWindow(windowOptions(icon,isolated));
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    win.webContents.on('will-navigate',e=>e.preventDefault());
    win.webContents.on('will-frame-navigate',e=>e.preventDefault());
    win.webContents.on('will-attach-webview',e=>e.preventDefault());
    win.on('close',e=>lifecycle.windowClose(e));
    win.on('closed',()=>{win=null;});
    tray=new Tray(icon);tray.on('double-click',show);menu(true);
    timer=setInterval(()=>menu(),1000);timer.unref();
    await win.loadURL(ui.url);ready=true;
    if(!background)show();
    if(prefs.warning)error('Preferências locais inválidas. Intervalo padrão restaurado nesta sessão. Nenhum vínculo foi recuperado.');
  }
  app.whenReady().then(start).catch(async()=>{try{if(ui)await ui.close();else if(runtime)await runtime.close();}catch{}clearInterval(timer);if(tray&&!tray.isDestroyed())tray.destroy();error('Não foi possível iniciar o agente QA. Nenhum envio físico autorizado.');app.exit(1);});
}
