/* ERP COMPANY — FOODMANAGER
 * @file src/components/global/tables/Pagination.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Page controls.
 *              PT: Controles de paginação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Reusable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { Box, Button, Flex, Text } from '@chakra-ui/react'
import { FiChevronLeft, FiChevronRight, FiChevronsLeft, FiChevronsRight } from 'react-icons/fi'
import { getPagination, PAGE_SIZE_OPTIONS } from '../../../utils/pagination.js'

const numberLabel = (value) => value.toLocaleString('pt-BR')

export default function Pagination({ total, page = 1, pageSize = 10, onPageChange, onPageSizeChange, label = 'Paginação', disabled = false }) {
  const info = getPagination(total, page, pageSize)
  const sizes = [...new Set([...PAGE_SIZE_OPTIONS, pageSize])].sort((a, b) => a - b)
  const controls = [
    ['Primeira página', FiChevronsLeft, 1, info.page === 1],
    ['Página anterior', FiChevronLeft, info.page - 1, info.page === 1],
    ['Próxima página', FiChevronRight, info.page + 1, info.page === info.pageCount],
    ['Última página', FiChevronsRight, info.pageCount, info.page === info.pageCount],
  ]
  const renderButton = ([name, Icon, target, atLimit]) => (
    <Button key={name} type="button" size="sm" variant="outline" colorPalette="brand" aria-label={name} title={name} disabled={disabled || !onPageChange || atLimit} onClick={() => onPageChange(target)}><Icon aria-hidden="true" /></Button>
  )
  return (
    <Flex as="nav" aria-label={label} align="center" justify="space-between" gap="3" wrap="wrap" borderTop="1px solid" borderColor="surface.border" pt="3">
      <Text fontSize="sm" color="ink.secondary" role="status" aria-live="polite">Exibindo {numberLabel(info.first)}–{numberLabel(info.last)} de {numberLabel(total)}</Text>
      <Flex align="center" gap="3" wrap="wrap">
        {onPageSizeChange && <Flex as="label" align="center" gap="2" fontSize="sm" color="ink.secondary">Por página
          <Box as="select" aria-label={`${label}: registros por página`} value={pageSize} disabled={disabled} onChange={(event) => onPageSizeChange(Number(event.target.value))} border="1px solid" borderColor="surface.border" borderRadius="md" px="2" py="1" bg="surface.card" color="ink.primary">
            {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
          </Box>
        </Flex>}
        <Flex align="center" gap="1" wrap="wrap">
          {controls.slice(0, 2).map(renderButton)}
          <Text fontSize="sm" px="2" whiteSpace="nowrap" aria-label={`Página ${info.page} de ${info.pageCount}`}>{numberLabel(info.page)} / {numberLabel(info.pageCount)}</Text>
          {controls.slice(2).map(renderButton)}
        </Flex>
      </Flex>
    </Flex>
  )
}
