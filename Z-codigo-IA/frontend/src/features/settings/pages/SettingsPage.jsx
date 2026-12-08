import { Stack, Text } from '@chakra-ui/react'
import PageHeader from '../../../components/global/layout/PageHeader.jsx'
import UnderConstruction from '../../../components/global/feedback/UnderConstruction.jsx'

export default function SettingsPage() {
  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <PageHeader breadcrumb="FoodManager / Configurações" title="Configurações" description="Organização e controle do seu negócio." />
      <UnderConstruction title="Configurações" />
      <Text color="ink.secondary" fontSize="xs">ERP Company · Sem dados financeiros reais</Text>
    </Stack>
  )
}
