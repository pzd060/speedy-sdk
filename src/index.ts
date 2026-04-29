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
