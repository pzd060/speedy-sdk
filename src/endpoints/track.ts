import type { SpeedyClient } from "../client.js"

// ── Final operation codes from Speedy docs ─────────────────────────────────
//  -14  Delivered
//  124  Delivered Back to Sender
//  125  Destroyed
//  127  Theft / Burglary
//  128  Cancelled
//  129  Administrative Closure

/** Operation codes Speedy uses for final-state events. */
const DELIVERED_CODES = new Set([-14])
const RETURNED_CODES = new Set([124])
const CANCELLED_CODES = new Set([125, 127, 128, 129])

// ── Derived status ─────────────────────────────────────────────────────────

/**
 * High-level status derived from the latest tracking operation code.
 *
 * - `pickup_pending` — shipment created but not yet collected
 * - `in_transit`     — en route between hubs
 * - `delivered`      — successfully handed to the recipient (op code -14)
 * - `returned`       — delivered back to the sender (op code 124)
 * - `cancelled`      — destroyed / stolen / administratively closed (125, 127, 128, 129)
 */
export type TrackingStatus =
  | "pickup_pending"
  | "in_transit"
  | "delivered"
  | "returned"
  | "cancelled"

// ── Raw API types ──────────────────────────────────────────────────────────

export interface TrackingEvent {
  /** ISO 8601 date-time of the operation. */
  dateTime: string
  /** Speedy's internal operation code. */
  operationCode: number
  /** Human-readable description in the requested language. */
  description?: string
  /** Branch / office / hub where the operation occurred. */
  place?: string
  /** Additional operator comment. */
  comment?: string
  /** Exception codes associated with this operation (e.g., delivery attempt failure reasons). */
  exceptionCodes?: string[]
  /** ID of a return shipment created as a result of this event. */
  returnShipmentId?: string
  /** Name of the consignee who signed for the parcel. */
  consignee?: string
  /** URL of a proof-of-delivery image. */
  podImageURL?: string
}

export interface TrackingResult {
  /** Parcel ID as returned by `client.shipment.create`. */
  parcelId: string
  /** SDK-derived high-level status based on the last operation code. */
  currentStatus: TrackingStatus
  /** Chronological list of all tracking events (oldest first). */
  events: TrackingEvent[]
  /** ISO 8601 date-time when the parcel was delivered, if applicable. */
  deliveredAt?: string
  /** Speedy's own phase enum for the parcel, when available. */
  trackPhase?: string
  /** Per-parcel error from Speedy if this specific parcel could not be tracked. */
  error?: { context: string; message: string; id: string; code: number }
}

// ── Internal raw response shapes ───────────────────────────────────────────

interface RawOperation {
  dateTime?: string
  operationCode?: number
  description?: string
  place?: string
  comment?: string
  exceptionCodes?: string[]
  returnShipmentId?: string
  consignee?: string
  podImageURL?: string
}

interface RawTrackedParcel {
  parcelId?: string
  operations?: RawOperation[]
  trackPhase?: string
  error?: { context: string; message: string; id: string; code: number }
}

interface RawTrackResponse {
  parcels?: RawTrackedParcel[]
}

// ── Status derivation ──────────────────────────────────────────────────────

function deriveStatus(operations: RawOperation[]): TrackingStatus {
  if (operations.length === 0) return "pickup_pending"
  const lastCode = operations[operations.length - 1]?.operationCode ?? 0
  if (DELIVERED_CODES.has(lastCode)) return "delivered"
  if (RETURNED_CODES.has(lastCode)) return "returned"
  if (CANCELLED_CODES.has(lastCode)) return "cancelled"
  return "in_transit"
}

function mapOperation(op: RawOperation): TrackingEvent {
  return {
    dateTime: op.dateTime ?? "",
    operationCode: op.operationCode ?? 0,
    description: op.description,
    place: op.place,
    comment: op.comment,
    exceptionCodes: op.exceptionCodes,
    returnShipmentId: op.returnShipmentId,
    consignee: op.consignee,
    podImageURL: op.podImageURL,
  }
}

function mapParcel(raw: RawTrackedParcel): TrackingResult {
  const ops = raw.operations ?? []
  const events = ops.map(mapOperation)
  const status = deriveStatus(ops)

  const deliveredAt =
    status === "delivered"
      ? ops[ops.length - 1]?.dateTime
      : undefined

  return {
    parcelId: raw.parcelId ?? "",
    currentStatus: status,
    events,
    ...(deliveredAt !== undefined ? { deliveredAt } : {}),
    ...(raw.trackPhase !== undefined ? { trackPhase: raw.trackPhase } : {}),
    ...(raw.error !== undefined ? { error: raw.error } : {}),
  }
}

// ── Endpoint class ────────────────────────────────────────────────────────

export class TrackEndpoint {
  constructor(private readonly client: SpeedyClient) {}

  /**
   * Tracks up to 10 parcels by their IDs in a single request.
   * Returns a `TrackingResult` per parcel including all events and a
   * `currentStatus` derived from the latest operation code.
   *
   * Final statuses (no further events will be recorded):
   * - `"delivered"` (op code -14)
   * - `"returned"` (op code 124 — delivered back to sender)
   * - `"cancelled"` (op codes 125 / 127 / 128 / 129)
   *
   * @example
   * ```ts
   * const results = await speedy.track.byParcels(["12345678901"])
   * for (const r of results) {
   *   console.log(r.parcelId, r.currentStatus, r.deliveredAt)
   * }
   * ```
   */
  async byParcels(parcelIds: string[]): Promise<TrackingResult[]> {
    const raw = await this.client.request<RawTrackResponse>("/track/", {
      parcels: parcelIds.map((id) => ({ id })),
    })
    return (raw.parcels ?? []).map(mapParcel)
  }
}
