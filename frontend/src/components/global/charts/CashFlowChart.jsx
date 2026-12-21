/* ERP COMPANY — FOODMANAGER
 * @file src/components/global/charts/CashFlowChart.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Cash flow chart.
 *              PT: Gráfico de fluxo de caixa.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Reusable
 * @history 2026-12-21 | 1.0.0 | Matheus Rodrigues | STYLE | Align DanceManager palette / Alinhar paleta DanceManager
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { Box, Flex, Text } from '@chakra-ui/react'
import { formatIndicatorValue } from '../indicators/indicatorFormat.js'

const money = (cents) => formatIndicatorValue(cents / 100, 'currency')

export default function CashFlowChart({ bars }) {
  const max = Math.max(1, ...bars.flatMap(({ received, paid }) => [received, paid]))
  return (
    <Box>
      <Flex gap="4" wrap="wrap" mb="4" fontSize="xs" color="ink.secondary">
        <Flex align="center" gap="2"><Box w="3" h="3" bg="finance.income" borderRadius="sm" /> Recebimentos</Flex>
        <Flex align="center" gap="2"><Box w="3" h="3" bg="brand.accent" borderRadius="sm" /> Pagamentos</Flex>
      </Flex>
      <Flex as="ul" aria-label="Evolução de recebimentos e pagamentos por período" listStyleType="none" p="0" m="0" gap={{ base: '2', md: '4' }} align="end">
        {bars.map((bar) => (
          <Box as="li" key={bar.label} flex="1" minW="0" aria-label={`${bar.label}: recebimentos ${money(bar.received)}, pagamentos ${money(bar.paid)}`}>
            <Flex align="end" justify="center" gap="1" h="160px" borderBottom="1px solid" borderColor="surface.border">
              <Box title={money(bar.received)} w="40%" maxW="32px" h={`${bar.received / max * 100}%`} bg="finance.income" borderTopRadius="sm" />
              <Box title={money(bar.paid)} w="40%" maxW="32px" h={`${bar.paid / max * 100}%`} bg="brand.accent" borderTopRadius="sm" />
            </Flex>
            <Text color="ink.secondary" fontSize="xs" textAlign="center" mt="2">{bar.label}</Text>
          </Box>
        ))}
      </Flex>
      <Text mt="3" fontSize="xs" color="ink.secondary">Valores agrupados em reais. Passe sobre as barras para consultar os valores.</Text>
    </Box>
  )
}
