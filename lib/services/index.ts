/**
 * Service boundary. The demo implementation reads and writes the local Zustand store
 * (persisted to localStorage). Swap these for HTTP clients that call a FastAPI backend
 * backed by Supabase Postgres without touching presentation components.
 */
import type { InventoryItem, RestockRequest, StockReport } from '@/types'
import { useAppStore, type SubmitReportInput } from '@/store/app-store'

export interface InventoryService {
  list(propertyId?: string): Promise<InventoryItem[]>
  setQuantity(itemId: string, quantity: number, reason: string): Promise<void>
}

export interface RestockService {
  list(): Promise<RestockRequest[]>
  approve(id: string): Promise<void>
  markDelivered(id: string): Promise<void>
}

export interface ReportService {
  submit(input: SubmitReportInput): Promise<{ report: StockReport; updated: number; requestIds: string[] }>
}

const store = () => useAppStore.getState()

export const inventoryService: InventoryService = {
  async list(propertyId) {
    return store().inventory.filter((i) => !propertyId || i.propertyId === propertyId)
  },
  async setQuantity(itemId, quantity, reason) {
    store().setQuantity(itemId, quantity, reason)
  },
}

export const restockService: RestockService = {
  async list() {
    return store().requests
  },
  async approve(id) {
    store().approveRequest(id)
  },
  async markDelivered(id) {
    store().markDelivered(id)
  },
}

export const reportService: ReportService = {
  async submit(input) {
    await new Promise((r) => setTimeout(r, 700))
    return store().submitReport(input)
  },
}

export { mockAssistantService as assistantService } from './assistant'
export { mockExtractionService as extractionService } from './extraction'
