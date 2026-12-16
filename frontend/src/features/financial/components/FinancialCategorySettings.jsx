/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/components/FinancialCategorySettings.jsx
 * @module Financial
 * @layer UI
 * @description EN: Category settings.
 *              PT: Configuração de categorias.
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

import { useState } from 'react'
import { Box, Button, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { FiPlus } from 'react-icons/fi'
import SectionCard from '../../../components/global/layout/SectionCard.jsx'
import { categoryTypes, getRootCategories, getSubcategories } from '../data/categoryCatalog.js'
import { categorySession } from '../data/categorySession.js'
import { useCategorySession } from '../hooks/useCategorySession.js'
import FinancialCategoryDrawer from './FinancialCategoryDrawer.jsx'

export default function FinancialCategorySettings() {
  const extraCategories = useCategorySession()
  const [drawer, setDrawer] = useState(null)
  const [notice, setNotice] = useState('')
  function save(draft) {
    const result = categorySession.add(draft)
    if (result.category) setNotice(`${result.category.parentId ? 'Subcategoria' : 'Categoria'} cadastrada: ${result.category.label}.`)
    return result
  }
  return (
    <SectionCard title="Categorias financeiras" description="Organize receitas e despesas em categorias e subcategorias. A classificação principal é usada nos gráficos." actions={<Button colorPalette="brand" onClick={() => setDrawer({ type: 'expense', parentId: '' })}><FiPlus aria-hidden="true" /> Nova categoria</Button>}>
      <Text fontSize="sm" color="ink.secondary">Modo demonstração · Classificações temporárias, sem dados reais. Edição e exclusão ainda não disponíveis.</Text>
      {notice && <Box role="status" bg="#EAF5ED" color="finance.income" borderRadius="md" p="3" fontSize="sm">{notice}</Box>}
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap="4">
        {Object.entries(categoryTypes).map(([type, title]) => (
          <Stack key={type} gap="3">
            <Text as="h3" fontWeight="semibold" color={type === 'income' ? 'finance.income' : 'finance.expense'}>{title}</Text>
            {getRootCategories(type, extraCategories).map((category) => {
              const children = getSubcategories(category.id, extraCategories)
              return (
                <Stack key={category.id} border="1px solid" borderColor="surface.border" borderRadius="lg" p="3" gap="2">
                  <Flex gap="2" align="center" wrap="wrap" justify="space-between">
                    <Flex align="center" gap="2" minW="0"><Box boxSize="3" flexShrink="0" bg={category.color} borderRadius="sm" aria-hidden="true" /><Text fontWeight="medium" overflowWrap="anywhere">{category.label}</Text></Flex>
                    <Button size="xs" variant="outline" colorPalette="brand" onClick={() => setDrawer({ type, parentId: category.id })} aria-label={`Adicionar subcategoria em ${category.label}`}><FiPlus aria-hidden="true" /> Subcategoria</Button>
                  </Flex>
                  {children.length ? <Stack as="ul" gap="1" ps="6" m="0">{children.map(({ id, label }) => <Text as="li" key={id} fontSize="sm" color="ink.secondary" overflowWrap="anywhere">{label}</Text>)}</Stack> : <Text fontSize="xs" color="ink.secondary" ps="5">Sem subcategorias.</Text>}
                </Stack>
              )
            })}
          </Stack>
        ))}
      </SimpleGrid>
      {drawer && <FinancialCategoryDrawer initialType={drawer.type} initialParentId={drawer.parentId} extraCategories={extraCategories} onSave={save} onClose={() => setDrawer(null)} />}
    </SectionCard>
  )
}
