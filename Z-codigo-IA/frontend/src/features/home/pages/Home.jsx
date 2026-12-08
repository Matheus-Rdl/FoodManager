import { Stack, Text } from '@chakra-ui/react'
import PageHeader from '../../../components/global/layout/PageHeader.jsx'
import UnderConstruction from '../../../components/global/feedback/UnderConstruction.jsx'

export default function Home() {
  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <PageHeader breadcrumb="FoodManager / Visão Geral" title="Visão Geral" description="Acompanhe a gestão do seu negócio em um só lugar." />
      <UnderConstruction title="Bem-vindo ao FoodManager" description="A estrutura de navegação está pronta para receber os indicadores do seu estabelecimento nos próximos commits." />
      <Text color="ink.secondary" fontSize="xs">ERP Company · Sem dados financeiros reais</Text>
    </Stack>
  )
}
