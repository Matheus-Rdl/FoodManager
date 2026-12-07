import { Box, Flex, Heading, SimpleGrid, Stack, Text } from '@chakra-ui/react'

const palette = [
  { label: 'Terracota', token: 'brand.600', hex: '#A83F28' },
  { label: 'Destaque', token: 'brand.400', hex: '#DD7449' },
  { label: 'Bege', token: 'surface.sidebar', hex: '#EAD8C5' },
  { label: 'Fundo', token: 'surface.canvas', hex: '#FAF7F2' },
]

function App() {
  return (
    <Flex as="main" minH="100dvh" align="center" justify="center" px={{ base: '4', md: '10' }} py="10">
      <Stack w="full" maxW="760px" gap="6">
        <Flex align="center" gap="3">
          <Box as="img" src="/foodmanager.svg" alt="" boxSize="48px" />
          <Text fontSize="2xl" fontWeight="bold" letterSpacing="tight">
            Food<Box as="span" color="brand.600">Manager</Box>
          </Text>
        </Flex>
        <Box bg="surface.card" border="1px solid" borderColor="surface.border" borderRadius="2xl" p={{ base: '6', md: '10' }}>
          <Stack gap="4">
            <Text color="brand.700" fontSize="sm" fontWeight="semibold">FUNDAÇÃO DO FRONTEND · ETAPA 02</Text>
            <Heading as="h1" fontSize={{ base: '3xl', md: '4xl' }} lineHeight="1.15" letterSpacing="tight">Bem-vindo ao FoodManager</Heading>
            <Text color="ink.secondary" maxW="520px">Gestão empresarial para o setor alimentício. Esta tela temporária confirma a base visual do sistema antes da construção da navegação e dos módulos.</Text>
            <Box h="1px" bg="surface.border" my="2" />
            <Heading as="h2" fontSize="lg">Identidade visual</Heading>
            <SimpleGrid columns={{ base: 2, sm: 4 }} gap="3">
              {palette.map(({ label, token, hex }) => (
                <Stack key={token} gap="1">
                  <Box bg={token} h="64px" borderRadius="lg" border="1px solid" borderColor="surface.border" />
                  <Text fontSize="sm" fontWeight="medium">{label}</Text>
                  <Text color="ink.secondary" fontSize="xs">{hex}</Text>
                </Stack>
              ))}
            </SimpleGrid>
          </Stack>
        </Box>
        <Text color="ink.secondary" fontSize="sm">ERP Company · Ambiente de desenvolvimento · Sem dados financeiros reais</Text>
      </Stack>
    </Flex>
  )
}

export default App
