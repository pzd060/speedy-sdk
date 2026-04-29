import { describe, it, expect } from "vitest"
import { SpeedyClient } from "../src/index.js"

const username = process.env.SPEEDY_USERNAME
const password = process.env.SPEEDY_PASSWORD

const hasCreds = Boolean(username && password)
const itLive = hasCreds ? it : it.skip

describe("SpeedyClient — live API", () => {
  if (!hasCreds) {
    it.skip("set SPEEDY_USERNAME and SPEEDY_PASSWORD to run integration tests", () => {
      expect.soft(true).toBe(true)
    })
  }

  const speedy = hasCreds
    ? new SpeedyClient({
        username: username!,
        password: password!,
        language: "EN",
        ...(process.env.SPEEDY_BASE_URL
          ? { baseUrl: process.env.SPEEDY_BASE_URL }
          : {}),
      })
    : (null as unknown as SpeedyClient)

  itLive("lists at least one contract client", async () => {
    const clients = await speedy.contract.list()
    expect(clients.length).toBeGreaterThanOrEqual(1)
    expect(clients[0]).toHaveProperty("clientId")
  })

  itLive("finds Sofia (id 68134) by name", async () => {
    const sites = await speedy.location.findSites({
      countryId: 100,
      name: "София",
    })
    const sofia = sites.find((s) => s.name.toUpperCase() === "SOFIA")
    expect(sofia).toBeDefined()
    expect(sofia?.id).toBe(68134)
  })

  itLive("finds ул. Кпинка in Sofia (street id 5322)", async () => {
    const streets = await speedy.location.findStreets({
      siteId: 68134,
      name: "Къпинка",
    })
    expect(streets.find((s) => s.id === 5322)).toBeDefined()
  })

  itLive("lists Sofia offices", async () => {
    const offices = await speedy.location.findOffices({ siteId: 68134 })
    expect(offices.length).toBeGreaterThan(10)
  })

  itLive(
    "quotes Yambol→Sofia office #2 with drop-off discount (under €5)",
    async () => {
      const [primary] = await speedy.contract.list()
      const res = await speedy.calculate({
        sender: { clientId: primary!.clientId, dropoffOfficeId: 55 },
        recipient: { privatePerson: true, pickupOfficeId: 2 },
        service: { serviceIds: [505], autoAdjustPickupDate: true },
        content: {
          parcelsCount: 1,
          totalWeight: 1.0,
          contents: "books",
          package: "BOX",
        },
        payment: { courierServicePayer: "RECIPIENT" },
      })
      expect(res.calculations).toHaveLength(1)
      const calc = res.calculations[0]!
      expect(calc.serviceId).toBe(505)
      expect(calc.price.currency).toBe("EUR")
      expect(calc.price.total).toBeGreaterThan(0)
      expect(calc.price.total).toBeLessThan(5)
    },
  )

  itLive(
    "quotes Yambol→Sofia/Кпинка 20А address delivery (€3–€10)",
    async () => {
      const [primary] = await speedy.contract.list()
      const res = await speedy.calculate({
        sender: { clientId: primary!.clientId, dropoffOfficeId: 55 },
        recipient: {
          privatePerson: true,
          addressLocation: {
            siteId: 68134,
            streetId: 5322,
            streetNo: "20А",
          },
        },
        service: { serviceIds: [505], autoAdjustPickupDate: true },
        content: {
          parcelsCount: 1,
          totalWeight: 1.0,
          contents: "books",
          package: "BOX",
        },
        payment: { courierServicePayer: "RECIPIENT" },
      })
      expect(res.calculations).toHaveLength(1)
      const total = res.calculations[0]!.price.total
      expect(total).toBeGreaterThan(3)
      expect(total).toBeLessThan(10)
    },
  )
})
