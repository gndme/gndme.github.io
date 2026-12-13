---
layout: journal
permalink: "/journal/web-push-vapid-ios-pwa-fastapi/"
section: "journal"
cursor_label: "JOURNAL"
status_label: "BUILDER JOURNAL // BACKEND & PWA"
status_value: "PUBLISHED"
main_class: "journal-article"
seo_title: "Web Push (VAPID) & iOS PWA App Badge with FastAPI (No Firebase)"
title: "Web Push (VAPID) & iOS PWA App Badge with FastAPI (No Firebase)"
headline: "WEB PUSH (VAPID) & IOS PWA APP BADGE WITH FASTAPI (NO FIREBASE)."
breadcrumb: "Web Push (VAPID) & iOS PWA"
eyebrow: "// BACKEND & PWA · FASTAPI · PYWEBPUSH"
dek: "How to ship reliable background push notifications and iOS Home Screen app badges from a FastAPI backend using VAPID and pywebpush—without Firebase or third-party push SDKs."
description: "Complete production pattern for Web Push (VAPID) and iOS Safari 16.4+ PWA App Badges using Python FastAPI, pywebpush, and a Service Worker—no Firebase required."
date_published: "2026"
date_modified: "2026"
article_section: "Backend & PWA Engineering"
keywords:
  - Web Push VAPID FastAPI
  - pywebpush example
  - iOS PWA push notifications
  - navigator.setAppBadge
  - FastAPI PWA without Firebase
direct_answer_heading: "HOW DO YOU SEND IOS PWA PUSH NOTIFICATIONS & APP BADGES FROM FASTAPI WITHOUT FIREBASE?"
direct_answer: "Generate a VAPID key pair, store the browser PushSubscription JSON from pushManager.subscribe() in PostgreSQL, send encrypted payloads from FastAPI using pywebpush (and purge 404/410 Gone endpoints), and call self.registration.showNotification() alongside navigator.setAppBadge() inside your Service Worker push listener."
toc:
  - id: "ios-pwa-prerequisites"
    label: "iOS Safari PWA Prerequisites (16.4+)"
  - id: "fastapi-pywebpush"
    label: "Sending VAPID Push Notifications from FastAPI"
  - id: "service-worker-badge"
    label: "Service Worker Push Handler & iOS App Badge"
  - id: "production-pitfalls"
    label: "Production Pitfalls: 410 Gone, Claims & Payload Limits"
  - id: "production-proof"
    label: "Production Proof: TUCTAC Studio & FIXORY Lab"
  - id: "faq"
    label: "Frequently Asked Questions"
faq:
  - q: "Why does Notification.requestPermission() fail on iOS Safari?"
    a: "On iOS 16.4+, Web Push only works after the user adds your web app to the Home Screen (Add to Home Screen) with display set to standalone in manifest.json, and you must call Notification.requestPermission() directly inside a user-click handler."
  - q: "Do I need Firebase (FCM) to send Web Push to iOS and Android?"
    a: "No. Standard Web Push uses VAPID keys over HTTPS. Apple Push Notification service (APNs) for Safari PWAs and FCM for Chrome/Android both accept standard VAPID-signed requests from pywebpush."
  - q: "What should I do when pywebpush returns HTTP 404 or 410 Gone?"
    a: "HTTP 404 or 410 means the user uninstalled the PWA, revoked permission, or the push endpoint expired. Delete that subscription record from PostgreSQL immediately inside your WebPushException handler."
  - q: "How do I clear the iOS PWA App Badge when the user opens the app?"
    a: "Call navigator.clearAppBadge() (wrapped in a feature check) when the installed PWA opens or gains focus, or set navigator.setAppBadge(0) after the user reads the pending items."
author_bio: "Independent systems architect and founder in Ho Chi Minh City (Computer Science background, UIT – VNUHCM), running production Web Push (APNs/FCM) in FastAPI across TUCTAC Studio and FIXORY Lab."
author_vi: "Tác giả: <strong>Lợi Mai Công Trung (gndme)</strong> — triển khai trực tiếp Web Push (VAPID) và PWA cho hệ thống vận hành thực tế tại TUCTAC Studio và FIXORY Lab."
related_kicker: "RELATED CASE STUDY"
related_title: "TUCTAC Studio Commerce & Studio OS"
related_url: "/case-studies/tuctac-studio/"
related_cta: "VIEW CASE STUDY →"
related_next_url: "/journal/orderfsm-and-schema-gates/"
related_next_cta: "READ ORDERFSM & SCHEMA GATES →"
---

## IOS SAFARI PWA PREREQUISITES (16.4+). {#ios-pwa-prerequisites}

When operating internal operations consoles at **TUCTAC Studio** and **FIXORY Lab**, staff need instant order and bench alerts on their phones without maintaining native iOS/Android binaries or paying for third-party notification relays. Standard **Web Push (VAPID)** works natively on both Android Chrome and iOS 16.4+ PWAs—provided three strict requirements are met:

