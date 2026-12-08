import { Stack, Text } from '@chakra-ui/react'
import PageHeader from '../../../components/global/layout/PageHeader.jsx'
import { NavLink, Outlet, useMatches } from 'react-router-dom'
import { financeItems, routePaths } from '../../../layouts/components/navigation.js'

export default function FinancialGeneral() {
  const matches = useMatches()
  const active = matches.at(-1)?.handle?.active
  const title = financeItems.find(([id]) => id === active)?.[1] ?? 'Visão Geral'

  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <PageHeader breadcrumb={`Financeiro / ${title}`} title="Financeiro Geral" description="Organização e controle do seu negócio." />
      <nav className="fm-finance-tabs" aria-label="Áreas do financeiro">
        {financeItems.map(([id, label]) => (
          <NavLink key={id} end to={routePaths[id]} className={({ isActive }) => `fm-finance-tab${isActive ? ' is-active' : ''}`}>
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
      <Text color="ink.secondary" fontSize="xs">ERP Company · Sem dados financeiros reais</Text>
    </Stack>
  )
}
