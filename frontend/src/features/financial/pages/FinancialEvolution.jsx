/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/pages/FinancialEvolution.jsx
 * @module Financial
 * @layer UI
 * @description EN: Financial trend view.
 *              PT: Tela de evolução financeira.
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
import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { FiArrowDownLeft, FiArrowUpRight, FiBarChart2, FiPieChart } from 'react-icons/fi'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import StatCard from '../../../components/global/indicators/StatCard.jsx'
import FilterBar from '../../../components/global/filters/FilterBar.jsx'
import CashFlowChart from '../../../components/global/charts/CashFlowChart.jsx'
import BreakdownDonut from '../../../components/global/charts/BreakdownDonut.jsx'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'
import { getAccountCatalog } from '../data/financialLaunchesDemo.js'
import { getFinancialEvolution, evolutionPeriods } from '../data/financialEvolution.js'
import { useLaunchSession } from '../hooks/useLaunchSession.js'
import { useAccountSession } from '../hooks/useAccountSession.js'

const money = (cents) => formatIndicatorValue(cents === null ? null : cents / 100, 'currency')
const percent = (value) => formatIndicatorValue(value, 'percent')
const signedMoney = (value) => value > 0 ? `+${money(value)}` : money(value)
const signedPercent = (value) => value > 0 ? `+${percent(value)}` : percent(value)
const fieldStyle = { bg: 'surface.card', color: 'ink.primary', border: '1px solid', borderColor: 'surface.border', borderRadius: 'md', px: '3', py: '2', w: 'full', fontSize: 'sm' }
const metricLabels = [['received', 'Receitas recebidas'], ['paid', 'Despesas pagas'], ['result', 'Resultado de caixa']]

function ComparisonTable({ title, rows, hasPrevious, description }) {
  const columns = hasPrevious ? ['Indicador / categoria', 'Atual', 'Anterior', 'Diferença', 'Variação'] : ['Indicador / categoria', 'Atual']
  return (
    <SectionCard title={title} description={description}>
      {rows.length === 0 ? <Text color="ink.secondary" fontSize="sm">Sem valores no recorte.</Text> : (
        <Box overflowX="auto">
          <Box as="table" w="full" minW={hasPrevious ? '600px' : '260px'} fontSize="sm" style={{ borderCollapse: 'collapse' }}>
            <Box as="thead" bg="surface.canvas"><Box as="tr">{columns.map((label, index) => <Box as="th" key={label} scope="col" p="3" textAlign={index ? 'right' : 'left'}>{label}</Box>)}</Box></Box>
            <Box as="tbody">{rows.map((row) => <Box as="tr" key={row.label} borderBottom="1px solid" borderColor="surface.border">
              <Box as="th" scope="row" textAlign="left" fontWeight="medium" p="3">{row.label}</Box>
              <Box as="td" p="3" textAlign="right" whiteSpace="nowrap">{money(row.amount)}</Box>
              {hasPrevious && <><Box as="td" p="3" textAlign="right" whiteSpace="nowrap">{money(row.previousAmount)}</Box><Box as="td" p="3" textAlign="right" whiteSpace="nowrap">{signedMoney(row.difference)}</Box><Box as="td" p="3" textAlign="right" whiteSpace="nowrap">{signedPercent(row.rate)}</Box></>}
            </Box>)}</Box>
          </Box>
        </Box>
      )}
      {hasPrevious && <Text fontSize="xs" color="ink.secondary">— indica variação percentual indisponível quando a base anterior é zero ou negativa.</Text>}
    </SectionCard>
  )
}

