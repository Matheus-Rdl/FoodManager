import { Flex } from '@chakra-ui/react'
import SectionCard from '../layout/SectionCard.jsx'

export default function FilterBar({ children, actions, label = 'Filtros' }) {
  return (
    <SectionCard>
      <Flex role="group" aria-label={label} direction={{ base: 'column', md: 'row' }} align={{ base: 'stretch', md: 'end' }} justify="space-between" gap="3">
        <Flex flex="1" minW="0" wrap="wrap" align="end" gap="3">{children}</Flex>
        {actions && <Flex align="center" wrap="wrap" gap="2">{actions}</Flex>}
      </Flex>
    </SectionCard>
  )
}
