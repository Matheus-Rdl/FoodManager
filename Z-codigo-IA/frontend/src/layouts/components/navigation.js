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

// Apenas as áreas previstas para a fundação são navegáveis nesta etapa.
export const navigation = [
  { id: 'search', label: 'Pesquisar', icon: 'search', disabled: true },
  { id: 'overview', label: 'Início', icon: 'home' },
  { id: 'people', label: 'Cadastros', icon: 'people', disabled: true },
  { id: 'sales', label: 'Vendas / PDV', icon: 'cart', disabled: true },
  { id: 'orders', label: 'Pedidos', icon: 'orders', disabled: true },
  { id: 'products', label: 'Produtos', icon: 'food', disabled: true },
  { id: 'stock', label: 'Estoque', icon: 'stock', disabled: true },
  { id: 'reports', label: 'Relatórios', icon: 'reports', disabled: true },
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
  settings: '/configuracoes',
})
