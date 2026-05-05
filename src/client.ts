import { SpeedyApiError, type SpeedyErrorBody } from "./errors.js"
import { ContractEndpoint } from "./endpoints/contract.js"
import { LocationEndpoint } from "./endpoints/location.js"
import {
  calculate as calculateRequest,
  type CalculationRequest,
  type CalculationResponse,
} from "./endpoints/calculate.js"
import { ShipmentEndpoint } from "./endpoints/shipment.js"
import { PrintEndpoint } from "./endpoints/print.js"
import { TrackEndpoint } from "./endpoints/track.js"
import type { Language, SpeedyClientOptions } from "./types.js"

const DEFAULT_BASE_URL = "https://api.speedy.bg/v1"
const DEFAULT_LANGUAGE: Language = "EN"

/**
 * Typed client for the Speedy Bulgaria REST API.
 *
 * Every request is authenticated by injecting `userName` and `password` into
 * the JSON body — Speedy does not use API keys, OAuth, or headers for auth.
 *
 * @example
 * const speedy = new SpeedyClient({
 *   username: process.env.SPEEDY_USERNAME!,
 *   password: process.env.SPEEDY_PASSWORD!,
 * })
 * const clients = await speedy.contract.list()
 */
export class SpeedyClient {
  readonly baseUrl: string
  readonly contract: ContractEndpoint
  readonly location: LocationEndpoint
  readonly shipment: ShipmentEndpoint
  readonly print: PrintEndpoint
  readonly track: TrackEndpoint

  private readonly username: string
  private readonly password: string
  private readonly language: Language
  private readonly clientSystemId: number | undefined
  private readonly fetchImpl: typeof fetch

  constructor(opts: SpeedyClientOptions) {
    if (!opts?.username) {
      throw new Error("SpeedyClient: `username` is required")
    }
    if (!opts.password) {
      throw new Error("SpeedyClient: `password` is required")
    }

    this.username = opts.username
    this.password = opts.password
    this.language = opts.language ?? DEFAULT_LANGUAGE
    this.clientSystemId = opts.clientSystemId
    this.baseUrl = (opts.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "")

    const fetchImpl = opts.fetch ?? globalThis.fetch
    if (!fetchImpl) {
      throw new Error(
        "SpeedyClient: no fetch implementation found. Pass `fetch` explicitly on Node < 18.",
      )
    }
    this.fetchImpl = fetchImpl

    this.contract = new ContractEndpoint(this)
    this.location = new LocationEndpoint(this)
    this.shipment = new ShipmentEndpoint(this)
    this.print = new PrintEndpoint(this)
    this.track = new TrackEndpoint(this)
  }

  /**
   * POSTs to a Speedy endpoint with auth fields injected. Throws
   * {@link SpeedyApiError} when Speedy returns an `error` envelope.
   *
   * @internal — endpoint classes use this; consumers usually call the
   * higher-level methods on `client.contract`, `client.location`, etc.
   */
  async request<T>(
    path: string,
    body: Record<string, unknown> = {},
  ): Promise<T> {
    const url = `${this.baseUrl}${path.startsWith("/") ? path : `/${path}`}`
    const payload: Record<string, unknown> = {
      userName: this.username,
      password: this.password,
      language: this.language,
      ...body,
    }
    if (this.clientSystemId !== undefined) {
      payload.clientSystemId = this.clientSystemId
    }

    const res = await this.fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })

    const text = await res.text()
    let data: unknown
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      throw new Error(
        `SpeedyClient: non-JSON response from ${path} (HTTP ${res.status}): ${text.slice(0, 200)}`,
      )
    }

    if (isErrorEnvelope(data)) {
      throw new SpeedyApiError(data.error)
    }
    if (!res.ok) {
      throw new Error(`SpeedyClient: HTTP ${res.status} on ${path}`)
    }
    return data as T
  }

  /** Quote one or more services for a shipment. */
  calculate(req: CalculationRequest): Promise<CalculationResponse> {
    return calculateRequest(this, req)
  }
}

function isErrorEnvelope(data: unknown): data is { error: SpeedyErrorBody } {
  return (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof (data as { error: unknown }).error === "object" &&
    (data as { error: unknown }).error !== null
  )
}
