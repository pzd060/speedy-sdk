/**
 * Quote a Speedy parcel to a pick-up office and print the response.
 *
 *   SPEEDY_USERNAME=... SPEEDY_PASSWORD=... \
 *     pnpm tsx examples/quote-to-office.ts
 */
import { SpeedyClient } from "../src/index.js"

const username = process.env.SPEEDY_USERNAME
const password = process.env.SPEEDY_PASSWORD
if (!username || !password) {
  console.error("Set SPEEDY_USERNAME and SPEEDY_PASSWORD before running.")
  process.exit(1)
}

const speedy = new SpeedyClient({ username, password, language: "EN" })

const [primary] = await speedy.contract.list()
if (!primary) throw new Error("No contract clients on this account")

const quote = await speedy.calculate({
  sender: { clientId: primary.clientId, dropoffOfficeId: 55 },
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

for (const calc of quote.calculations) {
  console.log(
    `service ${calc.serviceId}: ${calc.price.total} ${calc.price.currency}` +
      ` (pickup ${calc.pickupDate}, delivery deadline ${calc.deliveryDeadline})`,
  )
}
