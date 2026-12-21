/* ERP COMPANY — FOODMANAGER
 * @file src/theme/system.js
 * @module Frontend
 * @layer UI
 * @description EN: Chakra theme.
 *              PT: Tema do Chakra.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.1
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-21 | 1.0.1 | Matheus Rodrigues | STYLE | Align DanceManager palette / Alinhar paleta DanceManager
 * @history 2026-12-21 | 1.0.0 | Matheus Rodrigues | STYLE | Dark sidebar / Menu lateral escuro (30.4.4)
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react'

const config = defineConfig({
  globalCss: {
    'html, body': { bg: 'surface.canvas', color: 'ink.primary', colorScheme: 'light' },
    body: { fontFamily: 'body', minWidth: '320px' },
    '#root': { minHeight: '100dvh' },
    '*:focus-visible': { outline: '2px solid', outlineColor: 'brand.600', outlineOffset: '3px' },
  },
  theme: {
    tokens: {
      colors: {
        // EN: Shared visual reference, independent product theme.
        // PT: Referência visual compartilhada, tema independente do produto.
        brand: {
          50: { value: '#F0F9F6' }, 100: { value: '#DDF2EB' },
          200: { value: '#B8DED2' }, 300: { value: '#80CBBB' },
          400: { value: '#2DBBA3' }, 500: { value: '#087E69' },
          600: { value: '#013E34' }, 700: { value: '#01352D' },
          800: { value: '#012D26' }, 900: { value: '#01231E' },
          950: { value: '#001713' }, accent: { value: '#D1623A' },
        },
        surface: {
          canvas: { value: '#E9EFEC' }, sidebar: { value: '#013E34' },
          card: { value: '#FFFFFF' }, border: { value: '#D9E5E1' },
          divider: { value: '#E2EBE7' }, 'control-border': { value: '#718B82' },
        },
        sidebar: {
          text: { value: '#2DBBA3' }, active: { value: '#D1623A' },
          'active-text': { value: '#121B18' }, hover: { value: '#086B59' },
        },
        ink: {
          primary: { value: '#20332E' }, secondary: { value: '#49635D' },
        },
        finance: {
          income: { value: '#166534' }, expense: { value: '#B91C1C' },
          pending: { value: '#92400E' }, transfer: { value: '#475569' },
        },
      },
      fonts: {
        heading: { value: 'system-ui, "Segoe UI", sans-serif' },
        body: { value: 'system-ui, "Segoe UI", sans-serif' },
      },
    },
    semanticTokens: {
      colors: {
        brand: {
          solid: { value: '{colors.brand.600}' },
          contrast: { value: '#FFFFFF' },
          fg: { value: '{colors.brand.700}' },
          muted: { value: '{colors.brand.200}' },
          subtle: { value: '{colors.brand.50}' },
          emphasized: { value: '{colors.brand.300}' },
          focusRing: { value: '{colors.brand.600}' },
        },
      },
    },
  },
})

export const system = createSystem(defaultConfig, config)
