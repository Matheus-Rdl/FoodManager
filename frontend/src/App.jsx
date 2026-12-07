import { useCallback, useRef, useState } from 'react'
import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import { FiMenu } from 'react-icons/fi'
import NavBar from './layouts/components/Sidebar.jsx'
import { financeItems, navigation } from './layouts/components/navigation.js'
import './App.css'

const titles = Object.fromEntries([
  ...navigation.map(({ id, label }) => [id, label]),
  ...financeItems,
  ['overview', 'Visão Geral'],
])

function App() {
  const [active, setActive] = useState('overview')
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const menuTrigger = useRef(null)
  const isFinance = financeItems.some(([id]) => id === active)
  const closeMobileNav = useCallback(() => {
    setIsMobileNavOpen(false)
    requestAnimationFrame(() => {
      if (menuTrigger.current?.getClientRects().length) menuTrigger.current.focus()
    })
  }, [])

  return (
    <div className="fm-shell">
      <NavBar active={active} onNavigate={setActive} isMobileOpen={isMobileNavOpen} onMobileClose={closeMobileNav} />
      <div className="fm-workspace" inert={isMobileNavOpen}>
        {/* Cabeçalho mínimo para o acionamento mobile; Header definitivo no próximo commit. */}
        <header className="fm-header">
          <button ref={menuTrigger} type="button" className="fm-mobile-trigger" aria-label="Abrir menu" aria-expanded={isMobileNavOpen} aria-controls="foodmanager-navbar" onClick={() => setIsMobileNavOpen(true)}><FiMenu aria-hidden="true" /></button>
          <span className="fm-header-brand">Food<span>Manager</span></span>
        </header>
        <main className="fm-content" id="main-content">
          <Stack gap="5" maxW="1200px" mx="auto" w="full">
            <Box>
              <Text color="ink.secondary" fontSize="sm">{isFinance ? 'Financeiro / ' : 'FoodManager / '}{titles[active]}</Text>
              <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} mt="2" letterSpacing="tight">{isFinance ? 'Financeiro Geral' : titles[active]}</Heading>
              <Text color="ink.secondary" mt="2">{active === 'overview' ? 'Acompanhe a gestão do seu negócio em um só lugar.' : 'Organização e controle do seu negócio.'}</Text>
            </Box>
            {isFinance && (
              <nav className="fm-finance-tabs" aria-label="Áreas do financeiro">
                {financeItems.map(([id, label]) => (
                  <button key={id} type="button" className={`fm-finance-tab${active === id ? ' is-active' : ''}`} aria-current={active === id ? 'page' : undefined} onClick={() => setActive(id)}>{label}</button>
                ))}
              </nav>
            )}
            <Box bg="surface.card" border="1px solid" borderColor="surface.border" borderRadius="xl" p={{ base: '5', md: '8' }}>
              <Stack gap="3">
                <Text color="brand.700" fontSize="xs" fontWeight="semibold" textTransform="uppercase">Em desenvolvimento · Etapa 03</Text>
                <Heading as="h2" size="lg">{active === 'overview' ? 'Bem-vindo ao FoodManager' : titles[active]}</Heading>
                <Text color="ink.secondary" maxW="640px">{active === 'overview' ? 'A estrutura de navegação está pronta para receber os indicadores do seu estabelecimento nos próximos commits.' : 'Esta área está prevista no roadmap. As funcionalidades e os dados serão implementados em etapas posteriores.'}</Text>
              </Stack>
            </Box>
            <Text color="ink.secondary" fontSize="xs">ERP Company · Sem dados financeiros reais</Text>
          </Stack>
        </main>
      </div>
    </div>
  )
}

export default App
