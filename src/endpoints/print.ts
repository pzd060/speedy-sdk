import { SpeedyApiError, type SpeedyErrorBody } from "../errors.js"
import type { SpeedyClient } from "../client.js"

// ── Request types ──────────────────────────────────────────────────────────

export type PrintPaperSize = "A4" | "A6" | "A4_4xA6"

export type PrintAdditionalWaybillSenderCopy =
  | "NONE"
  | "ON_SAME_PAGE"
  | "ON_SINGLE_PAGE"

export interface PrintParcelRef {
  id: string
  externalCarrierParcelNumber?: string
  fullBarcode?: string
}

export interface ParcelToPrint {
  /** The parcel ID returned by `client.shipment.create`. */
  parcel: PrintParcelRef
}

export interface PrintRequest {
  /** List of parcel IDs to include on the waybill. */
  parcels: ParcelToPrint[]
  /**
   * Output paper size.
   * - `"A4"` — standard A4, landscape
   * - `"A6"` — thermal label
   * - `"A4_4xA6"` — four A6 labels on one A4 sheet
   * @default "A4"
   */
  paperSize?: PrintPaperSize
  /**
   * Whether to include a sender copy on the printout.
   * @default "NONE"
   */
  additionalWaybillSenderCopy?: PrintAdditionalWaybillSenderCopy
}

// ── Response type ─────────────────────────────────────────────────────────

export interface PrintResponse {
  /** Raw PDF bytes ready to write to disk or stream to the browser. */
  pdf: Uint8Array
}

// ── Endpoint class ────────────────────────────────────────────────────────

/**
 * Builds the Speedy auth body the same way `SpeedyClient.request` does, but
 * without going through `client.request` because the print endpoint returns
 * raw `application/pdf` bytes instead of JSON.
 */
function buildPrintBody(
  client: SpeedyClient,
  req: PrintRequest,
): Record<string, unknown> {
  return {
    userName: (client as unknown as { username: string }).username,
    password: (client as unknown as { password: string }).password,
    language: (client as unknown as { language: string }).language,
    ...(
      (client as unknown as { clientSystemId?: number }).clientSystemId !== undefined
        ? { clientSystemId: (client as unknown as { clientSystemId: number }).clientSystemId }
        : {}
    ),
    paperSize: req.paperSize ?? "A4",
    parcels: req.parcels,
    ...(req.additionalWaybillSenderCopy !== undefined
      ? { additionalWaybillSenderCopy: req.additionalWaybillSenderCopy }
      : {}),
  }
}

export class PrintEndpoint {
  constructor(private readonly client: SpeedyClient) {}

  /**
   * Fetches a waybill (shipping label) as a PDF for the given parcel IDs.
   * Always returns `Uint8Array` of raw PDF bytes regardless of how Speedy
   * sends them.
   *
   * @example
   * ```ts
   * const { pdf } = await speedy.print.shipment({
   *   parcels: [{ parcel: { id: shipment.parcels[0].id } }],
   *   paperSize: "A6",
   * })
   * // Write to disk or stream in an HTTP response:
   * fs.writeFileSync("label.pdf", pdf)
   * ```
   */
  async shipment(req: PrintRequest): Promise<PrintResponse> {
    const url = `${this.client.baseUrl}/print/`
    const fetchImpl = (this.client as unknown as { fetchImpl: typeof fetch })
      .fetchImpl

    const body = buildPrintBody(this.client, req)

    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })

    // On error Speedy returns a JSON envelope even from the print endpoint.
    const contentType = res.headers.get("content-type") ?? ""
    if (!contentType.includes("application/pdf")) {
      // Likely an error response — parse JSON and let SpeedyApiError propagate.
      const text = await res.text()
      let data: unknown
      try {
        data = text ? JSON.parse(text) : {}
      } catch {
        throw new Error(
          `SpeedyClient: non-JSON error response from /print/ (HTTP ${res.status}): ${text.slice(0, 200)}`,
        )
      }
      if (
        typeof data === "object" &&
        data !== null &&
        "error" in data &&
        typeof (data as { error: unknown }).error === "object" &&
        (data as { error: unknown }).error !== null
      ) {
        throw new SpeedyApiError(
          (data as { error: SpeedyErrorBody }).error,
        )
      }
      throw new Error(`SpeedyClient: HTTP ${res.status} from /print/`)
    }

    const buffer = await res.arrayBuffer()
    return { pdf: new Uint8Array(buffer) }
  }
}
