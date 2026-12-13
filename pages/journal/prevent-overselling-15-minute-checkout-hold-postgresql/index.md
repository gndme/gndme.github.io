---
layout: journal
permalink: "/journal/prevent-overselling-15-minute-checkout-hold-postgresql/"
section: "journal"
cursor_label: "JOURNAL"
status_label: "BUILDER JOURNAL // D2C COMMERCE"
status_value: "PUBLISHED"
main_class: "journal-article"
seo_title: "Preventing Overselling in Limited-Drop D2C with 15-Minute Checkout Holds"
title: "Preventing Overselling in Limited-Drop D2C with 15-Minute Checkout Holds (FastAPI & PostgreSQL)"
headline: "PREVENTING OVERSELLING IN LIMITED-DROP D2C WITH 15-MINUTE CHECKOUT HOLDS."
breadcrumb: "15-Minute Checkout Holds"
eyebrow: "// D2C COMMERCE · FASTAPI · POSTGRESQL"
dek: "How to prevent overselling on limited-quantity D2C drops using atomic PostgreSQL row locks, server-synchronized 15-minute checkout reservations, and automatic expiration sweeps."
description: "Production pattern for preventing overselling in limited-drop D2C e-commerce using PostgreSQL SELECT FOR UPDATE, 15-minute server-synchronized checkout holds, and FastAPI."
date_published: "2026"
date_modified: "2026"
article_section: "D2C Commerce Engineering"
keywords:
  - prevent overselling PostgreSQL
  - inventory reservation 15 minute hold
  - limited drop e-commerce architecture
  - FastAPI checkout reservation
  - SELECT FOR UPDATE inventory
direct_answer_heading: "HOW DO YOU PREVENT OVERSELLING DURING A LIMITED D2C DROP?"
direct_answer: "Lock the variant inventory row inside a PostgreSQL transaction using SELECT ... FOR UPDATE, verify available stock against active unexpired reservations, insert a 15-minute server-timestamped hold row, and run a periodic or lazy expiration sweep that marks unpaid holds as expired once expires_at passes."
toc:
  - id: "why-client-timers-fail"
    label: "Why Client-Side Cart Timers Fail on Limited Drops"
  - id: "postgresql-row-locking"
    label: "Atomic Row Locking & Reservation Schema in PostgreSQL"
  - id: "expiration-sweep"
    label: "Server-Synchronized 15-Minute Hold & Expiration Sweep"
  - id: "instock-vs-preorder"
    label: "Handling In-Stock vs. Pre-Order Variants"
  - id: "production-proof"
    label: "Production Proof: TUCTAC Studio & FIXORY Lab"
  - id: "faq"
    label: "Frequently Asked Questions"
faq:
  - q: "Why is a browser countdown timer not enough to prevent overselling?"
    a: "A client-side timer is purely visual. Two buyers can still load the same remaining stock count and submit checkout requests at the same millisecond unless the backend serializes allocation with a database transaction and row lock."
  - q: "Should stock be decremented when the item is added to cart or at checkout?"
    a: "Reserve stock when the buyer initiates a checkout session (not on passive add-to-cart) so window-shoppers do not lock out real buyers, while serious buyers get a guaranteed 15-minute payment window."
  - q: "What happens if a buyer never completes QR transfer or card payment?"
    a: "When expires_at passes without payment confirmation, the hold is marked expired and its reserved quantity immediately returns to available stock without manual intervention."
  - q: "How does PostgreSQL SELECT FOR UPDATE handle concurrent requests?"
    a: "SELECT ... FOR UPDATE acquires a row-level lock on the target variant row until the transaction commits or rolls back, forcing concurrent checkout requests for the same SKU to execute sequentially."
author_bio: "Independent systems architect and founder in Ho Chi Minh City (Computer Science background, UIT – VNUHCM), operating TUCTAC Studio (since 2020) and FIXORY Lab on custom FastAPI + PostgreSQL systems."
author_vi: "Tác giả: <strong>Lợi Mai Công Trung (gndme)</strong> — trực tiếp thiết kế kiến trúc checkout giữ chỗ 15 phút và vận hành hệ thống D2C tại TUCTAC Studio (từ 2020)."
related_kicker: "RELATED CASE STUDY"
related_title: "TUCTAC Studio Commerce & Studio OS"
related_url: "/case-studies/tuctac-studio/"
related_cta: "VIEW CASE STUDY →"
related_next_url: "/journal/multi-currency-d2c-checkout-vnd-usd-fastapi/"
related_next_cta: "READ MULTI-CURRENCY CHECKOUT →"
---

## WHY CLIENT-SIDE CART TIMERS FAIL ON LIMITED DROPS. {#why-client-timers-fail}

At **TUCTAC Studio** (operating since 2020 at `tuctac.net`), limited collectible figure drops and custom resin parts attract concentrated checkout traffic within minutes. If inventory is checked with a plain `SELECT available_qty` followed by an `UPDATE` in separate queries, two concurrent buyers can read `available_qty = 1` at the same time and both succeed—creating an oversell that forces manual refunds.

