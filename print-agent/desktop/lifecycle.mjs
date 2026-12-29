/* ERP COMPANY — FOODMANAGER
 * @file print-agent/desktop/lifecycle.mjs
 * @module Print Agent Desktop
 * @layer Application
 * @description EN: Desktop lifecycle and request policy / PT: Ciclo de vida e política de requisição
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @status Development
 * @scope QA simulation and explicit physical mode
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.2.0 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Desktop lifecycle / Ciclo de vida desktop
 */
export const loginName='ERPCompany.FoodManagerPrintAgent.QA';
export const loginArgs=Object.freeze(['--background']);
const routes=new Map([['/','GET'],['/app.css','GET'],['/app.js','GET'],['/api/state','GET'],['/api/connect','POST'],['/api/physical','POST'],['/api/pause','POST'],['/api/resume','POST'],['/api/configure','POST'],['/api/diagnose','POST']]);
export function allowedRequest(origin,raw,method){try{const url=new URL(raw);return url.origin===origin&&!url.username&&!url.password&&!url.search&&routes.get(url.pathname)===method;}catch{return false;}}
export function windowOptions(icon,session){return {width:1180,height:820,minWidth:760,minHeight:560,show:false,autoHideMenuBar:true,title:'FoodManager Print Agent QA',icon,webPreferences:{session,sandbox:true,contextIsolation:true,nodeIntegration:false,nodeIntegrationInWorker:false,nodeIntegrationInSubFrames:false,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,devTools:false,spellcheck:false}};}
// EN: Closing the window does not close the runtime; explicit quit drains once.
// PT: Fechar a janela não encerra o núcleo; sair explicitamente aguarda uma vez.
export function createLifecycle({close,hide,quit,onError}){let exiting=false,complete=false,task;
  return Object.freeze({get exiting(){return exiting;},get complete(){return complete;},windowClose(event){if(!exiting){event.preventDefault();hide();}},beforeQuit(event){if(complete)return;event.preventDefault();if(task)return task;exiting=true;task=Promise.resolve().then(close).then(()=>{complete=true;quit();},()=>{onError();});return task;}});
}
export function loginSettings(app,exe){return {name:loginName,path:exe,args:[...loginArgs]};}
export function changeLogin(app,exe,enabled){if(!app.isPackaged||typeof enabled!=='boolean')throw Error('Inicialização disponível somente no aplicativo instalado.');const options=loginSettings(app,exe);app.setLoginItemSettings({...options,openAtLogin:enabled});const actual=app.getLoginItemSettings(options).openAtLogin;if(actual!==enabled)throw Error('Windows não confirmou a configuração.');return actual;}
