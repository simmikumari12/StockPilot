import { createClient } from '@/lib/supabase/client'
export async function adjustInventory(inventoryId: string, newQuantity: number, reason: string, idempotencyKey = crypto.randomUUID()) {
  const { data, error } = await (createClient().rpc as unknown as (name:string,args:Record<string,unknown>)=>Promise<{data:unknown;error:Error|null}> )('adjust_inventory', { p_inventory_id: inventoryId, p_new_quantity: newQuantity, p_reason: reason, p_idempotency_key: idempotencyKey })
  if (error) throw error
  return data
}
