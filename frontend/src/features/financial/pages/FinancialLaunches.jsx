/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/pages/FinancialLaunches.jsx
 * @module Financial
 * @layer UI
 * @description EN: Financial entries.
 *              PT: Lançamentos financeiros.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { useContext, useEffect, useRef } from 'react'
import { catalogs, financialOptions } from '../../settings/services/catalogs.js'
import { PageAccess } from '../../auth/services/pageAccess.js'
import { Link } from 'react-router-dom'
import { useCategorySession } from '../hooks/useCategorySession.js'
import { getRootCategories, getSubcategories } from '../data/categoryCatalog.js'
import { useState } from 'react'
import FinancialLaunchDrawer from '../components/FinancialLaunchDrawer.jsx'
import { launchSession } from '../data/launchSession.js'
import { useAccountSession } from '../hooks/useAccountSession.js'
import { useLaunchSession } from '../hooks/useLaunchSession.js'
import { Box, Button, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { FiArrowDownLeft, FiArrowUpRight, FiClock, FiPlus, FiTrendingUp } from 'react-icons/fi'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import StatCard from '../../../components/global/indicators/StatCard.jsx'
import FilterBar from '../../../components/global/filters/FilterBar.jsx'
import Pagination from '../../../components/global/tables/Pagination.jsx'
import { categoriesForFilter, filterLaunchRows, launchSortOptions, newLaunchFilters } from '../data/launchFilters.js'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'
import { getAccountCatalog, getFinancialLaunchesDemo, launchStatusLabels, launchTypeLabels, paginateLaunches, summarizeLaunches } from '../data/financialLaunchesDemo.js'

const money = (cents) => formatIndicatorValue(cents / 100, 'currency')
const displayDate = (value) => value ? value.split('-').reverse().join('/') : '—'
const fieldStyle = { bg: 'surface.card', color: 'ink.primary', border: '1px solid', borderColor: 'surface.border', borderRadius: 'md', px: '3', py: '2', w: 'full', fontSize: 'sm' }
const cell = { px: '3', py: '3', textAlign: 'left', borderBottom: '1px solid', borderColor: 'surface.border', fontSize: 'sm', verticalAlign: 'middle' }
const statusColors = { settled: ['finance.income', '#EAF5ED'], pending: ['finance.pending', '#FFF3DE'], overdue: ['finance.expense', '#FCE8E6'] }

function SelectField({ id, label, value, onChange, children }) {
  return (
    <Stack gap="1" minW={{ base: 'full', sm: '175px' }}>
      <Box as="label" htmlFor={id} fontSize="sm" color="ink.secondary">{label}</Box>
      <Box as="select" id={id} value={value} onChange={(event) => onChange(event.target.value)} {...fieldStyle}>{children}</Box>
    </Stack>
  )
}

export default function FinancialLaunches() {
  const pages = useContext(PageAccess)
  const [period, setPeriod] = useState(30)
  const [accountId, setAccountId] = useState('all')
  const [type, setType] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [filters, setFilters] = useState(newLaunchFilters)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const extraRows = useLaunchSession()
  const extraAccounts = useAccountSession()
  const demoCategories = useCategorySession()
  const live = import.meta.env.MODE !== 'demonstracao'
  const [source,setSource] = useState(null)
  const [loadingCatalog,setLoadingCatalog] = useState(false)
  const controller = useRef(null)
  useEffect(() => () => controller.current?.abort(), [])
  const extraCategories = live ? source?.active ?? [] : demoCategories
  const categoryLabels = kind => [...new Set([...categoriesForFilter(kind,extraCategories),
    ...extraRows.filter(r => r.category && (kind === 'all' || r.type === kind)).map(r => r.category)])]
  async function openLaunch() {
    if (!live) { setDrawerOpen(true); return }
    setLoadingCatalog(true)
    setNotice('')
    controller.current = new AbortController()
    try {
      const data = await catalogs(null,AbortSignal.any([controller.current.signal,AbortSignal.timeout(12000)]))
      const active = financialOptions(data.entries)
      setSource({active,revision:data.revision})
      if (!active.length) {
        setNotice(data.rights.includes('income_category') ? 'Cadastre uma categoria ativa em Configurações antes de lançar.' : 'Sem acesso às categorias financeiras.')
        return
      }
      setDrawerOpen(true)
    } catch { setNotice('Não foi possível carregar as categorias da unidade. Confira a conexão e as permissões.') }
    finally { setLoadingCatalog(false) }
  }
  const filterSubcategories = getRootCategories(type, extraCategories)
    .filter(({ label }) => filters.category === 'all' || label === filters.category)
    .flatMap((parent) => getSubcategories(parent.id, extraCategories).map((entry) => ({ ...entry, parentLabel: parent.label })))
  const accounts = getAccountCatalog(extraAccounts)
  const baseRows = getFinancialLaunchesDemo({ period, accountId, type, extraRows, extraAccounts })
  const rows = filterLaunchRows(baseRows, filters)
  const origins = [...new Set(getFinancialLaunchesDemo({ extraRows, extraAccounts }).map(({ origin }) => origin))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const totals = summarizeLaunches(rows)
  const pagination = paginateLaunches(rows, page, pageSize)
  const cards = [
    ['Receitas recebidas', totals.received, 'income', FiArrowUpRight],
    ['Despesas pagas', totals.paid, 'expense', FiArrowDownLeft],
    ['Contas a receber em aberto', totals.receivable, 'pending', FiClock],
    ['Contas a pagar em aberto', totals.payable, 'pending', FiClock],
    ['Resultado de caixa', totals.result, totals.result >= 0 ? 'income' : 'expense', FiTrendingUp],
  ]
  function changeFilter(setter, value) {
    setter(value)
    setPage(1)
  }
  function changeAdvanced(key, value) {
    setFilters((previous) => ({ ...previous, [key]: value, ...(key === 'category' ? { subcategoryId: 'all' } : {}) }))
    setPage(1)
  }
  function changeType(value) {
    setType(value)
    setFilters((previous) => ({ ...previous, category: categoryLabels(value).includes(previous.category) ? previous.category : 'all', subcategoryId: 'all' }))
    setPage(1)
  }
  function clearFilters() {
    setPeriod(30)
    setAccountId('all')
    setType('all')
    setFilters(newLaunchFilters())
    setPage(1)
  }
  async function saveLaunch(draft) {
    if (live) {
      const fresh = await catalogs(null,AbortSignal.any([controller.current.signal,AbortSignal.timeout(12000)]))
      if (fresh.revision !== source.revision || !fresh.rights.includes('income_category')) {
        return {errors:{category:'O catálogo mudou. Feche e abra o lançamento para revisar as opções.'}}
      }
    }
    const result = launchSession.add(draft,live ? source : demoCategories)
    if (result.row) {
      clearFilters()
      const all = filterLaunchRows(getFinancialLaunchesDemo({ extraRows: launchSession.getSnapshot(), extraAccounts }))
      setPage(Math.floor(all.findIndex(({ id }) => id === result.row.id) / pageSize) + 1)
      setNotice(`Lançamento demonstrativo salvo: ${result.row.description}.`)
    }
    return result
  }
  return (
    <Stack gap="5" minW="0">
      <Flex align={{ base: 'stretch', sm: 'center' }} direction={{ base: 'column', sm: 'row' }} justify="space-between" gap="3">
        <Box><Text as="h2" fontSize="xl" fontWeight="bold">Lançamentos financeiros</Text><Text color="ink.secondary" fontSize="sm">Receitas, despesas e obrigações do estabelecimento.</Text></Box>
        <Stack align={{ base: 'start', sm: 'end' }} gap="1">
          <Button type="button" colorPalette="brand" disabled={loadingCatalog} onClick={openLaunch}><FiPlus aria-hidden="true" /> Novo lançamento</Button>
          <Text fontSize="xs" color="ink.secondary">Somente em memória, sem dados reais.</Text>
          {pages.includes('settings') && <Box asChild color="brand.700" fontSize="sm" textDecoration="underline"><Link to="/configuracoes/categorias">Gerenciar categorias</Link></Box>}
        </Stack>
      </Flex>
      {notice && <Box role="status" bg="#EAF5ED" color="finance.income" borderRadius="md" p="3" fontSize="sm">{notice}</Box>}
      {drawerOpen && <FinancialLaunchDrawer accounts={accounts} extraCategories={live ? source : demoCategories} onSave={saveLaunch} onClose={() => setDrawerOpen(false)} />}
      <FilterBar label="Filtros de lançamentos" actions={<Button type="button" variant="outline" colorPalette="brand" onClick={clearFilters}>Limpar filtros</Button>}>
        <Stack gap="1" flex="1" minW={{ base: 'full', sm: '240px' }}>
          <Box as="label" htmlFor="launch-search" fontSize="sm" color="ink.secondary">Pesquisar</Box>
          <Box as="input" type="search" id="launch-search" placeholder="Descrição, categoria, conta..." value={filters.query} onChange={(event) => changeAdvanced('query', event.target.value)} {...fieldStyle} />
        </Stack>
        <SelectField id="launch-period" label="Período fictício" value={period} onChange={(value) => changeFilter(setPeriod, Number(value))}>
          <option value={7}>Últimos 7 dias de novembro</option><option value={30}>Novembro de 2026</option>
        </SelectField>
        <SelectField id="launch-account" label="Conta / caixa" value={accountId} onChange={(value) => changeFilter(setAccountId, value)}>
          <option value="all">Todas as contas</option>{accounts.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </SelectField>
        <SelectField id="launch-type" label="Tipo" value={type} onChange={changeType}>
          <option value="all">Todos</option><option value="income">Receitas</option><option value="expense">Despesas</option>
        </SelectField>
        <SelectField id="launch-status" label="Status" value={filters.status} onChange={(value) => changeAdvanced('status', value)}>
          <option value="all">Todos</option>{Object.entries(launchStatusLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </SelectField>
        <SelectField id="launch-category" label="Categoria" value={filters.category} onChange={(value) => changeAdvanced('category', value)}>
          <option value="all">Todas</option>{categoryLabels(type).map((category) => <option key={category} value={category}>{category}</option>)}
        </SelectField>
        <SelectField id="launch-subcategory" label="Subcategoria" value={filters.subcategoryId} onChange={(value) => changeAdvanced('subcategoryId', value)}>
          <option value="all">Todas</option>{filterSubcategories.map(({ id, label, parentLabel }) => <option key={id} value={id}>{filters.category === 'all' ? `${parentLabel} / ${label}` : label}</option>)}
        </SelectField>
        <SelectField id="launch-origin" label="Origem" value={filters.origin} onChange={(value) => changeAdvanced('origin', value)}>
          <option value="all">Todas</option>{origins.map((origin) => <option key={origin} value={origin}>{origin}</option>)}
        </SelectField>
        <SelectField id="launch-sort" label="Ordenar por" value={filters.sort} onChange={(value) => changeAdvanced('sort', value)}>
          {launchSortOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </SelectField>
      </FilterBar>
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 5 }} gap="3">
        {cards.map(([label, amount, tone, Icon]) => <StatCard key={label} label={label} value={amount / 100} format="currency" tone={tone} icon={<Icon size={20} />} />)}
      </SimpleGrid>
      <SectionCard title={`Lançamentos (${totals.count})`} description="Registros exclusivamente fictícios: resumos diários e lançamentos manuais temporários. Os totais consideram todos os registros filtrados, não apenas a página visível.">
        <Box overflowX="auto" tabIndex={0} role="region" aria-label="Tabela de lançamentos financeiros">
          <Box as="table" w="full" minW="850px" borderCollapse="collapse">
            <Box as="thead" bg="surface.canvas"><Box as="tr">
              {['Data', 'Descrição / origem', 'Categoria', 'Conta / caixa', 'Vencimento', 'Valor', 'Status'].map((label) => <Box as="th" scope="col" key={label} {...cell} textAlign={label === 'Valor' ? 'right' : 'left'} fontWeight="semibold" color="ink.secondary">{label}</Box>)}
            </Box></Box>
            <Box as="tbody">
              {pagination.rows.map((row) => {
                const income = row.type === 'income'
                const [color, background] = statusColors[row.status]
                return (
                  <Box as="tr" key={row.id} _hover={{ bg: 'brand.50' }}>
                    <Box as="td" {...cell} whiteSpace="nowrap">{displayDate(row.date)}</Box>
                    <Box as="td" {...cell}>
                      <Flex align="center" gap="2">
                        <Flex align="center" justify="center" boxSize="8" borderRadius="full" bg={income ? '#EAF5ED' : '#FCE8E6'} color={income ? 'finance.income' : 'finance.expense'} flexShrink="0">{income ? <FiArrowUpRight aria-hidden="true" /> : <FiArrowDownLeft aria-hidden="true" />}</Flex>
                        <Box><Text fontWeight="medium">{row.description}</Text><Text fontSize="xs" color="ink.secondary">{launchTypeLabels[row.type]} · {row.origin}</Text></Box>
                      </Flex>
                    </Box>
                    <Box as="td" {...cell}>{row.category}{row.subcategory && <Text fontSize="xs" color="ink.secondary">{row.subcategory}</Text>}</Box><Box as="td" {...cell}>{row.accountLabel}{row.paymentMethod && <Text fontSize="xs" color="ink.secondary">{row.paymentMethod}</Text>}</Box>
                    <Box as="td" {...cell} whiteSpace="nowrap">{displayDate(row.dueDate)}</Box>
                    <Box as="td" {...cell} textAlign="right" fontWeight="semibold" fontVariantNumeric="tabular-nums" whiteSpace="nowrap" color={income ? 'finance.income' : 'finance.expense'}>{money(income ? row.amount : -row.amount)}{row.originalAmount != null && <Text fontSize="xs" fontWeight="normal" color="ink.secondary">Saldo em aberto</Text>}</Box>
                    <Box as="td" {...cell}><Box as="span" display="inline-block" color={color} bg={background} borderRadius="full" px="2" py="1" fontSize="xs" fontWeight="medium" whiteSpace="nowrap">{launchStatusLabels[row.status]}</Box></Box>
                  </Box>
                )
              })}
              {!pagination.rows.length && <Box as="tr"><Box as="td" colSpan={7} {...cell} textAlign="center">Nenhum lançamento neste recorte.</Box></Box>}
            </Box>
          </Box>
        </Box>
        <Pagination total={totals.count} page={pagination.page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} label="Paginação de lançamentos" />
      </SectionCard>
    </Stack>
  )
}
