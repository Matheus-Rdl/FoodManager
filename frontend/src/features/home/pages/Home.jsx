import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import UnderConstruction from '../../../components/global/feedback/UnderConstruction.jsx'

export default function Home() {
  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <Box>
        <Text color="ink.secondary" fontSize="sm">FoodManager / Visão Geral</Text>
        <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} mt="2" letterSpacing="tight">Visão Geral</Heading>
        <Text color="ink.secondary" mt="2">Acompanhe a gestão do seu negócio em um só lugar.</Text>
      </Box>
      <UnderConstruction title="Bem-vindo ao FoodManager" description="A estrutura de navegação está pronta para receber os indicadores do seu estabelecimento nos próximos commits." />
      <Text color="ink.secondary" fontSize="xs">ERP Company · Sem dados financeiros reais</Text>
    </Stack>
  )
}
