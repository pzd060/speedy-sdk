import type { SpeedyClient } from "../client.js"

// ── Shared primitives ──────────────────────────────────────────────────────

export interface ShipmentPhoneNumber {
  number: string
  extension?: string
}

export type ShipmentRole = "SENDER" | "RECIPIENT" | "THIRD_PARTY"

export interface ShipmentAddress {
  countryId?: number
  stateId?: string
  siteId?: number
  siteType?: string
  siteName?: string
  postCode?: string
  streetId?: number
  streetType?: string
  streetName?: string
  streetNo?: string
  complexId?: number
  complexType?: string
  complexName?: string
  blockNo?: string
  entranceNo?: string
  floorNo?: string
  apartmentNo?: string
  poiId?: number
  addressNote?: string
  addressLine1?: string
  addressLine2?: string
  x?: number
  y?: number
}

export interface ShipmentParcelSize {
  width: number
  height: number
  depth: number
}

export interface ShipmentParcelInput {
  id?: string
  seqNo?: number
  size?: ShipmentParcelSize
  weight?: number
  ref1?: string
  ref2?: string
}

// ── COD / DeclaredValue / additional services ──────────────────────────────

export interface ShipmentCOD {
  amount: number
  currencyCode?: string
  processingType?: "CASH" | "POSTAL_MONEY_TRANSFER"
  includeShippingPrice?: boolean
  payoutToThirdParty?: boolean
  payoutToLoggedClient?: boolean
  cardPaymentForbidden?: boolean
  fiscalReceiptItems?: {
    description: string
    vatGroup: string
    amount: number
    amountWithVat: number
  }[]
}

export interface ShipmentDeclaredValue {
  amount: number
  fragile?: boolean
}

export interface ShipmentOBPD {
  option: string
  returnShipmentServiceId?: number
  returnShipmentPayer?: ShipmentRole
}

export interface ShipmentAdditionalServices {
  cod?: ShipmentCOD
  declaredValue?: ShipmentDeclaredValue
  fixedTimeDelivery?: number
  deliveryToFloor?: number
  obpd?: ShipmentOBPD
  specialDeliveryId?: number
}

// ── Sender / Recipient ────────────────────────────────────────────────────

export interface ShipmentSender {
  clientId?: number
  phone1?: ShipmentPhoneNumber
  phone2?: ShipmentPhoneNumber
  phone3?: ShipmentPhoneNumber
  clientName?: string
  contactName?: string
  objectName?: string
  email?: string
  privatePerson?: boolean
  /** Door pickup — full address of the sender. */
  address?: ShipmentAddress
  /** Sender drops the parcel off at this office (skips courier pickup). */
  dropoffOfficeId?: number
}

export interface ShipmentRecipient {
  clientId?: number
  phone1?: ShipmentPhoneNumber
  phone2?: ShipmentPhoneNumber
  phone3?: ShipmentPhoneNumber
  clientName?: string
  contactName?: string
  objectName?: string
  email?: string
  privatePerson?: boolean
  /** Door delivery — full address of the recipient. */
  address?: ShipmentAddress
  /** Office pickup by the recipient — use this OR `address`. */
  pickupOfficeId?: number
  autoSelectNearestOffice?: boolean
}

// ── Service / Content / Payment ───────────────────────────────────────────

export interface ShipmentService {
  serviceId: number
  pickupDate?: string
  autoAdjustPickupDate?: boolean
  saturdayDelivery?: boolean
  deferredDays?: number
  additionalServices?: ShipmentAdditionalServices
}

export interface ShipmentContent {
  parcelsCount: number
  totalWeight: number
  contents: string
  package: string
  documents?: boolean
  palletized?: boolean
  parcels?: ShipmentParcelInput[]
  exciseGoods?: boolean
}

export interface ShipmentPayment {
  courierServicePayer: ShipmentRole
  declaredValuePayer?: ShipmentRole
  packagePayer?: ShipmentRole
  thirdPartyClientId?: number
}

// ── Create ────────────────────────────────────────────────────────────────

export interface CreateShipmentRequest {
  sender?: ShipmentSender
  recipient?: ShipmentRecipient
  service: ShipmentService
  content: ShipmentContent
  payment: ShipmentPayment
  shipmentNote?: string
  /** Free-form merchant reference (e.g., Medusa order ID). */
  ref1?: string
  /** Free-form secondary merchant reference. */
  ref2?: string
  consolidationRef?: string
  pendingShipment?: boolean
}

export interface CreatedShipmentParcel {
  id: string
  seqNo?: number
  externalCarrierId?: number
  externalCarrierParcelNumber?: string
}

export interface ShipmentPrice {
  amount: number
  vat: number
  total: number
  currency: string
  details?: Record<string, { amount: number; percent?: number; vatPercent?: number }>
  amountLocal?: number
  vatLocal?: number
  totalLocal?: number
  currencyLocal?: string
  currencyExchangeRate?: number
  currencyExchangeRateUnit?: number
}

export interface CreateShipmentResponse {
  id: string
  parcels: CreatedShipmentParcel[]
  pickupDate?: string
  deliveryDeadline?: string
  price: ShipmentPrice
}

// ── Endpoint class ────────────────────────────────────────────────────────

export class ShipmentEndpoint {
  constructor(private readonly client: SpeedyClient) {}

  /**
   * Creates a new shipment and returns the parcel IDs and price breakdown.
   *
   * @example
   * ```ts
   * const shipment = await speedy.shipment.create({
   *   sender: { clientId: 1234567, dropoffOfficeId: 55 },
   *   recipient: {
   *     privatePerson: true,
   *     phone1: { number: "0888123456" },
   *     clientName: "Ivan Petrov",
   *     pickupOfficeId: 2,
   *   },
   *   service: { serviceId: 505, autoAdjustPickupDate: true },
   *   content: { parcelsCount: 1, totalWeight: 0.5, contents: "books", package: "BOX" },
   *   payment: { courierServicePayer: "RECIPIENT" },
   *   ref1: "order_01ABCDE",
   * })
   * console.log(shipment.id, shipment.parcels[0]?.id)
   * ```
   */
  async create(req: CreateShipmentRequest): Promise<CreateShipmentResponse> {
    return this.client.request<CreateShipmentResponse>(
      "/shipment/",
      req as unknown as Record<string, unknown>,
    )
  }

  /**
   * Cancels a shipment that has not yet been picked up by a courier.
   * Speedy returns a hard `SpeedyApiError` if the shipment is already in transit.
   *
   * @example
   * ```ts
   * await speedy.shipment.cancel("12345678901")
   * await speedy.shipment.cancel("12345678901", "wrong address entered")
   * ```
   */
  async cancel(shipmentId: string, comment?: string): Promise<void> {
    await this.client.request<Record<string, unknown>>(
      "/shipment/cancel/",
      {
        shipmentId,
        ...(comment !== undefined ? { comment } : {}),
      },
    )
  }
}
