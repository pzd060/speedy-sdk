# Changelog

## 0.2.0 — 2026-05-05

### Added

- **`client.shipment.create(req)`** — creates a Speedy shipment (`POST /shipment/`).
  Returns `CreateShipmentResponse` with the shipment ID, per-parcel IDs, pickup date, delivery deadline, and price breakdown. Supports door-to-door, door-to-office, and drop-off-office sender modes. Includes COD, declared value, and delivery-to-floor additional services.

- **`client.shipment.cancel(shipmentId, comment?)`** — cancels a shipment that has not yet been picked up (`POST /shipment/cancel/`). Throws `SpeedyApiError` if the parcel is already in transit.

- **`client.print.shipment(req)`** — fetches a PDF waybill/label (`POST /print/`).
  Always returns `{ pdf: Uint8Array }` of raw PDF bytes. Supports `paperSize` (`"A4"`, `"A6"`, `"A4_4xA6"`) and `additionalWaybillSenderCopy` options.

- **`client.track.byParcels(parcelIds)`** — tracks up to 10 parcels in one call (`POST /track/`). Returns `TrackingResult[]`, each with a `currentStatus` discriminated union (`"pickup_pending"`, `"in_transit"`, `"delivered"`, `"returned"`, `"cancelled"`) derived from Speedy's operation codes, a `deliveredAt` timestamp when applicable, and the full `events` array.

### New types exported from the package root

`CreateShipmentRequest`, `CreateShipmentResponse`, `CreatedShipmentParcel`,
`ShipmentSender`, `ShipmentRecipient`, `ShipmentService`, `ShipmentContent`,
`ShipmentPayment`, `ShipmentPrice`, `ShipmentRole`, `ShipmentAddress`,
`ShipmentPhoneNumber`, `ShipmentParcelSize`, `ShipmentParcelInput`,
`ShipmentAdditionalServices`, `ShipmentCOD`, `ShipmentDeclaredValue`, `ShipmentOBPD`,
`PrintRequest`, `PrintResponse`, `PrintPaperSize`, `PrintAdditionalWaybillSenderCopy`,
`ParcelToPrint`, `PrintParcelRef`,
`TrackingResult`, `TrackingEvent`, `TrackingStatus`

## 0.1.0 — initial release

Contract info (`/client/contract/`), location lookup (`/location/site/`, `/location/street/`, `/location/office/`), and price calculation (`/calculate/`).
