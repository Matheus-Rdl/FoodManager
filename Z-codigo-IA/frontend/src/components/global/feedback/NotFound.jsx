import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import { Link } from 'react-router-dom'
import { routePaths } from '../../../layouts/components/navigation.js'

export default function NotFound() {
  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <Box bg="surface.card" border="1px solid" borderColor="surface.border" borderRadius="xl" p={{ base: '5', md: '8' }}>
        <Stack gap="3" align="start">
          <Text color="brand.700" fontSize="sm" fontWeight="semibold">404</Text>
          <Heading as="h1" size="lg">Página não encontrada</Heading>
          <Text color="ink.secondary">O endereço informado não corresponde a uma área disponível do FoodManager.</Text>
          <Box asChild color="brand.700" fontWeight="semibold" textDecoration="underline"><Link to={routePaths.overview}>Voltar à Visão Geral</Link></Box>
        </Stack>
      </Box>
    </Stack>
  )
}
