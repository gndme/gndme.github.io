---
layout: journal
permalink: "/journal/multi-currency-d2c-checkout-vnd-usd-fastapi/"
section: "journal"
cursor_label: "JOURNAL"
status_label: "BUILDER JOURNAL // D2C COMMERCE"
status_value: "PUBLISHED"
main_class: "journal-article"
seo_title: "Architecting Multi-Currency D2C Checkout (VND & USD) with Server-Authoritative Pricing"
title: "Architecting Multi-Currency D2C Checkout (VND & USD) with Server-Authoritative Pricing"
headline: "ARCHITECTING MULTI-CURRENCY D2C CHECKOUT (VND & USD) WITH SERVER-AUTHORITATIVE PRICING."
breadcrumb: "Multi-Currency D2C (VND/USD)"
eyebrow: "// D2C COMMERCE · MULTI-CURRENCY · FASTAPI"
dek: "How to design a single D2C order pipeline supporting Vietnam (VND / QR bank transfer) and international buyers (USD / PayPal / Stripe) with server-computed pricing and PII-masked public tracking."
description: "Practical architecture for multi-currency D2C e-commerce supporting VND and USD checkout, country-aware shipping, QR/PayPal/Stripe receipts, and PII-masked public order tracking."
date_published: "2026"
date_modified: "2026"
article_section: "D2C Commerce Engineering"
keywords:
  - multi-currency checkout FastAPI
  - VND USD ecommerce architecture
  - server-authoritative pricing
  - public order tracking PII masking
  - D2C payment rails
direct_answer_heading: "HOW DO YOU BUILD A MULTI-CURRENCY D2C CHECKOUT FOR BOTH VND AND USD?"
direct_answer: "Resolve market currency and country-aware shipping strictly on the backend (CurrencyResolver and PricingService), freeze the chosen currency and server-computed totals onto the order record at checkout creation, route QR bank transfer receipts and PayPal/Stripe webhooks into one OrderFSM verification state, and mask customer PII on public tracking endpoints."
toc:
  - id: "one-order-model"
    label: "One Order Model for Domestic (VND) & Global (USD) Buyers"
  - id: "server-pricing"
    label: "Server-Authoritative Pricing & Country-Aware Shipping"
  - id: "payment-rails"
    label: "Unifying QR Bank Transfer, PayPal & Stripe Receipts"
  - id: "pii-masking"
    label: "Public Order Tracking with Server-Side PII Masking"
  - id: "production-proof"
    label: "Production Proof: TUCTAC Studio & FIXORY Lab"
  - id: "faq"
    label: "Frequently Asked Questions"
faq:
  - q: "Should the frontend send item prices or currency conversion rates during checkout?"
    a: "Never. The frontend should only submit variant IDs, quantities, destination country, and preferred market. The backend must compute unit prices, shipping fees, and totals from authoritative database records."
  - q: "How should VND and USD amounts be stored on the same order table?"
    a: "Store an explicit currency code ('VND' or 'USD') alongside numeric/Decimal totals (or integer minor units) frozen at checkout time, so later exchange-rate updates never alter historical orders."
  - q: "Why normalize QR bank transfer, PayPal, and Stripe into one order state machine?"
    a: "Fulfillment, warehouse packing, and customer tracking should not care which payment rail was used. Once payment is verified—either by receipt review or webhook—every order enters the same Confirmed state."
  - q: "How do you keep public order tracking safe without requiring login?"
    a: "Look up orders using a non-sequential tracking code and strip or mask sensitive fields (full name, phone number, street address) on the server before returning JSON to unauthenticated visitors."
author_bio: "Independent systems architect and founder in Ho Chi Minh City (Computer Science background, UIT – VNUHCM), operating TUCTAC Studio (VND & USD D2C since 2020) and FIXORY Lab."
author_vi: "Tác giả: <strong>Lợi Mai Công Trung (gndme)</strong> — trực tiếp xây dựng hệ thống thương mại đa tiền tệ VND/USD và vận hành D2C quốc tế tại TUCTAC Studio."
related_kicker: "RELATED CASE STUDY"
related_title: "TUCTAC Studio Commerce & Studio OS"
related_url: "/case-studies/tuctac-studio/"
related_cta: "VIEW CASE STUDY →"
related_next_url: "/journal/prevent-overselling-15-minute-checkout-hold-postgresql/"
related_next_cta: "READ 15-MINUTE CHECKOUT HOLDS →"
---

## ONE ORDER MODEL FOR DOMESTIC (VND) & GLOBAL (USD) BUYERS. {#one-order-model}

