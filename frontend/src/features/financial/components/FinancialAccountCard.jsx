/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/components/FinancialAccountCard.jsx
 * @module Financial
 * @layer UI
 * @description EN: Account summary.
 *              PT: Resumo da conta.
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

import { Box, Flex, Stack, Text } from '@chakra-ui/react'
import { FiCreditCard, FiHome, FiDollarSign } from 'react-icons/fi'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'
import { accountTypes } from '../data/accountSession.js'

const icons = { bank: FiHome, payment: FiCreditCard, cash: FiDollarSign }
const money = (value) => formatIndicatorValue(value / 100, 'currency')
export default function FinancialAccountCard({ account }) {
  const Icon = icons[account.type] || FiDollarSign
  return (
    <SectionCard minW="0" h="full">
      <Flex align="center" gap="3"><Box bg="brand.50" color="brand.700" borderRadius="lg" p="3" flexShrink="0"><Icon size={22} aria-hidden="true" /></Box><Box minW="0"><Text fontWeight="bold" overflowWrap="anywhere">{account.label}</Text><Text fontSize="xs" color="ink.secondary">{accountTypes[account.type]}</Text></Box></Flex>
      <Box><Text fontSize="xs" color="ink.secondary">Saldo calculado em 30/11/2026</Text><Text fontSize="2xl" fontWeight="bold" color={account.balance < 0 ? 'finance.expense' : 'finance.income'} overflowWrap="anywhere" fontVariantNumeric="tabular-nums">{money(account.balance)}</Text></Box>
      <Stack gap="2">
        {[["Saldo inicial", account.opening], ["Recebimentos", account.received], ["Pagamentos", -account.paid], ["Transferências recebidas", account.transferIn], ["Transferências enviadas", -account.transferOut], ["A receber em aberto", account.receivable], ["A pagar em aberto", account.payable]].map(([label,value]) => <Flex key={label} align="center" justify="space-between" gap="2" wrap="wrap" borderTop="1px solid" borderColor="surface.border" pt="2"><Text fontSize="xs" color="ink.secondary">{label}</Text><Text fontSize="sm" fontWeight="medium" fontVariantNumeric="tabular-nums">{money(value)}</Text></Flex>)}
      </Stack>
    </SectionCard>
  )
}
