/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/config/financialSections.js
 * @module Financial
 * @layer UI
 * @description EN: Financial sections.
 *              PT: Seções financeiras.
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

import { financeItems, routePaths } from '../../../layouts/components/navigation.js'

// O cadastro de navegação continua sendo a fonte dos IDs, rótulos e URLs.
// Estes metadados descrevem o escopo planejado, não funcionalidades disponíveis.
const details = {
  'financial-overview': {
    description: 'Acompanhe receitas, despesas e a situação financeira do estabelecimento.',
    scope: ['Recebimentos, pagamentos e resultado de caixa', 'Saldos e obrigações financeiras', 'Evolução e distribuição por categoria'],
    milestone: '09',
  },
  launches: {
    description: 'Centralize a consulta e o registro de receitas e despesas.',
    scope: ['Listagem e filtros de lançamentos', 'Cadastro e edição de receitas e despesas', 'Origem, vencimento, situação e histórico'],
    milestone: '10–12',
  },
  payables: {
    description: 'Organize as obrigações financeiras e os vencimentos do negócio.',
    scope: ['Obrigações a pagar e vencimentos', 'Pagamentos e baixas parciais', 'Acompanhamento de valores em aberto'],
    milestone: '15',
  },
  receivables: {
    description: 'Acompanhe os valores previstos e os recebimentos do negócio.',
    scope: ['Valores a receber e vencimentos', 'Recebimentos e baixas parciais', 'Acompanhamento de repasses e pendências'],
    milestone: '15',
  },
  accounts: {
    description: 'Organize contas bancárias, instituições de pagamento e caixas físicos.',
    scope: ['Cadastro de contas e caixas', 'Saldos individuais e consolidados', 'Histórico de movimentações por conta'],
    milestone: '13',
  },
  movements: {
    description: 'Consulte entradas, saídas e transferências entre contas.',
    scope: ['Extrato consolidado', 'Transferências entre contas', 'Rastreabilidade e estornos'],
    milestone: '16',
  },
  evolution: {
    description: 'Analise a evolução dos resultados financeiros ao longo do tempo.',
    scope: ['Comparação de períodos', 'Séries de receitas e despesas', 'Análise de categorias e origens'],
    milestone: '17',
  },
}

export const financialSections = Object.freeze(financeItems.map(([id, label]) => {
  const detail = details[id]
  const path = routePaths[id]
  if (!detail || !path?.startsWith('/financeiro/')) {
    throw new Error(`Configuração financeira incompleta: ${id}`)
  }
  return Object.freeze({ id, label, path, childPath: path.slice('/financeiro/'.length), ...detail, scope: Object.freeze(detail.scope) })
}))

export function getFinancialSection(id) {
  return financialSections.find((section) => section.id === id)
}