Running a direct-to-collector studio out of Ho Chi Minh City means serving two distinct checkout behaviors on the same catalog:

- **Domestic buyers (Vietnam):** Pay in **VND** via dynamic QR bank transfer and often upload a transfer receipt directly in the checkout session.
- **International buyers:** Pay in **USD** via **PayPal** or **Stripe**, with shipping rates determined by destination country.

Splitting these into two separate codebases doubles catalog and inventory maintenance. Instead, keep one unified order pipeline where currency, shipping calculation, and payment rails are cleanly parameterized.

## SERVER-AUTHORITATIVE PRICING & COUNTRY-AWARE SHIPPING. {#server-pricing}

Never accept `subtotal`, `shipping_fee`, or `total` from the client payload. A dedicated `CurrencyResolver` and `PricingService` should resolve the market from the destination country and compute totals from authoritative variant prices:

*Reference implementation (sanitized from production architecture; private repository code omitted):*

```python
from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class PricedOrder:
    currency: str
    subtotal: Decimal
    shipping_fee: Decimal
    total: Decimal


def resolve_currency(country_code: str) -> str:
    return "VND" if country_code.upper() == "VN" else "USD"


def compute_order_totals(
    items: list[dict],
    country_code: str,
    shipping_table: dict[str, Decimal],
) -> PricedOrder:
    currency = resolve_currency(country_code)
    price_field = "price_vnd" if currency == "VND" else "price_usd"

    subtotal = sum(
        (Decimal(str(item[price_field])) * int(item["qty"]) for item in items),
        Decimal("0"),
    )
    shipping_fee = shipping_table.get(
        country_code.upper(),
        shipping_table["ROW"],  # Rest of World fallback
    )
    return PricedOrder(
        currency=currency,
        subtotal=subtotal,
        shipping_fee=shipping_fee,
        total=subtotal + shipping_fee,
    )
```

Freezing `currency`, `subtotal`, `shipping_fee`, and `total` onto the order row at creation guarantees that future catalog price edits never mutate historical accounting records.

## UNIFYING QR BANK TRANSFER, PAYPAL & STRIPE RECEIPTS. {#payment-rails}

Once totals are locked, each payment rail feeds into the same `OrderFSM`:

1. **QR Bank Transfer (VND):** The order starts in `New` with a 15-minute hold and an optional receipt upload. Staff verify the transfer and transition the order to `Confirmed`.
2. **PayPal / Stripe (USD):** Gateway webhooks verify the captured amount and currency against the frozen order record before automatically transitioning `New → Confirmed`.

From `Confirmed` onward (`Packing → Shipping → Completed`), warehouse and shipping workflows remain identical regardless of how the buyer paid.

## PUBLIC ORDER TRACKING WITH SERVER-SIDE PII MASKING. {#pii-masking}

D2C buyers frequently check production and shipping status without wanting to create an account. A public tracking endpoint can safely serve order milestones if the server masks personally identifiable information (PII) before serialization:

```python
def mask_phone(phone: str) -> str:
    digits = phone.strip()
    if len(digits) <= 4:
        return "****"
    return f"{digits[:2]}{'*' * (len(digits) - 4)}{digits[-2:]}"


def serialize_public_tracking(order: dict) -> dict:
    return {
        "orderCode": order["public_code"],
        "status": order["status"],
        "currency": order["currency"],
        "total": str(order["total"]),
        "maskedPhone": mask_phone(order["customer_phone"]),
        "shippingCountry": order["country_code"],
        "trackingNumber": order.get("tracking_number"),
    }
```

Masking on the server ensures guest visitors see real fulfillment progress while customer names, full phone numbers, and street addresses never leave the backend.

## PRODUCTION PROOF: TUCTAC STUDIO & FIXORY LAB. {#production-proof}

- **TUCTAC Studio ([tuctac.net](https://tuctac.net)):** Operating since 2020 for Vietnam (VND via QR bank transfer + receipt upload) and global collectors (USD via PayPal & Stripe), with country-aware shipping calculation and server-side PII-masked public order tracking ([Case Study →](/case-studies/tuctac-studio/)).
- **FIXORY Lab ([fixorylab.vn/store](https://fixorylab.vn/store) & [fixorylab.vn/tracking](https://fixorylab.vn/tracking)):** Runs a Three.js 3D-resin scroll wheel D2C storefront with VietQR checkout and live public order tracking exposing check-in photos, pre/post hardware diagnostics, and quote approvals across 2 HCMC labs ([Case Study →](/case-studies/fixory-lab/)).
