# Welcome offer — 20% off a new customer's first order

The popup on site entry, the cart's auto-apply, and the honest limits of
"first order only" on this Saleor backend.

## What ships

| Piece | Where |
| --- | --- |
| Offer config (code, %, end date) | env vars, read at request time — `src/lib/welcomeOffer.ts` |
| Eligibility (new customer or not) | `src/lib/welcomeOfferEligibility.ts` |
| Welcome popup (ar/en, mobile/desktop) | `src/ui/components/welcome-offer/WelcomeOfferModal.tsx`, mounted in `src/app/[locale]/[channel]/(main)/layout.tsx` |
| Auto-apply on the cart | `src/ui/components/welcome-offer/WelcomeOfferAutoApply.tsx` + `cart/welcomeOfferActions.ts` |
| Copy | `src/messages/{en,ar}.json` → `welcomeOffer.*` |

The offer is **dark by default**. Nothing renders and no code is applied until
`WELCOME_OFFER_ENABLED=true` and `WELCOME_OFFER_CODE` is set.

## Turning it on

1. Dashboard → Discounts → Vouchers → create the voucher (see settings below).
2. Set the env vars on the server and restart the storefront container:

   ```
   WELCOME_OFFER_ENABLED=true
   WELCOME_OFFER_CODE=WELCOME20
   WELCOME_OFFER_PERCENT=20
   WELCOME_OFFER_ENDS_AT=2027-01-15T20:59:59Z   # optional, drives the countdown
   ```

3. `WELCOME_OFFER_PERCENT` and `WELCOME_OFFER_ENDS_AT` must match the voucher's
   value and end date — the popup is only copy, Saleor is the authority.

## Voucher settings this copy assumes

- Type `ENTIRE_ORDER`, value `PERCENTAGE`, value `20`, channel: UAE.
- **Apply once per customer** (`applyOncePerCustomer: true`). This is what makes
  "one per customer" real: Saleor records the redemption per email and rejects
  a second attempt (`This offer is only valid once per customer.`).
- Optional `usageLimit` as a budget cap, and `endDate` matching
  `WELCOME_OFFER_ENDS_AT` (Saleor stops accepting the code after it).

Do **not** set `singleUse` — that would let only the first code use it once,
which is the opposite of "every new customer gets one".

## Who can use it (owner decision, 2026-12-29)

**Registered accounts only.** Guests keep shopping and checking out normally —
they just never get the code.

| Visitor | Popup | Code |
| --- | --- | --- |
| Guest | invite: "create an account and get 20% off your first order" (no code shown) | refused in the cart and at checkout |
| Signed in, no orders | claim: the code, copyable, applied to the cart automatically | applied, redemption recorded by Saleor |
| Signed in, has orders | not shown | refused |
| Eligibility check fails | not shown | refused (fail closed) |

The redemption is tied to the **account email**: Saleor records the use against
the checkout email, so the storefront refuses the welcome code unless the
checkout email is the signed-in customer's account email. That closes the
"same account, different email, second redemption" hole. An applied welcome
voucher is also removed from a cart/checkout that stops qualifying (guest, or a
different checkout email).

## What still cannot be enforced

- **A second account with a new email.** Registration does ask for a phone
  (`RegisterForm` + the blocking `PhoneGate`, stored in `proton_identity`), and
  the identity service rejects a number already claimed by another account — but
  nothing verifies the number (no SMS code anywhere in the flow), so a determined
  person can type a different, unused number. A real once-per-number rule needs
  (a) SMS verification and (b) a redemption check by phone, i.e. backend work.
- **Direct API use.** The storefront refuses the code for guests, but Saleor
  itself has no "signed-in only" voucher flag, so a scripted `checkoutAddPromoCode`
  against the public API would still be accepted for a guest if the voucher is
  live. Closing that needs a Saleor app/webhook (cancel or flag the order) — this
  backend's promotion predicate has no customer/order-count option.

## Where redemptions are visible

- Dashboard → Discounts → Vouchers → the voucher's **used** counter (only moves
  when a `usageLimit` is set).
- Dashboard → Orders → each order shows the voucher code and the account that
  placed it. There is no per-account redemption list in the dashboard; the
  storefront could add one later (it has `Order.voucherCode` and an app token
  with MANAGE_ORDERS).
