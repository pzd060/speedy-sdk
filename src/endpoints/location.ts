import type { SpeedyClient } from "../client.js"

export interface FindSitesParams {
  countryId?: number
  name?: string
  postCode?: string
  type?: string
  region?: string
  municipality?: string
}

export interface Site {
  id: number
  countryId: number
  type?: string
  name: string
  postCode?: string
  region?: string
  municipality?: string
  x?: number
  y?: number
}

export interface FindStreetsParams {
  siteId: number
  name?: string
  type?: string
}

export interface Street {
  id: number
  type?: string
  name: string
}

export interface FindOfficesParams {
  siteId?: number
  countryId?: number
  name?: string
}

export interface OfficeAddress {
  countryId?: number
  siteId?: number
  siteType?: string
  siteName?: string
  postCode?: string
  streetType?: string
  streetName?: string
  streetNo?: string
  addressNote?: string
  x?: number
  y?: number
  fullAddressString?: string
  siteAddressString?: string
  localAddressString?: string
}

export interface OfficeWorkingTime {
  workingTimeFrom?: string
  workingTimeTo?: string
  workingTimeHalfFrom?: string
  workingTimeHalfTo?: string
  workingTimeDayOffFrom?: string
  workingTimeDayOffTo?: string
  workingDays?: { workingDay: string; standardSchedule: boolean }[]
}

export interface Office extends OfficeWorkingTime {
  id: number
  name: string
  nameEn?: string
  siteId?: number
  type?: string
  address?: OfficeAddress
  cargoTypesAllowed?: string[]
  palletOffice?: boolean
}

export class LocationEndpoint {
  constructor(private readonly client: SpeedyClient) {}

  async findSites(params: FindSitesParams = {}): Promise<Site[]> {
    const res = await this.client.request<{ sites?: Site[] }>(
      "/location/site/",
      params as unknown as Record<string, unknown>,
    )
    return res.sites ?? []
  }

  async findStreets(params: FindStreetsParams): Promise<Street[]> {
    const res = await this.client.request<{ streets?: Street[] }>(
      "/location/street/",
      params as unknown as Record<string, unknown>,
    )
    return res.streets ?? []
  }

  async findOffices(params: FindOfficesParams = {}): Promise<Office[]> {
    const res = await this.client.request<{ offices?: Office[] }>(
      "/location/office/",
      params as unknown as Record<string, unknown>,
    )
    return res.offices ?? []
  }
}
