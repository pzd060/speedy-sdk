import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { SpeedyClient } from "../src/index.js"
import { SpeedyApiError } from "../src/index.js"
import type { CreateShipmentRequest } from "../src/index.js"

// ── Helpers ────────────────────────────────────────────────────────────────

function makeClient(mockRequest: typeof vi.fn) {
  const client = new SpeedyClient({ username: "u", password: "p" })
  // Replace the request method with a mock
  ;(client as unknown as { request: typeof mockRequest }).request = mockRequest
  return client
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("ShipmentEndpoint.create", () => {
  it("passes the request through and returns the response", async () => {
    const fakeResponse = {
      id: "12345678901",
      parcels: [{ id: "12345678901", seqNo: 1 }],
      pickupDate: "2026-05-06T08:00:00",
      deliveryDeadline: "2026-05-07T17:00:00",
      price: { amount: 3.5, vat: 0.7, total: 4.2, currency: "EUR", details: {} },
    }
    const mockRequest = vi.fn().mockResolvedValue(fakeResponse)
    const client = makeClient(mockRequest)

    const req: CreateShipmentRequest = {
      sender: { clientId: 1234567, dropoffOfficeId: 55 },
      recipient: {
        privatePerson: true,
        phone1: { number: "0888123456" },
        clientName: "Ivan Petrov",
        pickupOfficeId: 2,
      },
      service: { serviceId: 505, autoAdjustPickupDate: true },
      content: { parcelsCount: 1, totalWeight: 0.5, contents: "books", package: "BOX" },
      payment: { courierServicePayer: "RECIPIENT" },
      ref1: "order_01ABCDE",
    }

    const result = await client.shipment.create(req)

    expect(mockRequest).toHaveBeenCalledWith("/shipment/", req)
    expect(result.id).toBe("12345678901")
    expect(result.parcels).toHaveLength(1)
    expect(result.price.currency).toBe("EUR")
    expect(result.price.total).toBe(4.2)
  })

  it("propagates SpeedyApiError on error envelope", async () => {
    const mockRequest = vi.fn().mockRejectedValue(
      new SpeedyApiError({
        context: "SHIPMENT",
        message: "Invalid recipient address",
        id: "abc-123",
        code: 400,
      }),
    )
    const client = makeClient(mockRequest)

    await expect(
      client.shipment.create({
        service: { serviceId: 505 },
        content: { parcelsCount: 1, totalWeight: 1, contents: "test", package: "BOX" },
        payment: { courierServicePayer: "SENDER" },
      }),
    ).rejects.toBeInstanceOf(SpeedyApiError)
  })
})

describe("ShipmentEndpoint.cancel", () => {
  it("calls /shipment/cancel/ with shipmentId in the body", async () => {
    const mockRequest = vi.fn().mockResolvedValue({})
    const client = makeClient(mockRequest)

    await client.shipment.cancel("12345678901")

    expect(mockRequest).toHaveBeenCalledWith("/shipment/cancel/", {
      shipmentId: "12345678901",
    })
  })

  it("includes comment when provided", async () => {
    const mockRequest = vi.fn().mockResolvedValue({})
    const client = makeClient(mockRequest)

    await client.shipment.cancel("99988877766", "wrong address")

    expect(mockRequest).toHaveBeenCalledWith("/shipment/cancel/", {
      shipmentId: "99988877766",
      comment: "wrong address",
    })
  })

  it("propagates SpeedyApiError if Speedy rejects the cancellation", async () => {
    const mockRequest = vi.fn().mockRejectedValue(
      new SpeedyApiError({
        context: "SHIPMENT",
        message: "Already picked up",
        id: "err-456",
        code: 422,
      }),
    )
    const client = makeClient(mockRequest)

    await expect(client.shipment.cancel("12345678901")).rejects.toBeInstanceOf(
      SpeedyApiError,
    )
  })
})
