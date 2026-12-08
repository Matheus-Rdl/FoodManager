import { Heading, Stack, Text } from '@chakra-ui/react'
import SectionCard from '../layout/SectionCard.jsx'

export default function UnderConstruction({ title, description = 'Esta área está prevista no roadmap. As funcionalidades e os dados serão implementados em etapas posteriores.' }) {
  return (
    <SectionCard p={{ base: '5', md: '8' }}>
      <Stack gap="3">
        <Text color="brand.700" fontSize="xs" fontWeight="semibold" textTransform="uppercase">Em desenvolvimento</Text>
        <Heading as="h2" size="lg">{title}</Heading>
        <Text color="ink.secondary" maxW="640px">{description}</Text>
      </Stack>
    </SectionCard>
  )
}
