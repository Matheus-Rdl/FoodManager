/* ERP COMPANY — FOODMANAGER
 * @file eslint.config.js
 * @module Frontend
 * @layer Infrastructure
 * @description EN: Lint rules.
 *              PT: Regras de análise estática.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.3
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-23 | 1.0.3 | Matheus Rodrigues | TEST | Isolated PDV preview / Prévia isolada do PDV
 * @history 2026-12-23 | 1.0.2 | Matheus Rodrigues | CHORE | Ignore cash QA output / Ignorar saída QA do Caixa
 * @history 2026-12-21 | 1.0.1 | Matheus Rodrigues | CHORE | Ignore integrated QA build / Ignorar build do QA integrado
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'dist-qa-products', 'dist-qa-products-integrated', 'dist-qa-cash', 'dist-qa-pdv']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
])
