/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/pages/FinancialMovements.jsx
 * @module Financial
 * @layer UI
 * @description EN: Statement and transfers.
 *              PT: Extrato e transferências.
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
import { FiArrowDownLeft, FiArrowUpRight, FiRepeat, FiDollarSign, FiRotateCcw } from 'react-icons/fi'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import StatCard from '../../../components/global/indicators/StatCard.jsx'
import FilterBar from '../../../components/global/filters/FilterBar.jsx'
import Pagination from '../../../components/global/tables/Pagination.jsx'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'
import { paginateRows } from '../../../utils/pagination.js'
import { getAccountsView } from '../data/accountSession.js'
import { getMovementRows, filterMovements, summarizeMovements } from '../data/movements.js'
import { getFinancialOverviewDemo } from '../data/financialOverviewDemo.js'
import { launchSession } from '../data/launchSession.js'
import { useAccountSession } from '../hooks/useAccountSession.js'
import { useLaunchSession } from '../hooks/useLaunchSession.js'
import FinancialTransferDrawer from '../components/FinancialTransferDrawer.jsx'

const money = (amount) => formatIndicatorValue(amount / 100, 'currency')
const dateLabel = (date) => date.split('-').reverse().join('/')
const fieldStyle = { bg: 'surface.card', border: '1px solid', borderColor: 'surface.border', borderRadius: 'md', px: '3', py: '2', w: 'full', fontSize: 'sm' }
const typeLabels = { income: 'Receita', expense: 'Despesa', transfer: 'Transferência' }

