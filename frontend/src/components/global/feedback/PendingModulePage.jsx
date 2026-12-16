/* ERP COMPANY — FOODMANAGER
 * @file src/components/global/feedback/PendingModulePage.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Pending module page.
 *              PT: Página de módulo pendente.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Reusable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { Stack, Text } from '@chakra-ui/react'
import PageHeader from '../layout/PageHeader.jsx'
import UnderConstruction from './UnderConstruction.jsx'

export default function PendingModulePage({ title }) {
  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <PageHeader breadcrumb={`FoodManager / ${title}`} title={title} description="Organização e controle do seu negócio." />
      <UnderConstruction title={title} description="Este módulo está em construção. A navegação já está disponível, mas as operações serão implementadas em etapas posteriores." />
      <Text color="ink.secondary" fontSize="xs">ERP Company · Módulo ainda não operacional</Text>
    </Stack>
  )
}
