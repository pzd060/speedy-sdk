import type { SpeedyClient } from "../client.js"

export type Payer = "SENDER" | "RECIPIENT" | "THIRD_PARTY"

export interface AddressLocation {
  countryId?: number
  siteId?: number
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
  x?: number
  y?: number
}

export interface PhoneNumber {
  number: string
  internal?: string
}

export interface CalculationParty {
  clientId?: number
  privatePerson?: boolean
  contactName?: string
  email?: string
  phone1?: PhoneNumber
  phone2?: PhoneNumber
  phone3?: PhoneNumber
  /** Speedy office id where the parcel is dropped off (sender) or collected (recipient). */
  pickupOfficeId?: number
  /** Sender-only — id of the office where the sender will drop off the parcel. */
  dropoffOfficeId?: number
  addressLocation?: AddressLocation
}

export interface CodOptions {
  amount: number
  processingType?: "CASH" | "POSTAL_MONEY_TRANSFER"
  fixedTime?: string
  payoutBankAccountId?: number
  includeShippingPrice?: boolean
}

export interface DeclaredValueOptions {
  amount: number
  fragile?: boolean
  ignoreIfNotApplicable?: boolean
}

export interface AdditionalServices {
  cod?: CodOptions
  declaredValue?: DeclaredValueOptions
  obpd?: {
    option: string
    returnShipmentServiceId?: number
    returnShipmentPayer?: Payer
  }
  fixedTimeDelivery?: string
  deliveryToFloor?: number
  parcelTracking?: boolean
  fragile?: boolean
  refrigerated?: boolean
}

export interface CalculationService {
  serviceIds: number[]
  pickupDate?: string
  autoAdjustPickupDate?: boolean
  deferredDays?: number
  saturdayDelivery?: boolean
  serviceOfficeId?: number
  additionalServices?: AdditionalServices
  deliveryToFloorNo?: number
}

export interface ParcelDimensions {
  width: number
  depth: number
  height: number
}

export interface ParcelInput {
  id?: string
  seqNo?: number
  ref1?: string
  ref2?: string
  weight?: number
  size?: ParcelDimensions
}

export interface CalculationContent {
  parcelsCount: number
  totalWeight: number
  contents: string
  package: string
  documents?: boolean
  palletized?: boolean
  parcels?: ParcelInput[]
}

export interface CalculationPayment {
  courierServicePayer: Payer
  declaredValuePayer?: Payer
  packagePayer?: Payer
  thirdPartyClientId?: number
  discountCardId?: string
}

export interface CalculationRequest {
  sender?: CalculationParty
  recipient?: CalculationParty
  service: CalculationService
  content: CalculationContent
  payment: CalculationPayment
  shipmentNote?: string
  ref1?: string
  ref2?: string
  consolidationRef?: string
}

export interface PriceComponent {
  amount: number
  percent?: number
  vatPercent?: number
}

export interface CalculationPrice {
  amount: number
  vat: number
  total: number
  currency: string
  details: Record<string, PriceComponent>
  amountLocal?: number
  vatLocal?: number
  totalLocal?: number
  currencyLocal?: string
  detailsLocal?: Record<string, PriceComponent>
  currencyExchangeRate?: number
  currencyExchangeRateUnit?: number
}

export interface Calculation {
  serviceId: number
  serviceName?: string
  price: CalculationPrice
  pickupDate?: string
  deliveryDeadline?: string
  deliveryDeadlineWorkDayType?: string
  warning?: string
}

export interface CalculationResponse {
  calculations: Calculation[]
}

export async function calculate(
  client: SpeedyClient,
  req: CalculationRequest,
): Promise<CalculationResponse> {
  return client.request<CalculationResponse>(
    "/calculate/",
    req as unknown as Record<string, unknown>,
  )
}
