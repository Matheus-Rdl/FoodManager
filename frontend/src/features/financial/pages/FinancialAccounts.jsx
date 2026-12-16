/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/pages/FinancialAccounts.jsx
 * @module Financial
 * @layer UI
 * @description EN: Accounts and cash registers.
 *              PT: Contas e caixas.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { useState } from 'react'
import { Box, Button, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { FiPlus, FiDollarSign, FiLayers, FiAlertCircle } from 'react-icons/fi'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import StatCard from '../../../components/global/indicators/StatCard.jsx'
import FinancialAccountCard from '../components/FinancialAccountCard.jsx'
import FinancialAccountDrawer from '../components/FinancialAccountDrawer.jsx'
import { accountSession, getAccountsView } from '../data/accountSession.js'
import { useAccountSession } from '../hooks/useAccountSession.js'
import { useLaunchSession } from '../hooks/useLaunchSession.js'

export default function FinancialAccounts() {
  const extraAccounts = useAccountSession()
  const extraRows = useLaunchSession()
  const view = getAccountsView(extraAccounts, extraRows)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notice, setNotice] = useState('')
  function save(draft) {
    const result = accountSession.add(draft)
    if (result.account) setNotice(`Conta demonstrativa cadastrada: ${result.account.label}.`)
    return result
  }
  return (
    <Stack gap="5" minW="0">
      <Flex align={{ base: 'stretch', sm: 'center' }} direction={{ base: 'column', sm: 'row' }} justify="space-between" gap="3">
        <Box><Text as="h2" fontSize="xl" fontWeight="bold">Contas financeiras</Text><Text color="ink.secondary" fontSize="sm">Gerencie contas e caixas do estabelecimento.</Text></Box>
        <Button type="button" colorPalette="brand" onClick={() => { setNotice(''); setDrawerOpen(true) }}><FiPlus aria-hidden="true" /> Nova conta</Button>
      </Flex>
      {notice && <Box role="status" bg="#EAF5ED" color="finance.income" borderRadius="md" p="3" fontSize="sm">{notice}</Box>}
      {drawerOpen && <FinancialAccountDrawer onSave={save} onClose={() => setDrawerOpen(false)} />}
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} gap="3">
        <StatCard label="Saldo consolidado" value={view.balance / 100} format="currency" tone={view.balance < 0 ? 'expense' : 'income'} icon={<FiDollarSign size={22} />} description="Posição em 30/11/2026" />
        <StatCard label="Contas cadastradas" value={view.accounts.length} icon={<FiLayers size={22} />} description="Contas disponíveis na demonstração" />
        <StatCard label="Contas com saldo negativo" value={view.negativeCount} tone={view.negativeCount ? 'expense' : 'neutral'} icon={<FiAlertCircle size={22} />} description="Atenção ao saldo de cada conta" />
      </SimpleGrid>
      <SectionCard title="Contas e caixas" description="Saldos calculados a partir do saldo inicial, dos lançamentos liquidados e das transferências, sem incluir obrigações em aberto.">
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="3">{view.accounts.map((account) => <FinancialAccountCard key={account.id} account={account} />)}</SimpleGrid>
        <Text fontSize="xs" color="ink.secondary">Cadastro demonstrativo em memória. Transferências estão disponíveis em Movimentações. Edição e inativação ainda não estão disponíveis. Os saldos não representam valores reais.</Text>
      </SectionCard>
    </Stack>
  )
}
