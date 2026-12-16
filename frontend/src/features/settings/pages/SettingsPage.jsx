/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/pages/SettingsPage.jsx
 * @module Settings
 * @layer UI
 * @description EN: Application settings.
 *              PT: Configurações da aplicação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { Stack, Text } from '@chakra-ui/react'
import PageHeader from '../../../components/global/layout/PageHeader.jsx'
import FinancialCategorySettings from '../../financial/components/FinancialCategorySettings.jsx'

export default function SettingsPage() {
  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <PageHeader breadcrumb="FoodManager / Configurações" title="Configurações" description="Organização e controle do seu negócio." />
      <FinancialCategorySettings />
      <Text color="ink.secondary" fontSize="xs">ERP Company · Sem dados financeiros reais</Text>
    </Stack>
  )
}
