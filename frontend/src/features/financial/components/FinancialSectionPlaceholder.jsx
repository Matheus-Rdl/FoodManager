/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/components/FinancialSectionPlaceholder.jsx
 * @module Financial
 * @layer UI
 * @description EN: Pending financial section.
 *              PT: Seção financeira pendente.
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

import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import { getFinancialSection } from '../config/financialSections.js'

export default function FinancialSectionPlaceholder({ sectionId }) {
  const section = getFinancialSection(sectionId)
  if (!section) return <Text role="alert">Área financeira não encontrada.</Text>

  return (
    <SectionCard p={{ base: '4', md: '6' }}>
      <Stack gap="3">
        <Text color="brand.700" fontSize="xs" fontWeight="semibold" textTransform="uppercase">Em desenvolvimento · Commit {section.milestone} previsto</Text>
        <Heading as="h2" size="lg">{section.label}</Heading>
        <Text color="ink.secondary">{section.description}</Text>
        <Box borderTop="1px solid" borderColor="surface.border" pt="3">
          <Text fontSize="sm" fontWeight="semibold" mb="2">Funcionalidades previstas</Text>
          <Stack as="ul" gap="2" ps="5" listStyleType="disc" color="ink.secondary" fontSize="sm">
            {section.scope.map((item) => <Box as="li" key={item}>{item}</Box>)}
          </Stack>
        </Box>
        <Text fontSize="xs" color="ink.secondary">Escopo preliminar. Nenhuma operação financeira está disponível nesta página.</Text>
      </Stack>
    </SectionCard>
  )
}