export default function FinancialEvolution() {
  const [period, setPeriod] = useState(15)
  const [accountId, setAccountId] = useState('all')
  const extraRows = useLaunchSession()
  const extraAccounts = useAccountSession()
  const accounts = getAccountCatalog(extraAccounts)
  const { current, previous, comparison, incomeComparison, expenseComparison } = getFinancialEvolution({ period, accountId, extraRows, extraAccounts })
  const metricRows = metricLabels.map(([key, label]) => ({ label, amount: current[key], previousAmount: previous?.[key] ?? null, ...comparison[key] }))
  return (
    <Stack gap="5" minW="0">
      <Box><Text as="h2" fontSize="xl" fontWeight="bold">Evolução financeira</Text><Text fontSize="sm" color="ink.secondary">Compare os fluxos de caixa e a composição dos recebimentos e pagamentos.</Text></Box>
      <FilterBar label="Filtros de evolução financeira">
        <Stack gap="1" minW={{ base: 'full', sm: '180px' }}>
          <Box as="label" htmlFor="evolution-period" fontSize="sm">Período</Box>
          <Box as="select" id="evolution-period" {...fieldStyle} value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
            {evolutionPeriods.map((value) => <option key={value} value={value}>{value} dias{value === 30 ? ' (mês completo)' : ''}</option>)}
          </Box>
        </Stack>
        <Stack gap="1" minW={{ base: 'full', sm: '220px' }}>
          <Box as="label" htmlFor="evolution-account" fontSize="sm">Conta / caixa</Box>
          <Box as="select" id="evolution-account" {...fieldStyle} value={accountId} onChange={(event) => setAccountId(event.target.value)}>
            <option value="all">Todas as contas</option>{accounts.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </Box>
        </Stack>
        <Text fontSize="xs" color="ink.secondary" role="status">Atual: {current.rangeLabel}. {previous ? `Anterior: ${previous.rangeLabel}.` : 'Sem dados do mês anterior.'}</Text>
      </FilterBar>
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} gap="3">
        <StatCard label="Receitas recebidas" value={current.received / 100} format="currency" tone="income" icon={<FiArrowUpRight size={22} />} />
        <StatCard label="Despesas pagas" value={current.paid / 100} format="currency" tone="expense" icon={<FiArrowDownLeft size={22} />} />
        <StatCard label="Resultado de caixa" value={current.result / 100} format="currency" tone={current.result >= 0 ? 'income' : 'expense'} icon={<FiBarChart2 size={22} />} description="Recebimentos menos pagamentos; não é lucro contábil." />
        <StatCard label="Margem de caixa" value={current.cashMargin} format="percent" tone="neutral" icon={<FiPieChart size={22} />} description={`Resultado / recebimentos${previous ? ` · anterior: ${percent(previous.cashMargin)}` : ''}`} />
        <StatCard label="Despesas sobre receitas" value={current.expenseRatio} format="percent" tone="neutral" icon={<FiPieChart size={22} />} description={`Pagamentos / recebimentos${previous ? ` · anterior: ${percent(previous.expenseRatio)}` : ''}`} />
      </SimpleGrid>
      <SectionCard title="Evolução no período" description={current.rangeLabel}><CashFlowChart bars={current.bars} /></SectionCard>
      {previous && <SectionCard title="Comparação entre períodos" description="Intervalos consecutivos de mesma duração, na mesma escala."><CashFlowChart bars={[{ label: 'Anterior', received: previous.received, paid: previous.paid }, { label: 'Atual', received: current.received, paid: current.paid }]} /></SectionCard>}
      <ComparisonTable title="Comparativo financeiro" rows={metricRows} hasPrevious={Boolean(previous)} description={previous ? `${previous.rangeLabel} × ${current.rangeLabel}` : 'Novembro completo. Não há registros anteriores disponíveis para comparação.'} />
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap="4">
        <SectionCard title="Receitas por categoria" description="Recebimentos no período atual."><BreakdownDonut items={current.incomeCategories} total={current.received} totalLabel="Receitas" /></SectionCard>
        <SectionCard title="Despesas por categoria" description="Pagamentos no período atual."><BreakdownDonut items={current.expenseCategories} total={current.paid} totalLabel="Despesas" /></SectionCard>
      </SimpleGrid>
      <ComparisonTable title="Análise de receitas por categoria" rows={incomeComparison} hasPrevious={Boolean(previous)} />
      <ComparisonTable title="Análise de despesas por categoria" rows={expenseComparison} hasPrevious={Boolean(previous)} />
      <SectionCard title="Origem dos registros" description="Classificação pela origem do lançamento, não pelo canal de venda.">
        {current.origins.length === 0 ? <Text fontSize="sm" color="ink.secondary">Sem movimentações liquidadas.</Text> : current.origins.map((origin) => <Flex key={origin.label} direction={{ base: 'column', sm: 'row' }} justify="space-between" gap="2" py="2" borderBottom="1px solid" borderColor="surface.border"><Text fontSize="sm" fontWeight="medium">{origin.label}</Text><Flex gap="4" wrap="wrap"><Text fontSize="sm" color="finance.income">Receitas: {money(origin.received)}</Text><Text fontSize="sm" color="finance.expense">Despesas: {money(origin.paid)}</Text></Flex></Flex>)}
      </SectionCard>
      <Text fontSize="xs" color="ink.secondary">Dados fictícios de novembro de 2026. Inclui somente receitas e despesas liquidadas (incluindo baixas). Exclui transferências, saldos iniciais e previsões em aberto. Percentuais de caixa não equivalem a indicadores de lucro contábil.</Text>
    </Stack>
  )
}
