/* ERP COMPANY — FOODMANAGER
 * @file src/components/global/charts/BreakdownDonut.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Distribution chart.
 *              PT: Gráfico de distribuição.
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
import { formatIndicatorValue } from '../indicators/indicatorFormat.js'

const money = (cents) => formatIndicatorValue(cents / 100, 'currency')

export default function BreakdownDonut({ items, total, totalLabel = 'Total' }) {
  let offset = 0
  const gradient = items.map(({ amount, color }, index) => {
    const start = offset
    offset += total > 0 ? amount / total * 100 : 0
    const end = index === items.length - 1 && total > 0 ? 100 : offset
    return `${color} ${start}% ${end}%`
  }).join(', ')
  return (
    <Stack gap="4">
      <Flex justify="center">
        <Flex aria-hidden="true" align="center" justify="center" borderRadius="full" boxSize="150px" bg={total > 0 && items.length ? `conic-gradient(${gradient})` : 'surface.border'}>
          <Flex align="center" justify="center" direction="column" borderRadius="full" boxSize="112px" bg="surface.card">
            <Text fontSize="xs" color="ink.secondary">{totalLabel}</Text>
            <Text fontSize="sm" fontWeight="bold" color="ink.primary">{money(total)}</Text>
          </Flex>
        </Flex>
      </Flex>
      {total === 0 ? <Text fontSize="sm" color="ink.secondary">Sem valores neste recorte.</Text> : (
        <Stack as="ul" listStyleType="none" p="0" m="0" gap="2">
          {items.map(({ label, color, amount }) => (
            <Flex as="li" key={label} align="center" gap="2" fontSize="xs" wrap="wrap">
              <Box aria-hidden="true" boxSize="3" borderRadius="sm" bg={color} flexShrink="0" />
              <Text flex="1" color="ink.secondary">{label}</Text>
              <Text color="ink.primary" fontWeight="medium" fontVariantNumeric="tabular-nums">{money(amount)} · {formatIndicatorValue(amount / total, 'percent')}</Text>
            </Flex>
          ))}
        </Stack>
      )}
    </Stack>
  )
}
