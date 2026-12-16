/* ERP COMPANY — FOODMANAGER
 * @file src/components/global/indicators/StatCard.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Indicator card.
 *              PT: Cartão de indicador.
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

import { Box, Flex, Stack, Text } from '@chakra-ui/react'
import SectionCard from '../layout/SectionCard.jsx'
import { formatIndicatorValue, resolveIndicatorTone } from './indicatorFormat.js'

export default function StatCard({ label, value, format = 'number', tone = 'neutral', icon, description }) {
  return (
    <SectionCard h="full" minW="0">
      <Stack gap="2">
        <Flex justify="space-between" align="center" gap="2">
          <Text color="ink.secondary" fontSize="sm" fontWeight="medium">{label}</Text>
          {icon && <Box color={resolveIndicatorTone(tone)} aria-hidden="true" flexShrink="0">{icon}</Box>}
        </Flex>
        <Text fontSize={{ base: 'xl', md: '2xl' }} lineHeight="short" fontWeight="bold" color={resolveIndicatorTone(tone)} fontVariantNumeric="tabular-nums" overflowWrap="anywhere">{formatIndicatorValue(value, format)}</Text>
        {description && <Text color="ink.secondary" fontSize="xs">{description}</Text>}
      </Stack>
    </SectionCard>
  )
}
