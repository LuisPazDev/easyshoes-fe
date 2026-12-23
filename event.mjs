// Shared by the static export and the local server. Only synthetic customer data.
export function createEvent(token,rows,catalog) {
  const items=rows.map(({id,option,quantity})=>({
    sku:'ES-'+String(id).padStart(2,'0')+'-US'+option,
    quantity,
    unit_cents:catalog.find(p=>p.id===id).price
  }))
  return {
    event_id:'ES-E-'+token,
    order_id:'ES-O-'+token,
    customer_id:'ES-DEMO-001',
    occurred_at:new Date().toISOString(),
    currency:'USD',
    total_cents:items.reduce((sum,item)=>sum+item.unit_cents*item.quantity,0),
    items
  }
}
