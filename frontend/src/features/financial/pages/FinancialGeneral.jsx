import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import { NavLink, Outlet, useMatches } from 'react-router-dom'
import { financeItems, routePaths } from '../../../layouts/components/navigation.js'

export default function FinancialGeneral() {
  const matches = useMatches()
  const active = matches.at(-1)?.handle?.active
  const title = financeItems.find(([id]) => id === active)?.[1] ?? 'Visão Geral'

  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <Box>
        <Text color="ink.secondary" fontSize="sm">Financeiro / {title}</Text>
        <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} mt="2" letterSpacing="tight">Financeiro Geral</Heading>
        <Text color="ink.secondary" mt="2">Organização e controle do seu negócio.</Text>
      </Box>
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
