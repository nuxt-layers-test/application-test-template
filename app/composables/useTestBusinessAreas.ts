export function useTestBusinessAreas() {
  return [
    { name: 'eCommerce', icon: 'commerce', description: 'Products, catalogue, orders and commerce operations.' },
    { name: 'Marketing', icon: 'marketing', description: 'Campaigns, audiences and communications.' },
    { name: 'Logistics', icon: 'logistics', description: 'Stock, fulfilment and delivery operations.' },
    { name: 'Organisations', icon: 'organisations', description: 'Organisation structures and business relationships.' },
  ] as const
}
