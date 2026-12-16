/* ERP COMPANY — FOODMANAGER
 * @file src/components/global/filters/FilterBar.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Filter controls.
 *              PT: Controles de filtros.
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

import { Flex } from '@chakra-ui/react'
import SectionCard from '../layout/SectionCard.jsx'

export default function FilterBar({ children, actions, label = 'Filtros' }) {
  return (
    <SectionCard>
      <Flex role="group" aria-label={label} direction={{ base: 'column', md: 'row' }} align={{ base: 'stretch', md: 'end' }} justify="space-between" gap="3">
        <Flex flex="1" minW="0" wrap="wrap" align="end" gap="3">{children}</Flex>
        {actions && <Flex align="center" wrap="wrap" gap="2">{actions}</Flex>}
      </Flex>
    </SectionCard>
  )
}
