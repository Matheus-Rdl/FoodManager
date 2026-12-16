/* ERP COMPANY — FOODMANAGER
 * @file src/layouts/components/Header.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Application header.
 *              PT: Cabeçalho da aplicação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { useEffect, useState } from 'react'
import { Menu, Portal, Text } from '@chakra-ui/react'
import { FaUserCircle } from 'react-icons/fa'
import { FiMenu } from 'react-icons/fi'

function formatCurrentDate() {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date())
}

export default function Header({ operator, onExit, menuTriggerRef, isMobileNavOpen, onOpenMobileNav }) {
  const [currentDate, setCurrentDate] = useState(formatCurrentDate)

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentDate(formatCurrentDate()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <header className="fm-header">
      <div className="fm-header-left">
        <button
          ref={menuTriggerRef}
          type="button"
          className="fm-mobile-trigger"
          aria-label="Abrir menu"
          aria-expanded={isMobileNavOpen}
          aria-controls="foodmanager-navbar"
          onClick={onOpenMobileNav}
        >
          <FiMenu aria-hidden="true" />
        </button>
        <span className="fm-header-brand">Food<span>Manager</span></span>
      </div>
      <div className="fm-header-right">
        <span className="fm-header-date" aria-label={`Data atual: ${currentDate}`}>{currentDate}</span>
        <span className="fm-demo-id"><b>Demo</b> {operator}</span>
        <Menu.Root positioning={{ placement: 'bottom-end' }}>
          <Menu.Trigger asChild>
            <button type="button" className="fm-header-user" aria-label="Menu do usuário">
              <FaUserCircle aria-hidden="true" />
            </button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content minW="230px" bg="surface.card" color="ink.primary" borderColor="surface.border" aria-label="Opções do usuário">
                <Menu.ItemGroup>
                  <Menu.ItemGroupLabel>
                    <Text fontWeight="semibold" color="brand.700">{operator}</Text>
                    <Text fontSize="xs" color="ink.secondary" fontWeight="normal">Sessão de demonstração</Text>
                  </Menu.ItemGroupLabel>
                  <Menu.Item value="profile" disabled>Configurar Perfil</Menu.Item>
                  <Menu.Item value="password" disabled>Mudar Senha</Menu.Item>
                  <Menu.Separator />
                  <Menu.Item value="expire" onSelect={() => onExit('expired')}>Simular expiração</Menu.Item>
                  <Menu.Item value="logout" onSelect={() => onExit('logout')}>Sair do Sistema</Menu.Item>
                </Menu.ItemGroup>
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
      </div>
    </header>
  )
}
