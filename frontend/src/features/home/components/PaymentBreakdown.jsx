import { Box, Flex, Stack, Text } from '@chakra-ui/react'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'

const money = (cents) => formatIndicatorValue(cents / 100, 'currency')

export default function PaymentBreakdown({ payments, total }) {
  let offset = 0
  const gradient = payments.map(({ share, color }) => {
    const start = offset
    offset += share
    return `${color} ${start}% ${offset}%`
  }).join(', ')
  return (
    <Stack gap="4">
      <Flex justify="center">
        <Flex aria-hidden="true" align="center" justify="center" borderRadius="full" boxSize="150px" bg={`conic-gradient(${gradient})`}>
          <Flex align="center" justify="center" direction="column" borderRadius="full" boxSize="112px" bg="surface.card">
            <Text fontSize="xs" color="ink.secondary">Recebimentos</Text>
            <Text fontSize="sm" fontWeight="bold" color="ink.primary">{money(total)}</Text>
          </Flex>
        </Flex>
      </Flex>
      <Stack as="ul" listStyleType="none" p="0" m="0" gap="2">
        {payments.map(({ label, share, color, amount }) => (
          <Flex as="li" key={label} align="center" gap="2" fontSize="xs">
            <Box aria-hidden="true" boxSize="3" borderRadius="sm" bg={color} flexShrink="0" />
            <Text flex="1" color="ink.secondary">{label}</Text>
            <Text color="ink.primary" fontWeight="medium">{money(amount)} · {share}%</Text>
          </Flex>
        ))}
      </Stack>
    </Stack>
  )
}
