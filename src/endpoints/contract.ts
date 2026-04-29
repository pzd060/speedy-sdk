import type { SpeedyClient } from "../client.js"

export interface ContractAddress {
  countryId: number
  siteId: number
  siteType?: string
  siteName?: string
  postCode?: string
  streetId?: number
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

export interface ContractClient {
  clientId: number
  address: ContractAddress
  email?: string
  privatePerson: boolean
  phones?: { number: string }[]
}

export interface ContractListResponse {
  clients: ContractClient[]
}

export class ContractEndpoint {
  constructor(private readonly client: SpeedyClient) {}

  /**
   * Lists every client tied to the authenticated contract. Useful as a
   * cheap credentials self-test — a 200 here means the username/password
   * are valid.
   */
  async list(): Promise<ContractClient[]> {
    const res = await this.client.request<ContractListResponse>(
      "/client/contract/",
    )
    return res.clients ?? []
  }
}
