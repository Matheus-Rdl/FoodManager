/* ERP COMPANY — FOODMANAGER
 * @file src/components/global/layout/PageHeader.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Page heading.
 *              PT: Cabeçalho de página.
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

import { Box, Flex, Heading, Text } from '@chakra-ui/react'

export default function PageHeader({ breadcrumb, title, description, actions }) {
  return (
    <Flex align={{ base: 'stretch', md: 'center' }} direction={{ base: 'column', md: 'row' }} justify="space-between" gap="4">
      <Box minW="0">
        {breadcrumb && <Text color="ink.secondary" fontSize="sm">{breadcrumb}</Text>}
        <Heading as="h1" color="ink.primary" fontSize={{ base: '2xl', md: '3xl' }} mt={breadcrumb ? '2' : '0'} letterSpacing="tight">{title}</Heading>
        {description && <Text color="ink.secondary" mt="2">{description}</Text>}
      </Box>
      {actions && <Flex gap="2" wrap="wrap" align="center" flexShrink="0">{actions}</Flex>}
    </Flex>
  )
}
