import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { SpeedyClient } from "../src/index.js"
import { SpeedyApiError } from "../src/index.js"

// ── Helpers ────────────────────────────────────────────────────────────────

const FAKE_PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46]) // %PDF magic bytes

function makeFetchMock(
  status: number,
  contentType: string,
  body: BodyInit,
) {
  return vi.fn().mockResolvedValue(
    new Response(body, {
      status,
      headers: { "Content-Type": contentType },
    }),
  )
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe("PrintEndpoint.shipment", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("returns Uint8Array PDF bytes on success", async () => {
    const mockFetch = makeFetchMock(200, "application/pdf", FAKE_PDF)
    const client = new SpeedyClient({
      username: "u",
      password: "p",
      fetch: mockFetch,
    })

    const result = await client.print.shipment({
      parcels: [{ parcel: { id: "12345678901" } }],
      paperSize: "A6",
    })

    expect(result.pdf).toBeInstanceOf(Uint8Array)
    expect(result.pdf[0]).toBe(0x25) // '%'
    expect(result.pdf[1]).toBe(0x50) // 'P'
  })

  it("sends correct payload to /print/ endpoint", async () => {
    const mockFetch = makeFetchMock(200, "application/pdf", FAKE_PDF)
    const client = new SpeedyClient({
      username: "testuser",
      password: "testpass",
      fetch: mockFetch,
    })

    await client.print.shipment({
      parcels: [{ parcel: { id: "99900001" } }],
      paperSize: "A4",
      additionalWaybillSenderCopy: "ON_SAME_PAGE",
    })

    expect(mockFetch).toHaveBeenCalledOnce()
    const [url, opts] = mockFetch.mock.calls[0]!
    expect(url).toContain("/print/")
    const sentBody = JSON.parse(opts.body as string)
    expect(sentBody.userName).toBe("testuser")
    expect(sentBody.paperSize).toBe("A4")
    expect(sentBody.parcels).toEqual([{ parcel: { id: "99900001" } }])
    expect(sentBody.additionalWaybillSenderCopy).toBe("ON_SAME_PAGE")
  })

  it("defaults paperSize to A4 when not specified", async () => {
    const mockFetch = makeFetchMock(200, "application/pdf", FAKE_PDF)
    const client = new SpeedyClient({ username: "u", password: "p", fetch: mockFetch })

    await client.print.shipment({ parcels: [{ parcel: { id: "111" } }] })

    const sentBody = JSON.parse(mockFetch.mock.calls[0]![1].body as string)
    expect(sentBody.paperSize).toBe("A4")
  })

  it("throws SpeedyApiError when Speedy returns a JSON error envelope", async () => {
    const errorJson = JSON.stringify({
      error: {
        context: "PRINT",
        message: "Parcel not found",
        id: "err-789",
        code: 404,
      },
    })
    const mockFetch = makeFetchMock(200, "application/json", errorJson)
    const client = new SpeedyClient({ username: "u", password: "p", fetch: mockFetch })

    await expect(
      client.print.shipment({ parcels: [{ parcel: { id: "bad-id" } }] }),
    ).rejects.toBeInstanceOf(SpeedyApiError)
  })
})
