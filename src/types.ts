export type ItemStatus = 'matched' | 'pending'

export interface OrderItem {
  id: number
  clientName: string
  supplierName: string | null
  supplierSku: string | null
  quantity: number
  unit: string
  unitPriceKopecks: number | null
  lineTotalKopecks: number | null
  shippingEta: string | null
  status: ItemStatus
}

export interface Order {
  number: string
  paymentStatus: string
  processedCount: number
  totalCount: number
  currency: string
  totalKopecks: number
  payer: {
    name: string
    inn: string
    kpp: string
    address: string
    email: string
    isFictional: boolean
    note: string
  }
  invoice: {
    number: string
    filename: string
    url: string
    isTraining: boolean
    note: string
  }
  items: OrderItem[]
}

/** Состояние строки с точки зрения покупателя (после наложения демо-сценария). */
export type RowState = 'matched' | 'pending' | 'unavailable'
