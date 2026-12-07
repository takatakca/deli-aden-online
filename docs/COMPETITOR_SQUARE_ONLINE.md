# Deli Aden — Concurrent direct: Square Online (Canada)

Reviewed: 2026-12-06. Source: https://squareup.com/ca/en/online-ordering and https://squareup.com/help/ca/en/article/7142-set-up-self-serve-ordering-and-qr-codes-with-square-online .

## Verified Square features
- Mobile online ordering with pickup, delivery and curbside options.
- POS-to-online menu and inventory synchronization, plus on-demand courier fulfillment.
- Order links through Google, Facebook and Instagram.
- Configurable loyalty and marketing programs.
- Customer reorder and product recommendations.
- QR self-serve ordering with table/location association.

## Repository-grounded Deli Aden capabilities
- Customer order history, reorder and saved favorite orders already exist (`src/components/customer/panels.tsx`); do not reimplement.
- Restaurant-owned menu, menu overrides and availability (`src/routes/menu.tsx`, admin menu), pickup/delivery ordering, operational inventory, driver/dispatch tools, coupon handling and SMS routes are implemented in source. This is not live proof.
- This PR adds an independent and customer-triggered **Partager le menu** control. It uses native browser sharing when available and secure-context clipboard fallback; no third-party SDK, data transmission, purchases or owner provider setup. Browser-initiated sharing only occurs after a visitor chooses it.
- No QR table ordering, physical POS sync, Google/Facebook/Instagram ordering integration, external courier automatic dispatch or customer loyalty reward ledger can be claimed from inspected source. Such features need explicit integration design, permissions, external terms and owner/provider actions before they are presented as real.

## Priority without mock commerce
1. Complete self-hosted PostgreSQL and persist/restore transactions (issue #10) before live ordering, rather than shipping an unverified loyalty or POS ledger.
2. Restore/verify the real domain and Coolify LIVE revision (issue #4).
3. Confirm real restaurant settings, payment/notifications, inventory/kitchen and authorization, one commercial external action at a time (issue #3).
4. Only then scope consented loyalty, QR table/station sessions and provider-verified POS / social ordering integrations with no fake purchase path.

External capabilities are competitor claims, not assurances of Deli Aden readiness. Never send customer messages or purchase a service based on this document.
