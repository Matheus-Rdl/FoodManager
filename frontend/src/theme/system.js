/* ERP COMPANY — FOODMANAGER
 * @file src/theme/system.js
 * @module Frontend
 * @layer UI
 * @description EN: Chakra theme.
 *              PT: Tema do Chakra.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-21 | 1.0.0 | ERP Company | STYLE | Dark sidebar / Menu lateral escuro (30.4.4)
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
        brand: {
          50: { value: '#FFF4EE' }, 100: { value: '#FBE4D7' },
          200: { value: '#F3C6B1' }, 300: { value: '#E9A080' },
          400: { value: '#DD7449' }, 500: { value: '#C25335' },
          600: { value: '#A83F28' }, 700: { value: '#86321F' },
          800: { value: '#642718' }, 900: { value: '#452015' },
          950: { value: '#2A100A' },
        },
        surface: {
          canvas: { value: '#FAF7F2' }, sidebar: { value: '#48251E' },
          card: { value: '#FFFFFF' }, border: { value: '#E5DAD0' },
        },
        sidebar: {
          text: { value: '#F2D6C8' },
          active: { value: '#AD4328' },
          hover: { value: '#70372A' },
        },
        ink: {
          primary: { value: '#292524' }, secondary: { value: '#6D5E55' },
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
