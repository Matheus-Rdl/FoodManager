/* ERP COMPANY — FOODMANAGER
 * @file vite.delivery.config.mjs
 * @module Delivery QA
 * @layer Infrastructure
 * @description EN: Local-only Vite QA server / PT: Servidor Vite QA exclusivamente local
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.2 — QA only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | No API QA server / Servidor QA sem API
 */
import react from '@vitejs/plugin-react'
import {defineConfig} from 'vite'
import {fileURLToPath} from 'node:url'
export default defineConfig(({command,mode})=>{
  if(command!=='serve'||mode!=='qa-delivery')throw Error('Configuração exclusiva de desenvolvimento QA Delivery.')
  return {root:fileURLToPath(new URL('.',import.meta.url)),publicDir:false,envPrefix:'FM_DELIVERY_QA_UNUSED_',plugins:[react(),{
    name:'delivery-qa-isolation',configureServer(server){server.middlewares.use((req,res,next)=>{
      const url=new URL(req.url,'http://127.0.0.1')
      if(url.pathname.startsWith('/api/')||url.pathname==='/api'||url.pathname==='/'||url.pathname==='/index.html'||url.pathname==='/pdv-tablet.html'){
        res.statusCode=404;res.end('Rota não disponível neste laboratório.');return
      }
      next()
    })}
  }],server:{host:'127.0.0.1',port:4179,strictPort:true,cors:false,open:'/delivery-qa.html'}}
})
