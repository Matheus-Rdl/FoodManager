/* ERP COMPANY — FOODMANAGER
 * @file src/features/home/pages/Home.jsx
 * @module Home
 * @layer UI
 * @description EN: Dashboard.
 *              PT: Painel inicial.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 1.2.1 | Matheus Rodrigues | STYLE | Align DanceManager palette / Alinhar paleta DanceManager
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { useState } from 'react'
import { useLaunchSession } from '../../financial/hooks/useLaunchSession.js'
import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { useContext } from 'react'
import { PageAccess, visibleItems } from '../../auth/services/pageAccess.js'
import { navigation } from '../../../layouts/components/navigation.js'
import { Link } from 'react-router-dom'
import { FiArrowDownLeft, FiArrowUpRight, FiBarChart2, FiCalendar, FiClipboard, FiPackage } from 'react-icons/fi'
import PageHeader from '../../../components/global/layout/PageHeader.jsx'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import StatCard from '../../../components/global/indicators/StatCard.jsx'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'
import { routePaths } from '../../../layouts/components/navigation.js'
import CashFlowChart from '../components/CashFlowChart.jsx'
import PaymentBreakdown from '../components/PaymentBreakdown.jsx'
import { getDashboardDemo } from '../data/dashboardDemo.js'

const money = (cents) => formatIndicatorValue(cents / 100, 'currency')
const shortcutStyle = { color: 'var(--chakra-colors-brand-700, #01352D)', fontWeight: 600, fontSize: '0.875rem', textDecoration: 'underline', textUnderlineOffset: '3px' }

export default function Home() {
  const pages = useContext(PageAccess)
  if (pages.includes('dashboard')) return <Dashboard pages={pages} />
  const links = visibleItems(navigation, pages).filter(item => !item.disabled && item.id !== 'overview')
  return (
    <Stack gap="5" maxW="900px" mx="auto">
      <PageHeader breadcrumb="FoodManager / Início" title="Início"
        description={links.length ? 'Escolha uma área disponível para o seu acesso.' : 'Nenhum módulo disponível para esta conta.'} />
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="3">
        {links.map(item => <Box key={item.id} bg="surface.card" borderRadius="lg" p="5">
          <Link style={shortcutStyle} to={routePaths[item.target ?? item.id]}>{item.label}</Link>
          {item.pending && <Text fontSize="sm" color="ink.secondary">Em desenvolvimento</Text>}
        </Box>)}
      </SimpleGrid>
    </Stack>
  )
}

function Dashboard({ pages }) {
  const [period, setPeriod] = useState(30)
  const extraRows = useLaunchSession()
  const demo = getDashboardDemo(period, extraRows)

  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <PageHeader breadcrumb="FoodManager / Visão Geral" title="Visão Geral" description="Acompanhe a gestão do seu negócio em um só lugar." actions={
        <Flex align="center" gap="2" bg="surface.card" border="1px solid" borderColor="surface.border" borderRadius="md" px="3" py="2" color="ink.secondary">
          <FiCalendar aria-hidden="true" />
          <Box as="label" fontSize="sm" htmlFor="dashboard-period">Período</Box>
          <Box as="select" id="dashboard-period" value={period} onChange={(event) => setPeriod(Number(event.target.value))} color="ink.primary" fontSize="sm" bg="surface.card" cursor="pointer">
            <option value={7}>7 dias</option>
            <option value={30}>30 dias</option>
          </Box>
        </Flex>
      } />
      <Box border="1px solid" borderColor="brand.200" bg="brand.50" borderRadius="lg" p="3" role="note">
        <Text fontWeight="semibold" fontSize="sm" color="brand.700">Modo demonstração — dados fictícios</Text>
        <Text fontSize="xs" color="ink.secondary">Período ilustrativo: {demo.rangeLabel}. Nenhum dado real do estabelecimento está conectado. Não utilize estes valores para decisões financeiras.</Text>
      </Box>
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap="3">
        <StatCard label="Receitas recebidas" value={demo.received / 100} format="currency" tone="income" icon={<FiArrowUpRight size={22} />} description="Recebimentos no período" />
        <StatCard label="Despesas pagas" value={demo.paid / 100} format="currency" tone="expense" icon={<FiArrowDownLeft size={22} />} description="Pagamentos no período" />
        <StatCard label="Resultado de caixa" value={demo.result / 100} format="currency" tone={demo.result >= 0 ? 'income' : 'expense'} icon={<FiBarChart2 size={22} />} description="Recebimentos menos pagamentos; não é lucro" />
        <StatCard label="Pedidos concluídos" value={null} icon={<FiClipboard size={22} />} description="Aguardando integração com pedidos" />
      </SimpleGrid>
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap="4">
        <SectionCard title="Evolução financeira" description="Recebimentos e pagamentos do período ilustrativo"><CashFlowChart bars={demo.bars} /></SectionCard>
        <SectionCard title="Formas de pagamento" description="Distribuição ilustrativa dos recebimentos"><PaymentBreakdown payments={demo.payments} total={demo.received} /></SectionCard>
      </SimpleGrid>
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap="4">
        <SectionCard title="Últimas movimentações" description="Resumos diários demonstrativos" actions={<Link style={shortcutStyle} to={routePaths.launches}>Ver lançamentos</Link>}>
          <Stack as="ul" listStyleType="none" p="0" m="0" gap="0">
            {demo.movements.map((row) => (
              <Flex as="li" key={row.id} align="center" gap="3" py="3" borderBottom="1px solid" borderColor="surface.border">
                <Box color={row.type === 'income' ? 'finance.income' : 'finance.expense'} aria-hidden="true" flexShrink="0">{row.type === 'income' ? <FiArrowUpRight /> : <FiArrowDownLeft />}</Box>
                <Box flex="1" minW="0"><Text fontSize="sm" fontWeight="medium">{row.label}</Text><Text fontSize="xs" color="ink.secondary">{String(row.day).padStart(2, '0')}/11/2026</Text></Box>
                <Text fontSize="sm" fontWeight="semibold" color={row.type === 'income' ? 'finance.income' : 'finance.expense'} textAlign="end">{money(row.amount)}</Text>
              </Flex>
            ))}
          </Stack>
        </SectionCard>
        <SectionCard title="Operação do estabelecimento" description="Acompanhe a evolução dos módulos" >
          <Stack gap="3">
            {[
              { label: 'Pedidos e atendimento', description: 'Indicadores de pedidos e preparo ainda indisponíveis.', path: routePaths.orders, icon: <FiClipboard /> },
              { label: 'Produtos e estoque', description: 'Indicadores de produtos e estoque ainda indisponíveis.', path: routePaths.products, icon: <FiPackage /> },
              { label: 'Gestão financeira', description: 'Acesse as abas financeiras em desenvolvimento.', path: routePaths['financial-overview'], icon: <FiBarChart2 /> },
            ].filter(item => pages.some(id => routePaths[id] === item.path)).map((item) => (
              <Flex key={item.label} gap="3" align="start" border="1px solid" borderColor="surface.border" borderRadius="md" p="3">
                <Box color="brand.600" aria-hidden="true" mt="1">{item.icon}</Box>
                <Box flex="1"><Link to={item.path} style={shortcutStyle}>{item.label}</Link><Text fontSize="xs" color="ink.secondary" mt="1">{item.description}</Text></Box>
              </Flex>
            ))}
          </Stack>
        </SectionCard>
      </SimpleGrid>
      <Text color="ink.secondary" fontSize="xs">ERP Company · Demonstração sem conexão com dados financeiros reais</Text>
    </Stack>
  )
}
