import { Box, Heading, Stack, Text } from '@chakra-ui/react'

export default function UnderConstruction({ title, description = 'Esta área está prevista no roadmap. As funcionalidades e os dados serão implementados em etapas posteriores.' }) {
  return (
    <Box bg="surface.card" border="1px solid" borderColor="surface.border" borderRadius="xl" p={{ base: '5', md: '8' }}>
      <Stack gap="3">
        <Text color="brand.700" fontSize="xs" fontWeight="semibold" textTransform="uppercase">Em desenvolvimento · Etapa 05</Text>
        <Heading as="h2" size="lg">{title}</Heading>
        <Text color="ink.secondary" maxW="640px">{description}</Text>
      </Stack>
    </Box>
  )
}