1. **HTTPS everywhere:** `serviceWorker` registration and `pushManager` require a valid TLS origin (or `localhost` in development).
2. **Standalone Web App Manifest:** Your `manifest.json` must declare `"display": "standalone"` (or `"fullscreen"`).
3. **Home Screen installation + user gesture:** On iOS, `Notification` and `pushManager` are unavailable in regular Safari tabs. The user must tap **Share → Add to Home Screen**, open the installed icon, and tap an explicit **Enable Notifications** button that triggers `Notification.requestPermission()`.

*Reference implementation (sanitized from production architecture; private repository code omitted):*

```json
{
  "name": "Operations Console",
  "short_name": "Ops",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#F8F7F4",
  "theme_color": "#141413"
}
```

## SENDING VAPID PUSH NOTIFICATIONS FROM FASTAPI. {#fastapi-pywebpush}

On the backend, install `pywebpush` and generate a VAPID key pair once (storing the private key in environment variables—never in source control). When a user subscribes on the frontend via `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })`, persist the returned JSON (`endpoint` and `keys.p256dh`, `keys.auth`) in PostgreSQL.

Here is the minimal production pattern for dispatching a push notification from FastAPI and cleaning up expired endpoints:

```python
import json
import os
from pywebpush import webpush, WebPushException

VAPID_PRIVATE_KEY = os.environ["VAPID_PRIVATE_KEY"]
VAPID_CLAIMS = {"sub": "mailto:ops@example.com"}


def send_push_notification(
    subscription_info: dict,
    title: str,
    body: str,
    url: str,
    unread_count: int,
) -> bool:
    """Send a VAPID push payload; return False if subscription is expired (404/410)."""
    payload = json.dumps({
        "title": title,
        "body": body,
        "url": url,
        "badgeCount": unread_count,
    })

    try:
        webpush(
            subscription_info=subscription_info,
            data=payload,
            vapid_private_key=VAPID_PRIVATE_KEY,
            vapid_claims=VAPID_CLAIMS,
            ttl=3600,
        )
        return True
    except WebPushException as exc:
        status = getattr(exc.response, "status_code", None)
        if status in (404, 410):
            # Endpoint expired or user uninstalled PWA -> delete from PostgreSQL
            return False
        raise
```

## SERVICE WORKER PUSH HANDLER & IOS APP BADGE. {#service-worker-badge}

Inside your Service Worker (`sw.js`), handle both `push` and `notificationclick`. To update the red numeric badge on the iOS/Android Home Screen icon, call `self.navigator.setAppBadge(count)` inside the `push` event before the Service Worker goes idle:

```javascript
self.addEventListener("push", (event) => {
  if (!event.data) return;

  const data = event.data.json();
  const title = data.title || "New Update";
  const options = {
    body: data.body || "",
    data: { url: data.url || "/" },
  };

  const tasks = [self.registration.showNotification(title, options)];

  if (typeof data.badgeCount === "number" && self.navigator.setAppBadge) {
    tasks.push(
      data.badgeCount > 0
        ? self.navigator.setAppBadge(data.badgeCount)
        : self.navigator.clearAppBadge()
    );
  }

  event.waitUntil(Promise.all(tasks));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.includes(targetUrl) && "focus" in client) {
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});
```

## PRODUCTION PITFALLS: 410 GONE, CLAIMS & PAYLOAD LIMITS. {#production-pitfalls}

- **Always purge `404` / `410` subscriptions:** Browsers rotate or invalidate push endpoints when users clear site data or remove the Home Screen app. Leaving dead rows in PostgreSQL slows down broadcast loops and fills logs with exceptions.
- **Format `vapid_claims["sub"]` properly:** Apple's Web Push endpoint rejects malformed `sub` claims. Always use a valid `mailto:` address or `https://` origin.
- **Keep payloads compact (~4 KB limit):** Send only the notification title, short summary, target route, and badge count; let the client fetch full record details when the user taps the notification.
- **Clear the badge on app resume:** On the client window, call `navigator.clearAppBadge?.()` on `visibilitychange` when `document.visibilityState === "visible"` once pending items are acknowledged.

## PRODUCTION PROOF: TUCTAC STUDIO & FIXORY LAB. {#production-proof}

- **TUCTAC Studio ([tuctac.net](https://tuctac.net)):** Uses FastAPI `PyWebPush` (VAPID) and iOS App Badge inside its installable mobile operations PWA, replacing third-party notification channels across admin, sales, warehouse, and marketing roles ([Case Study →](/case-studies/tuctac-studio/)).
- **FIXORY Lab ([fixorylab.vn](https://fixorylab.vn)):** Dispatches background Web Push notifications over iOS APNs and Android FCM alongside Telegram summaries for repair queue and bench updates across 2 Ho Chi Minh City labs ([Case Study →](/case-studies/fixory-lab/)).
