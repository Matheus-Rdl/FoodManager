/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/pages/FinancialObligations.jsx
 * @module Financial
 * @layer UI
 * @description EN: Payables and receivables view.
 *              PT: Tela de contas a pagar e a receber.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { useContext } from 'react'
import { PageAccess } from '../../auth/services/pageAccess.js'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { routePaths } from '../../../layouts/components/navigation.js'
import { Box, Button, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { FiClock, FiDollarSign, FiCheckCircle, FiAlertCircle, FiPlus } from 'react-icons/fi'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import StatCard from '../../../components/global/indicators/StatCard.jsx'
import FilterBar from '../../../components/global/filters/FilterBar.jsx'
import Pagination from '../../../components/global/tables/Pagination.jsx'
import { paginateRows } from '../../../utils/pagination.js'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'
import { getAccountCatalog } from '../data/financialLaunchesDemo.js'
import { getObligations, filterObligations, summarizeObligations, obligationStatusLabels } from '../data/obligations.js'
import { launchSession } from '../data/launchSession.js'
import { useLaunchSession } from '../hooks/useLaunchSession.js'
import { useAccountSession } from '../hooks/useAccountSession.js'
import FinancialSettlementDrawer from '../components/FinancialSettlementDrawer.jsx'

const money = (cents) => formatIndicatorValue(cents / 100, 'currency')
const displayDate = (date) => date.split('-').reverse().join('/')
const fieldStyle = { bg: 'surface.card', color: 'ink.primary', border: '1px solid', borderColor: 'surface.border', borderRadius: 'md', px: '3', py: '2', w: 'full', fontSize: 'sm' }
const cell = { px: '3', py: '3', textAlign: 'left', borderBottom: '1px solid', borderColor: 'surface.border', fontSize: 'sm', verticalAlign: 'top' }
const tones = { settled: 'finance.income', overdue: 'finance.expense', pending: 'finance.pending' }

export default function FinancialObligations({ type }) {
  const pages = useContext(PageAccess)
  const income = type === 'income'
  const title = income ? 'Contas a receber' : 'Contas a pagar'
  const extraRows = useLaunchSession()
  const extraAccounts = useAccountSession()
  const [accountId, setAccountId] = useState('all')
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selected, setSelected] = useState(null)
  const [notice, setNotice] = useState('')
  const obligations = getObligations(extraRows)
  const rows = filterObligations(obligations, { type, accountId, status, query })
  const totals = summarizeObligations(rows)
  const pagination = paginateRows(rows, page, pageSize)
  const active = obligations.find(({ id }) => id === selected)
  function change(setter, value) { setter(value); setPage(1) }
  function clearFilters() { setAccountId('all'); setStatus('all'); setQuery(''); setPage(1) }
  function save(id, draft) {
    const result = launchSession.settle(id, draft)
    if (result.row) setNotice(`Baixa demonstrativa de ${money(result.row.amount)} registrada.`)
    return result
  }
  const cards = [
    ['Valor original', totals.original, 'neutral', FiDollarSign],
    [income ? 'Recebido' : 'Pago', totals.settled, income ? 'income' : 'expense', FiCheckCircle],
    ['Em aberto', totals.remaining, 'pending', FiClock],
    ['Vencido (parte do em aberto)', totals.overdue, 'expense', FiAlertCircle],
  ]
  return (
    <Stack gap="5" minW="0">
      <Flex align={{ base: 'stretch', sm: 'center' }} direction={{ base: 'column', sm: 'row' }} justify="space-between" gap="3">
        <Box><Text as="h2" fontSize="xl" fontWeight="bold">{title}</Text><Text color="ink.secondary" fontSize="sm">Controle de obrigações e baixas até 30/11/2026 (demonstração).</Text></Box>
        {pages.includes('launches') && <Button asChild colorPalette="brand"><Link to={routePaths.launches}><FiPlus aria-hidden="true" /> Ir para lançamentos</Link></Button>}
      </Flex>
      <Text fontSize="sm" color="ink.secondary">Cadastre novas obrigações em Lançamentos, escolhendo {income ? 'receita' : 'despesa'} e situação em aberto.</Text>
      {notice && <Box role="status" bg="#EAF5ED" color="finance.income" p="3" borderRadius="md">{notice}</Box>}
      {active && <FinancialSettlementDrawer key={active.id} obligation={active} onClose={() => setSelected(null)} onSave={save} />}
      <FilterBar label="Filtros de obrigações" actions={<Button type="button" variant="outline" colorPalette="brand" onClick={clearFilters}>Limpar filtros</Button>}>
        <Stack gap="1" flex="1" minW={{ base: 'full', sm: '200px' }}><Box as="label" htmlFor="obligation-query" fontSize="sm">Pesquisar</Box><Box as="input" type="search" id="obligation-query" value={query} onChange={(e) => change(setQuery, e.target.value)} placeholder="Descrição, categoria, conta..." {...fieldStyle} /></Stack>
        <Stack gap="1" minW={{ base: 'full', sm: '175px' }}><Box as="label" htmlFor="obligation-account" fontSize="sm">Conta / caixa</Box><Box as="select" id="obligation-account" value={accountId} onChange={(e) => change(setAccountId, e.target.value)} {...fieldStyle}><option value="all">Todas</option>{getAccountCatalog(extraAccounts).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</Box></Stack>
        <Stack gap="1" minW={{ base: 'full', sm: '175px' }}><Box as="label" htmlFor="obligation-status" fontSize="sm">Situação</Box><Box as="select" id="obligation-status" value={status} onChange={(e) => change(setStatus, e.target.value)} {...fieldStyle}><option value="all">Todas</option>{Object.entries(obligationStatusLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}<option value="partial">Parcialmente quitado</option></Box></Stack>
      </FilterBar>
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap="3">{cards.map(([label, value, tone, Icon]) => <StatCard key={label} label={label} value={value / 100} format="currency" tone={tone} icon={<Icon />} />)}</SimpleGrid>
      <SectionCard>
        <Stack gap="3">
          <Text as="h3" fontWeight="bold">Obrigações e histórico de baixas</Text>
          <Box overflowX="auto">
            <Box as="table" w="full" minW="850px" style={{ borderCollapse: 'collapse' }}>
              <Box as="thead" bg="surface.canvas"><Box as="tr">{['Descrição / conta','Vencimento','Valor original',income ? 'Recebido' : 'Pago','Em aberto','Situação','Ações'].map((label) => <Box as="th" key={label} scope="col" {...cell}>{label}</Box>)}</Box></Box>
              <Box as="tbody">
                {pagination.rows.map((row) => <Box as="tr" key={row.id}>
                  <Box as="td" {...cell}><Text fontWeight="semibold">{row.description}</Text><Text fontSize="xs" color="ink.secondary">{row.accountLabel} · {row.category}{row.subcategory ? ` / ${row.subcategory}` : ''}</Text>
                    {row.payments.length > 0 && <Box as="details" mt="2"><Box as="summary" cursor="pointer" color="brand.700">Histórico ({row.payments.length})</Box>{row.payments.map((payment) => <Box key={payment.id} borderLeft="2px solid" borderColor="surface.border" pl="2" mt="2"><Text fontSize="xs">{displayDate(payment.date)} · {money(payment.amount)} · {payment.paymentMethod}</Text>{payment.notes && <Text fontSize="xs" color="ink.secondary" overflowWrap="anywhere">{payment.notes}</Text>}</Box>)}</Box>}
                  </Box>
                  <Box as="td" {...cell} whiteSpace="nowrap">{displayDate(row.dueDate)}</Box><Box as="td" {...cell} whiteSpace="nowrap">{money(row.amount)}</Box><Box as="td" {...cell} whiteSpace="nowrap">{money(row.paidAmount)}</Box><Box as="td" {...cell} fontWeight="semibold" whiteSpace="nowrap">{money(row.remaining)}</Box>
                  <Box as="td" {...cell} color={tones[row.status]}><Text fontWeight="medium">{obligationStatusLabels[row.status]}</Text>{row.paidAmount > 0 && row.remaining > 0 && <Text fontSize="xs">Baixa parcial</Text>}</Box>
                  <Box as="td" {...cell}>{row.remaining > 0 ? <Button size="sm" colorPalette="brand" onClick={() => setSelected(row.id)}>{income ? 'Receber' : 'Pagar'}</Button> : <Text fontSize="xs" color="ink.secondary">Quitado</Text>}</Box>
                </Box>)}
                {!pagination.rows.length && <Box as="tr"><Box as="td" {...cell} colSpan={7} textAlign="center">Nenhuma obrigação neste recorte.</Box></Box>}
              </Box>
            </Box>
          </Box>
          <Pagination total={rows.length} page={pagination.page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} label={`Paginação: ${title}`} />
        </Stack>
      </SectionCard>
    </Stack>
  )
}
