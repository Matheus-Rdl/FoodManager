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
