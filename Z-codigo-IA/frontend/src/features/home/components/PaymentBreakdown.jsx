import BreakdownDonut from '../../../components/global/charts/BreakdownDonut.jsx'

export default function PaymentBreakdown({ payments, total }) {
  return <BreakdownDonut items={payments} total={total} totalLabel="Recebimentos" />
}
