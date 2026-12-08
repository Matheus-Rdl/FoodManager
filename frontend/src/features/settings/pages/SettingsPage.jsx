import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import UnderConstruction from '../../../components/global/feedback/UnderConstruction.jsx'

export default function SettingsPage() {
  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <Box>
        <Text color="ink.secondary" fontSize="sm">FoodManager / Configurações</Text>
        <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} mt="2" letterSpacing="tight">Configurações</Heading>
        <Text color="ink.secondary" mt="2">Organização e controle do seu negócio.</Text>
      </Box>
      <UnderConstruction title="Configurações" />
      <Text color="ink.secondary" fontSize="xs">ERP Company · Sem dados financeiros reais</Text>
    </Stack>
  )
}
