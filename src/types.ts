export type Language = "EN" | "BG" | "RO" | "GR" | "CZ"

export interface SpeedyClientOptions {
  /** Speedy account username (the value Speedy calls `userName`). */
  username: string
  /** Speedy account password. */
  password: string
  /** Response language. Defaults to "EN". */
  language?: Language
  /** Override the API base URL. Defaults to "https://api.speedy.bg/v1". */
  baseUrl?: string
  /** Custom fetch implementation. Defaults to globalThis.fetch (Node ≥ 18). */
  fetch?: typeof fetch
  /** Optional integrator identifier issued by Speedy. */
  clientSystemId?: number
}
