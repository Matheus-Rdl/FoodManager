/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/services/demo.js
 * @module Settings
 * @layer Data
 * @description EN: Local settings preview / PT: Prévia local de configurações
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Settings demo / Demonstração de configurações
 */

export const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
export const modes = ['Salão', 'Viagem', 'Delivery']
export const groups = {
  business: ['Empresa', 'Razão social compartilhada entre unidades. CNPJ e código protegidos.'],
  audio: ['Avisos sonoros', 'Preferência exclusiva deste navegador autorizado.'],
  identity: ['Identidade', 'Dados comerciais desta unidade.'],
  contact: ['Contatos', 'Canais de atendimento ao cliente.'],
  address: ['Endereço', 'Local de atendimento e retirada.'],
  hours: ['Funcionamento', 'O horário orienta a equipe. Fora dele, a operação continua disponível.'],
  service: ['Atendimento', 'Preferências para novos pedidos. Os pedidos em andamento são preservados.'],
  limits: ['Tempo de espera', 'Minutos desde a confirmação até o registro de pronto. Novos limites valem para novos pedidos.'],
  regional: ['Região', 'Referência de data e hora da unidade.'],
}
// EN: Fields use stable keys. PT: Rótulos podem mudar sem alterar as chaves.
export const fields = {
  business: [['legal', 'Razão social', 'required'], ['tax', 'CNPJ', 'locked'], ['id', 'Código interno', 'locked']],
  identity: [
    ['name', 'Nome fantasia', 'required'], ['unit', 'Unidade', 'required'],
    ['legal', 'Razão social', 'locked'], ['tax', 'CNPJ', 'locked'], ['id', 'Código interno', 'locked'],
  ],
  contact: [
    ['phone', 'Telefone', 'tel'], ['whats', 'WhatsApp', 'tel'], ['email', 'E-mail', 'email'],
    ['social', 'Instagram'], ['site', 'Site', 'url'],
  ],
  address: [
    ['zip', 'CEP'], ['street', 'Logradouro'], ['number', 'Número'], ['extra', 'Complemento'],
    ['district', 'Bairro'], ['city', 'Cidade'], ['uf', 'UF'],
  ],
  regional: [
    ['zone', 'Fuso horário', 'zone'], ['language', 'Idioma', 'locked'],
    ['currency', 'Moeda', 'locked'], ['format', 'Data e hora', 'locked'],
  ],
}

export function initialSettings() {
  return {
    identity: { name: 'Pastelaria Dois Irmãos', unit: 'Matriz', legal: 'Empresa de demonstração', tax: 'Não informado', id: 'DEMO-01' },
    contact: { phone: '', whats: '', email: 'contato@example.com', social: '', site: '' },
    address: { zip: '', street: 'Rua de Exemplo', number: '100', extra: '', district: 'Centro', city: 'São Paulo', uf: 'SP' },
    hours: { week: days.map((_, i) => ({ open: i > 0, from: '14:00', to: '23:00' })), holidays: true },
    service: { enabled: modes.map(() => true), preferred: 0, requireName: false, confirm: true },
    limits: { rows: modes.map(() => ({ attention: '20', critical: '40' })), sound: true },
    regional: { zone: 'America/Sao_Paulo', language: 'Português (Brasil)', currency: 'Real (R$)', format: 'DD/MM/AAAA · 24 horas' },
  }
}

// EN: Keep only in memory through reconnect. PT: Limpar na troca de operador, empresa ou unidade.
export const settingsSession = {
  saved: null,
  pending: null,
  reset() {
    this.saved = null
    this.pending = null
  },
}
