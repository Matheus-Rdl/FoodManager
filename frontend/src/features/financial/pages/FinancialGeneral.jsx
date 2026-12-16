/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/pages/FinancialGeneral.jsx
 * @module Financial
 * @layer UI
 * @description EN: Finance layout.
 *              PT: Layout do financeiro.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { Box, Stack, Text } from '@chakra-ui/react'
import PageHeader from '../../../components/global/layout/PageHeader.jsx'
import { Outlet, useMatches } from 'react-router-dom'
import FinancialTabs from '../components/FinancialTabs.jsx'
import { getFinancialSection } from '../config/financialSections.js'

export default function FinancialGeneral() {
  const matches = useMatches()
  const active = matches.at(-1)?.handle?.active
  const section = getFinancialSection(active)

  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <PageHeader breadcrumb={`Financeiro / ${section?.label ?? 'Visão Geral'}`} title="Financeiro Geral" description="Organização e controle do seu negócio." />
      <FinancialTabs />
      <Box role="note" bg="brand.50" border="1px solid" borderColor="brand.200" borderRadius="lg" p="3">
        <Text fontSize="sm" fontWeight="semibold" color="brand.700">Ambiente de desenvolvimento</Text>
        <Text fontSize="xs" color="ink.secondary">O módulo ainda não está conectado ao backend financeiro. Não há registro nem movimentação de valores reais.</Text>
      </Box>
      <Outlet />
      <Text color="ink.secondary" fontSize="xs">ERP Company · Sem dados financeiros reais</Text>
    </Stack>
  )
}
