/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/pages/FinancialOverview.jsx
 * @module Financial
 * @layer UI
 * @description EN: Financial overview.
 *              PT: Visão geral financeira.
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
import { useAccountSession } from '../hooks/useAccountSession.js'
import { getAccountCatalog } from '../data/financialLaunchesDemo.js'
import { useLaunchSession } from '../hooks/useLaunchSession.js'
import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { FiArrowDownLeft, FiArrowUpRight, FiBarChart2, FiCalendar, FiClock, FiDollarSign, FiInbox } from 'react-icons/fi'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import StatCard from '../../../components/global/indicators/StatCard.jsx'
import FilterBar from '../../../components/global/filters/FilterBar.jsx'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'
import CashFlowChart from '../../../components/global/charts/CashFlowChart.jsx'
import BreakdownDonut from '../../../components/global/charts/BreakdownDonut.jsx'
import { getFinancialOverviewDemo } from '../data/financialOverviewDemo.js'

const money = (cents) => formatIndicatorValue(cents / 100, 'currency')
const fieldStyle = { bg: 'surface.card', color: 'ink.primary', border: '1px solid', borderColor: 'surface.border', borderRadius: 'md', px: '3', py: '2', w: 'full', fontSize: 'sm' }

export default function FinancialOverview() {
  const [period, setPeriod] = useState(30)
  const [account, setAccount] = useState('all')
  const extraRows = useLaunchSession()
  const extraAccounts = useAccountSession()
  const accounts = getAccountCatalog(extraAccounts)
  const demo = getFinancialOverviewDemo(period, account, extraRows, extraAccounts)
  const indicators = [
    ['Receitas recebidas', demo.received, 'income', FiArrowUpRight, 'Entradas efetivamente recebidas no período'],
    ['Despesas pagas', demo.paid, 'expense', FiArrowDownLeft, 'Saídas efetivamente pagas no período'],
    ['Resultado de caixa', demo.result, demo.result >= 0 ? 'income' : 'expense', FiBarChart2, 'Recebimentos menos pagamentos; não é lucro'],
    ['Saldo disponível', demo.balance, 'neutral', FiDollarSign, `Saldo em ${demo.snapshotLabel}`],
    ['Contas a pagar', demo.payable, 'pending', FiClock, `Em aberto em ${demo.snapshotLabel}`],
    ['Contas a receber', demo.receivable, 'pending', FiInbox, `Em aberto em ${demo.snapshotLabel}`],
  ]
  return (
    <Stack gap="5">
      <FilterBar label="Filtros da visão geral financeira">
        <Stack gap="1" minW={{ base: 'full', sm: '180px' }}>
          <Flex align="center" gap="2" color="ink.secondary"><FiCalendar aria-hidden="true" /><Box as="label" htmlFor="financial-period" fontSize="sm">Período</Box></Flex>
          <Box as="select" id="financial-period" value={period} onChange={(event) => setPeriod(Number(event.target.value))} {...fieldStyle}>
            <option value={7}>7 dias</option><option value={30}>30 dias</option>
          </Box>
        </Stack>
        <Stack gap="1" minW={{ base: 'full', sm: '220px' }}>
          <Box as="label" htmlFor="financial-account" fontSize="sm" color="ink.secondary">Conta / caixa</Box>
          <Box as="select" id="financial-account" value={account} onChange={(event) => setAccount(event.target.value)} {...fieldStyle}>
            <option value="all">Todas as contas</option>
            {accounts.map(({ id, label }) => <option value={id} key={id}>{label}</option>)}
          </Box>
        </Stack>
        <Text alignSelf="center" fontSize="xs" color="ink.secondary" role="status">Período fictício: {demo.rangeLabel}</Text>
      </FilterBar>
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} gap="3">
        {indicators.map(([label, value, tone, Icon, description]) => (
          <StatCard key={label} label={label} value={value / 100} format="currency" tone={tone} icon={<Icon size={22} />} description={description} />
        ))}
      </SimpleGrid>
      <SectionCard title="Evolução financeira" description="Recebimentos e pagamentos no período selecionado.">
        <CashFlowChart bars={demo.bars} />
      </SectionCard>
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap="4">
        <SectionCard title="Receitas por categoria" description="Distribuição demonstrativa dos recebimentos.">
          <BreakdownDonut items={demo.incomeCategories} total={demo.received} totalLabel="Receitas" />
        </SectionCard>
        <SectionCard title="Despesas por categoria" description="Distribuição demonstrativa dos pagamentos.">
          <BreakdownDonut items={demo.expenseCategories} total={demo.paid} totalLabel="Despesas" />
        </SectionCard>
        <SectionCard title="Saldos por conta" description={`Posição demonstrativa em ${demo.snapshotLabel}.`}>
          <Stack as="ul" gap="2" listStyleType="none" m="0" p="0">
            {demo.accounts.map(({ id, label, balance }) => <Flex as="li" key={id} justify="space-between" align="center" gap="3" borderBottom="1px solid" borderColor="surface.border" py="2"><Text fontSize="sm" color="ink.secondary">{label}</Text><Text fontWeight="semibold" fontVariantNumeric="tabular-nums">{money(balance)}</Text></Flex>)}
          </Stack>
          <Flex justify="space-between" gap="3" wrap="wrap"><Text fontWeight="medium">Total disponível</Text><Text fontWeight="bold">{money(demo.balance)}</Text></Flex>
        </SectionCard>
        <SectionCard title="Resumo de caixa" description="Conciliação do recorte selecionado; não representa lucro contábil.">
          {[["Saldo inicial", demo.opening], ["Recebimentos", demo.received], ["Pagamentos", -demo.paid], ["Transferências recebidas", demo.transferIn], ["Transferências enviadas", -demo.transferOut], ["Saldo final", demo.balance]].map(([label, value]) => <Flex key={label} justify="space-between" gap="3" borderBottom="1px solid" borderColor="surface.border" py="2"><Text fontSize="sm" color="ink.secondary">{label}</Text><Text fontWeight="medium" fontVariantNumeric="tabular-nums">{money(value)}</Text></Flex>)}
          <Text fontSize="xs" color="ink.secondary">Obrigações em aberto não alteram o saldo até a liquidação. Transferências não são receitas nem despesas. O período modifica os fluxos e o saldo inicial, não a posição final na data fixa da demonstração.</Text>
        </SectionCard>
      </SimpleGrid>
    </Stack>
  )
}
