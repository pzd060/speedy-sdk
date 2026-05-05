import { describe, it, expect, vi } from "vitest"
import { SpeedyClient } from "../src/index.js"
import { SpeedyApiError } from "../src/index.js"

// ── Helpers ────────────────────────────────────────────────────────────────

function makeClient(mockRequest: ReturnType<typeof vi.fn>) {
  const client = new SpeedyClient({ username: "u", password: "p" })
  ;(client as unknown as { request: typeof mockRequest }).request = mockRequest
  return client
}

// ── Fixtures ───────────────────────────────────────────────────────────────

const IN_TRANSIT_RESPONSE = {
  parcels: [
    {
      parcelId: "299999990",
      trackPhase: "IN_TRANSIT",
      operations: [
        {
          dateTime: "2026-05-05T10:00:00",
          operationCode: 10,
          description: "Shipment accepted",
          place: "Sofia Hub",
        },
        {
          dateTime: "2026-05-05T14:30:00",
          operationCode: 20,
          description: "In transit",
          place: "Plovdiv Hub",
        },
      ],
    },
  ],
}

const DELIVERED_RESPONSE = {
  parcels: [
    {
      parcelId: "299999991",
      trackPhase: "DELIVERED",
      operations: [
        {
          dateTime: "2026-05-05T10:00:00",
          operationCode: 10,
          description: "Shipment accepted",
        },
        {
          dateTime: "2026-05-06T11:20:00",
          operationCode: -14,
          description: "Delivered",
          consignee: "Ivan Petrov",
        },
      ],
    },
  ],
}

const RETURNED_RESPONSE = {
  parcels: [
    {
      parcelId: "299999992",
      operations: [
        { dateTime: "2026-05-01T09:00:00", operationCode: 10 },
        { dateTime: "2026-05-04T16:00:00", operationCode: 124, description: "Returned to sender" },
      ],
    },
  ],
}

const CANCELLED_RESPONSE = {
  parcels: [
    {
      parcelId: "299999993",
      operations: [
        { dateTime: "2026-05-02T08:00:00", operationCode: 10 },
        { dateTime: "2026-05-02T09:00:00", operationCode: 128, description: "Cancelled" },
      ],
    },
  ],
}

const PENDING_RESPONSE = {
  parcels: [
    {
      parcelId: "299999994",
      operations: [],
    },
  ],
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("TrackEndpoint.byParcels", () => {
  it("sends correct body to /track/", async () => {
    const mockRequest = vi.fn().mockResolvedValue(IN_TRANSIT_RESPONSE)
    const client = makeClient(mockRequest)

    await client.track.byParcels(["299999990"])

    expect(mockRequest).toHaveBeenCalledWith("/track/", {
      parcels: [{ id: "299999990" }],
    })
  })

  it("sends multiple parcels in one request", async () => {
    const mockRequest = vi.fn().mockResolvedValue({
      parcels: [
        { parcelId: "299999990", operations: [] },
        { parcelId: "299999991", operations: [] },
      ],
    })
    const client = makeClient(mockRequest)

    await client.track.byParcels(["299999990", "299999991"])

    expect(mockRequest).toHaveBeenCalledWith("/track/", {
      parcels: [{ id: "299999990" }, { id: "299999991" }],
    })
  })

  it('derives status "in_transit" for non-final operation codes', async () => {
    const mockRequest = vi.fn().mockResolvedValue(IN_TRANSIT_RESPONSE)
    const client = makeClient(mockRequest)

    const results = await client.track.byParcels(["299999990"])

    expect(results).toHaveLength(1)
    expect(results[0]!.currentStatus).toBe("in_transit")
    expect(results[0]!.parcelId).toBe("299999990")
    expect(results[0]!.events).toHaveLength(2)
    expect(results[0]!.deliveredAt).toBeUndefined()
  })

  it('derives status "delivered" for operation code -14', async () => {
    const mockRequest = vi.fn().mockResolvedValue(DELIVERED_RESPONSE)
    const client = makeClient(mockRequest)

    const results = await client.track.byParcels(["299999991"])

    expect(results[0]!.currentStatus).toBe("delivered")
    expect(results[0]!.deliveredAt).toBe("2026-05-06T11:20:00")
    expect(results[0]!.events[1]!.consignee).toBe("Ivan Petrov")
  })

  it('derives status "returned" for operation code 124', async () => {
    const mockRequest = vi.fn().mockResolvedValue(RETURNED_RESPONSE)
    const client = makeClient(mockRequest)

    const results = await client.track.byParcels(["299999992"])

    expect(results[0]!.currentStatus).toBe("returned")
    expect(results[0]!.deliveredAt).toBeUndefined()
  })

  it('derives status "cancelled" for operation codes 125/127/128/129', async () => {
    const mockRequest = vi.fn().mockResolvedValue(CANCELLED_RESPONSE)
    const client = makeClient(mockRequest)

    const results = await client.track.byParcels(["299999993"])

    expect(results[0]!.currentStatus).toBe("cancelled")
  })

  it('derives status "pickup_pending" when operations array is empty', async () => {
    const mockRequest = vi.fn().mockResolvedValue(PENDING_RESPONSE)
    const client = makeClient(mockRequest)

    const results = await client.track.byParcels(["299999994"])

    expect(results[0]!.currentStatus).toBe("pickup_pending")
    expect(results[0]!.events).toHaveLength(0)
  })

  it("propagates SpeedyApiError on error envelope", async () => {
    const mockRequest = vi.fn().mockRejectedValue(
      new SpeedyApiError({
        context: "TRACK",
        message: "Shipment not accessible",
        id: "err-track",
        code: 403,
      }),
    )
    const client = makeClient(mockRequest)

    await expect(
      client.track.byParcels(["bad-parcel"]),
    ).rejects.toBeInstanceOf(SpeedyApiError)
  })

  it("includes trackPhase from the raw response when present", async () => {
    const mockRequest = vi.fn().mockResolvedValue(IN_TRANSIT_RESPONSE)
    const client = makeClient(mockRequest)

    const results = await client.track.byParcels(["299999990"])

    expect(results[0]!.trackPhase).toBe("IN_TRANSIT")
  })
})
