export { SpeedyClient } from "./client.js"
export { SpeedyApiError, type SpeedyErrorBody } from "./errors.js"
export type { Language, SpeedyClientOptions } from "./types.js"

export type {
  ContractAddress,
  ContractClient,
  ContractListResponse,
} from "./endpoints/contract.js"

export type {
  FindOfficesParams,
  FindSitesParams,
  FindStreetsParams,
  Office,
  OfficeAddress,
  OfficeWorkingTime,
  Site,
  Street,
} from "./endpoints/location.js"

export type {
  AddressLocation,
  AdditionalServices,
  Calculation,
  CalculationContent,
  CalculationParty,
  CalculationPayment,
  CalculationPrice,
  CalculationRequest,
  CalculationResponse,
  CalculationService,
  CodOptions,
  DeclaredValueOptions,
  ParcelDimensions,
  ParcelInput,
  Payer,
  PhoneNumber,
  PriceComponent,
} from "./endpoints/calculate.js"

export type {
  ShipmentAddress,
  ShipmentAdditionalServices,
  ShipmentCOD,
  ShipmentContent,
  ShipmentDeclaredValue,
  ShipmentOBPD,
  ShipmentParcelInput,
  ShipmentParcelSize,
  ShipmentPayment,
  ShipmentPhoneNumber,
  ShipmentRecipient,
  ShipmentRole,
  ShipmentSender,
  ShipmentService,
  ShipmentPrice,
  CreateShipmentRequest,
  CreateShipmentResponse,
  CreatedShipmentParcel,
} from "./endpoints/shipment.js"

export type {
  ParcelToPrint,
  PrintAdditionalWaybillSenderCopy,
  PrintPaperSize,
  PrintParcelRef,
  PrintRequest,
  PrintResponse,
} from "./endpoints/print.js"

export type {
  TrackingEvent,
  TrackingResult,
  TrackingStatus,
} from "./endpoints/track.js"
