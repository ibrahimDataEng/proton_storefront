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

## How "first order only" is enforced — and what cannot be

The storefront checks, server-side, before it shows the popup or applies the
code (`src/lib/welcomeOfferEligibility.ts`, one Saleor `me.orders.totalCount`
query per request):

| Visitor | Behaviour |
| --- | --- |
| Signed in, 0 orders | Popup shown, code applies |
| Signed in, ≥1 order | Popup hidden, code refused with "for new customers only" |
| Guest (not signed in) | Popup shown, code applies; Saleor's per-customer limit uses the checkout email |
| Eligibility check fails | Fail closed — no popup, no auto-apply |

What this does **not** stop:

- A returning customer who checks out as a **guest with a new email address**.
  A guest checkout carries no order history the storefront may read, so the
  only identity Saleor has is the email on the checkout.
- A returning customer who never used this particular code — Saleor's
  `applyOncePerCustomer` is per voucher redemption, not per order history, so
  their first use of the code succeeds. Only the storefront gate above (signed
  in + order count) refuses them.
- Someone deliberately creating a second account.

A true "zero prior orders" rule for guests would need one of:

1. **Login required for the offer** — enforce at checkout, not just in the UI.
   `src/checkout/` is an off-limits zone in this repo, so that is a separate,
   owner-approved change.
2. **A server-side check at order creation** — a Saleor app/webhook (this
   backend's promotion `OrderPredicateInput` has no customer/order-count
   predicate, so the rule cannot be expressed in a promotion) that cancels or
   flags orders where the welcome voucher was used by a customer with prior
   orders. Post-hoc, not preventive.
3. **Accept the leak** — usually fine for a first-order offer: the abuse costs
   the discount, and the per-email limit already stops the casual repeat.

Recommendation: ship option 3 now (it is what this PR enables), and treat a
spike in welcome-code redemptions as the signal to add option 2.