To eliminate race conditions without overcomplicating infrastructure, the reservation boundary belongs inside **PostgreSQL** and **server-synchronized checkout sessions**.

## ATOMIC ROW LOCKING & RESERVATION SCHEMA IN POSTGRESQL. {#postgresql-row-locking}

Separate physical stock from temporary checkout holds so you never lose track of what is actually on the shelf versus what is mid-payment:

*Reference implementation (sanitized from production architecture; private repository code omitted):*

```sql
CREATE TABLE product_variants (
    id              BIGSERIAL PRIMARY KEY,
    sku             TEXT NOT NULL UNIQUE,
    fulfillment_mode TEXT NOT NULL CHECK (fulfillment_mode IN ('in_stock', 'pre_order')),
    stock_on_hand   INTEGER NOT NULL DEFAULT 0 CHECK (stock_on_hand >= 0)
);

CREATE TABLE checkout_holds (
    id              BIGSERIAL PRIMARY KEY,
    order_id        BIGINT NOT NULL,
    variant_id      BIGINT NOT NULL REFERENCES product_variants(id),
    qty             INTEGER NOT NULL CHECK (qty > 0),
    status          TEXT NOT NULL CHECK (status IN ('active', 'converted', 'expired')),
    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_checkout_holds_active
    ON checkout_holds (variant_id, expires_at)
    WHERE status = 'active';
```

## SERVER-SYNCHRONIZED 15-MINUTE HOLD & EXPIRATION SWEEP. {#expiration-sweep}

When a buyer starts checkout, the backend opens a transaction, locks the variant row with `FOR UPDATE`, expires any stale holds, computes remaining available units, and creates a **15-minute hold** whose `expires_at` is returned to the client for display:

```python
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

HOLD_MINUTES = 15


def reserve_variant_for_checkout(
    db: Session,
    order_id: int,
    variant_id: int,
    requested_qty: int,
) -> datetime:
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=HOLD_MINUTES)

    # 1. Lock the variant row so concurrent checkouts serialize cleanly
    variant = db.execute(
        text(
            "SELECT id, fulfillment_mode, stock_on_hand "
            "FROM product_variants WHERE id = :vid FOR UPDATE"
        ),
        {"vid": variant_id},
    ).mappings().first()

    if not variant:
        raise HTTPException(status_code=404, detail="Variant not found")

    if variant["fulfillment_mode"] == "in_stock":
        # 2. Release expired holds before counting active reservations
        db.execute(
            text(
                "UPDATE checkout_holds SET status = 'expired' "
                "WHERE variant_id = :vid AND status = 'active' AND expires_at <= :now"
            ),
            {"vid": variant_id, "now": now},
        )

        active_reserved = db.execute(
            text(
                "SELECT COALESCE(SUM(qty), 0) FROM checkout_holds "
                "WHERE variant_id = :vid AND status = 'active' AND expires_at > :now"
            ),
            {"vid": variant_id, "now": now},
        ).scalar_one()

        available = variant["stock_on_hand"] - active_reserved
        if requested_qty > available:
            raise HTTPException(status_code=409, detail="Insufficient available stock")

    # 3. Record the 15-minute hold
    db.execute(
        text(
            "INSERT INTO checkout_holds (order_id, variant_id, qty, status, expires_at) "
            "VALUES (:oid, :vid, :qty, 'active', :exp)"
        ),
        {"oid": order_id, "vid": variant_id, "qty": requested_qty, "exp": expires_at},
    )
    db.commit()
    return expires_at
```

In addition to the inline cleanup before allocation, run a lightweight background sweep every minute to mark overdue holds as `expired` and transition abandoned `New` orders to `Cancelled` via your `OrderFSM`.

## HANDLING IN-STOCK VS. PRE-ORDER VARIANTS. {#instock-vs-preorder}

A studio catalog often mixes **In-Stock** items (strictly bounded by `stock_on_hand`) with **Pre-Order** items (produced to order within a batch window). Keeping `fulfillment_mode` explicit on the variant lets the exact same checkout flow enforce hard stock locks for `in_stock` SKUs while accepting `pre_order` reservations cleanly without duplicate checkout code paths.

## PRODUCTION PROOF: TUCTAC STUDIO & FIXORY LAB. {#production-proof}

- **TUCTAC Studio ([tuctac.net](https://tuctac.net)):** Self-funded D2C 1/12 collectible figure & wired soft-goods studio operating since 2020. Runs this exact 15-minute server-synchronized checkout hold alongside `OrderFSM`, In-Stock/Pre-Order variant tracking, and a 4-gate pre-deploy schema validation pipeline ([Case Study →](/case-studies/tuctac-studio/)).
- **FIXORY Lab ([fixorylab.vn/store](https://fixorylab.vn/store)):** Self-funded gaming gear repair & custom 3D-resin scroll wheel studio across 2 Ho Chi Minh City labs. Enforces atomic parts reservation-to-consumption transitions (`RESERVED → CONSUMED`) and custom 3D-resin D2C orders behind 21 automated build-time logic invariants ([Case Study →](/case-studies/fixory-lab/)).