export default function FinancialMovements() {
  const extraAccounts = useAccountSession()
  const extraRows = useLaunchSession()
  const { accounts } = getAccountsView(extraAccounts, extraRows)
  const [period, setPeriod] = useState(30)
  const [accountId, setAccountId] = useState('all')
  const [type, setType] = useState('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [drawer, setDrawer] = useState(null)
  const [notice, setNotice] = useState('')
  const allRows = getMovementRows({ period, accountId, extraAccounts, extraRows })
  const rows = filterMovements(allRows, { type, query })
  const totals = summarizeMovements(rows)
  const overview = getFinancialOverviewDemo(period, accountId, extraRows, extraAccounts)
  const paginated = paginateRows(rows, page, pageSize)
  function update(setter, value) { setter(value); setPage(1) }
  function save(draft) {
    const result = launchSession.transfer(draft)
    if (result.row) { setNotice(`Transferência registrada: ${result.row.id}.`); setPeriod(30); setAccountId('all'); setType('transfer'); setQuery(''); setPage(1) }
    return result
  }
  function reverse(id) {
    const result = launchSession.reverseTransfer(id)
    if (result.row) { setNotice(`Estorno registrado: ${result.row.id}. Original preservado.`); setPage(1) }
    return result
  }
  return (
    <Stack gap="5" minW="0">
      <Flex align={{ base: 'stretch', sm: 'center' }} direction={{ base: 'column', sm: 'row' }} justify="space-between" gap="3">
        <Box><Text as="h2" fontSize="xl" fontWeight="bold">Movimentações financeiras</Text><Text fontSize="sm" color="ink.secondary">Extrato de entradas, saídas e transferências entre contas.</Text></Box>
        <Button colorPalette="brand" type="button" onClick={() => { setNotice(''); setDrawer({}) }}><FiRepeat aria-hidden="true" /> Nova transferência</Button>
      </Flex>
      {notice && <Box role="status" bg="#EAF5ED" color="finance.income" p="3" borderRadius="md">{notice}</Box>}
      {drawer && <FinancialTransferDrawer accounts={accounts} reversal={drawer.reversal} onSave={save} onReverse={reverse} onClose={() => setDrawer(null)} />}
      <FilterBar label="Filtros do extrato financeiro">
        <Stack gap="1" minW={{ base: 'full', sm: '140px' }}><Box as="label" htmlFor="movement-period" fontSize="sm">Período</Box><Box as="select" id="movement-period" {...fieldStyle} value={period} onChange={(event) => update(setPeriod, Number(event.target.value))}><option value={30}>30 dias</option><option value={7}>7 dias</option></Box></Stack>
        <Stack gap="1" minW={{ base: 'full', sm: '200px' }}><Box as="label" htmlFor="movement-account" fontSize="sm">Conta / caixa</Box><Box as="select" id="movement-account" {...fieldStyle} value={accountId} onChange={(event) => update(setAccountId, event.target.value)}><option value="all">Todas as contas</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}</Box></Stack>
        <Stack gap="1" minW={{ base: 'full', sm: '150px' }}><Box as="label" htmlFor="movement-type" fontSize="sm">Tipo</Box><Box as="select" id="movement-type" {...fieldStyle} value={type} onChange={(event) => update(setType, event.target.value)}><option value="all">Todos</option>{Object.entries(typeLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</Box></Stack>
        <Stack gap="1" flex="1" minW={{ base: 'full', sm: '180px' }}><Box as="label" htmlFor="movement-search" fontSize="sm">Pesquisar</Box><Box as="input" id="movement-search" type="search" {...fieldStyle} value={query} placeholder="Descrição, conta ou referência" onChange={(event) => update(setQuery, event.target.value)} /></Stack>
        <Text fontSize="xs" color="ink.secondary">Período demonstrativo: {overview.rangeLabel}</Text>
      </FilterBar>
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap="3">
        <StatCard label="Entradas filtradas" value={totals.incoming / 100} format="currency" tone="income" icon={<FiArrowUpRight size={22} />} />
        <StatCard label="Saídas filtradas" value={totals.outgoing / 100} format="currency" tone="expense" icon={<FiArrowDownLeft size={22} />} />
        <StatCard label="Movimento líquido filtrado" value={totals.net / 100} format="currency" tone={totals.net < 0 ? 'expense' : 'neutral'} icon={<FiRepeat size={22} />} />
        <StatCard label="Saldo disponível" value={overview.balance / 100} format="currency" tone="neutral" icon={<FiDollarSign size={22} />} description="Posição da conta em 30/11, independente de pesquisa e tipo" />
      </SimpleGrid>
      <SectionCard title="Extrato consolidado" description="Somente operações liquidadas. Transferências aparecem em duas pontas, sem compor receitas e despesas.">
        <Box overflowX="auto"><Box as="table" w="full" minW="800px" fontSize="sm" style={{ borderCollapse: 'collapse' }}>
          <Box as="thead" bg="surface.canvas"><Box as="tr">{['Data', 'Descrição / referência', 'Conta', 'Tipo', 'Entrada', 'Saída', 'Ações'].map((label) => <Box as="th" key={label} scope="col" textAlign="left" p="3">{label}</Box>)}</Box></Box>
          <Box as="tbody">{paginated.rows.map((row) => <Box as="tr" key={row.id} borderBottom="1px solid" borderColor="surface.border">
            <Box as="td" p="3" whiteSpace="nowrap">{dateLabel(row.date)}</Box>
            <Box as="td" p="3"><Text fontWeight="medium">{row.description}</Text><Text fontSize="xs" color="ink.secondary">{row.reference}{row.counterpart ? ` · Contraparte: ${row.counterpart}` : ''}</Text>{row.reversalOf && <Text fontSize="xs" color="ink.secondary">Estorno de {row.reversalOf}</Text>}{row.reversed && <Text fontSize="xs" color="ink.secondary">Estornada</Text>}</Box>
            <Box as="td" p="3">{row.accountLabel}</Box><Box as="td" p="3" color={row.movementType === 'transfer' ? 'finance.transfer' : 'ink.primary'}>{typeLabels[row.movementType]}</Box>
            <Box as="td" p="3" color="finance.income" whiteSpace="nowrap">{row.direction === 'in' ? money(row.amount) : '—'}</Box><Box as="td" p="3" color="finance.expense" whiteSpace="nowrap">{row.direction === 'out' ? money(row.amount) : '—'}</Box>
            <Box as="td" p="3">{row.movementType === 'transfer' && !row.reversed && !row.reversalOf && (row.direction === 'out' || accountId !== 'all') ? <Button size="xs" variant="outline" colorPalette="brand" onClick={() => { setNotice(''); setDrawer({ reversal: row }) }}><FiRotateCcw aria-hidden="true" /> Estornar</Button> : '—'}</Box>
          </Box>)}</Box>
        </Box></Box>
        {!rows.length && <Text p="4" textAlign="center" color="ink.secondary">Nenhuma movimentação encontrada.</Text>}
        <Pagination total={rows.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(value) => update(setPageSize, value)} label="Paginação de movimentações" />
        <Text fontSize="xs" color="ink.secondary">Dados fictícios e não persistidos. Estorno de receitas, despesas e baixas ainda não disponível.</Text>
      </SectionCard>
    </Stack>
  )
}
