/* ERP COMPANY — FOODMANAGER
 * @file vite.tablet.config.mjs
 * @module PDV QA
 * @layer Infrastructure
 * @description EN: Isolated tablet build / PT: Compilação isolada do tablet
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Isolated tablet build / Compilação isolada do tablet
 */
import react from '@vitejs/plugin-react'
import {defineConfig} from 'vite'
import {fileURLToPath} from 'node:url'
export default defineConfig({
  root:fileURLToPath(new URL('.',import.meta.url)),
  publicDir:false,
  envPrefix:'FM_TABLET_UNUSED_',
  plugins:[react()],
  build:{sourcemap:false,rollupOptions:{input:fileURLToPath(new URL('./pdv-tablet.html',import.meta.url))}}
})
