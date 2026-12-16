/* ERP COMPANY — FOODMANAGER
 * @file src/components/global/layout/SectionCard.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Section container.
 *              PT: Contêiner de seção.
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

import { Box, Flex, Heading, Stack, Text } from '@chakra-ui/react'

export default function SectionCard({ title, description, actions, children, ...props }) {
  return (
    <Box bg="surface.card" border="1px solid" borderColor="surface.border" borderRadius="xl" p={{ base: '4', md: '5' }} {...props}>
      <Stack gap="4">
        {(title || description || actions) && (
          <Flex direction={{ base: 'column', md: 'row' }} align={{ base: 'stretch', md: 'center' }} justify="space-between" gap="3">
            <Box minW="0">
              {title && <Heading as="h2" size="md" color="ink.primary">{title}</Heading>}
              {description && <Text color="ink.secondary" fontSize="sm" mt={title ? '1' : '0'}>{description}</Text>}
            </Box>
            {actions && <Flex gap="2" wrap="wrap">{actions}</Flex>}
          </Flex>
        )}
        {children}
      </Stack>
    </Box>
  )
}
