/* ERP COMPANY — FOODMANAGER
 * @file src/layouts/components/navigation.js
 * @module Frontend
 * @layer Application
 * @description EN: Navigation links.
 *              PT: Links de navegação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 1.6.1
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-29 | 1.6.1 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-29 | 1.6.0 | Matheus Rodrigues | FEAT | Reserve administrative delivery route / Reservar rota administrativa do Delivery
 * @history 2026-12-21 | 1.5.0 | Matheus Rodrigues | FEAT | Integrated product navigation / Navegação integrada de produtos
 * @history 2026-12-21 | 1.4.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-18 | 1.3.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

// Abas do financeiro: mantidas fora do menu lateral, como no DanceManager.
export const financeItems = [
  ['financial-overview', 'Visão Geral'],
  ['launches', 'Lançamentos'],
  ['payables', 'Contas a pagar'],
  ['receivables', 'Contas a receber'],
  ['accounts', 'Contas e caixas'],
  ['movements', 'Movimentações'],
  ['evolution', 'Evolução financeira'],
]

// Módulos futuros abrem uma página informativa; somente a pesquisa permanece desabilitada.
export const navigation = [
  { id: 'search', label: 'Pesquisar', icon: 'search', disabled: true },
  { id: 'overview', label: 'Início', icon: 'home' },
  { id: 'people', label: 'Equipe', icon: 'people' },
  { id: 'sales', label: 'Vendas / PDV', icon: 'cart', pending: true },
  { id: 'delivery-admin', label: 'Delivery', icon: 'delivery' },
  { id: 'orders', label: 'Pedidos', icon: 'orders', pending: true },
  { id: 'deliveries', label: 'Minhas entregas', icon: 'orders', pending: true },
  { id: 'products', label: 'Produtos', icon: 'food' },
  { id: 'stock', label: 'Estoque', icon: 'stock', pending: true },
  { id: 'reports', label: 'Relatórios', icon: 'reports', pending: true },
  { id: 'finance', label: 'Financeiro', icon: 'wallet', target: 'financial-overview' },
  { id: 'settings', label: 'Configurações', icon: 'settings' },
]

// URLs estáveis, independentes dos rótulos apresentados ao usuário.
export const routePaths = Object.freeze({
  overview: '/',
  'financial-overview': '/financeiro/visao-geral',
  launches: '/financeiro/lancamentos',
  payables: '/financeiro/contas-a-pagar',
  receivables: '/financeiro/contas-a-receber',
  accounts: '/financeiro/contas-e-caixas',
  movements: '/financeiro/movimentacoes',
  evolution: '/financeiro/evolucao-financeira',
  people: '/cadastros',
  sales: '/vendas',
  orders: '/pedidos',
  deliveries: '/minhas-entregas',
  'delivery-admin': '/delivery',
  products: '/produtos',
  stock: '/estoque',
  reports: '/relatorios',
  settings: '/configuracoes',
})

// Fonte única para as páginas reservadas e navegáveis.
export const pendingModules = navigation.filter((item) => item.pending && !item.disabled)
