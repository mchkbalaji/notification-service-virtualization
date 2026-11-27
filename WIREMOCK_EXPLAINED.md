# What WireMock Is Doing in This Project (Simple Guide)

## The Short Answer
In real life, a bank uses an external provider (like Twilio or SendGrid) to send SMS messages and emails.  
In this project, **WireMock (`port 8082`)** takes the place of that external SMS/Email provider.

Our Java backend (**Transaction Service on `port 8081`**) sends notification requests to `http://localhost:8082/api/notifications/send` just like it would send them to a real notification server—without knowing that port `8082` is actually **WireMock**.

---

## Visual Overview

```mermaid
flowchart LR
    TS["Transaction Service (:8081)\nSends notification POST"] -->|"POST /api/notifications/send"| WM["WireMock (:8082)\nPretends to be SMS/Email Gateway"]
    
    WM -->|"Normal (0ms)"| OK["Returns HTTP 201 immediately\n-> SMS appears on Virtual Phone"]
    WM -->|"+2.2s Slow"| SLOW["Waits 2.2s, returns HTTP 201\n-> SMS arrives after ~2.2s"]
    WM -->|"+4.5s Timeout"| TO["Waits 4.5s (Backend times out at 3s)\n-> Retries every 10s"]
    WM -->|"503 Outage"| ERR["Returns HTTP 503 immediately\n-> Retries every 10s"]
    WM -->|"TCP Reset"| DROP["Cuts connection mid-call\n-> Retries every 10s"]

    LAB["WireMock Lab UI"] -->|"Changes rules live via /__admin"| WM
```

---

## The 4 Jobs WireMock Does Here

### 1. Pretends to Be the Notification Server (`Port 8082`)
Instead of running a second Spring Boot app and database just for notifications, we run one standalone file:
- `virtual-notification-service/wiremock-standalone-3.13.2.jar` on **port `8082`**.
- It answers `GET /api/notifications/health` with `{"status": "UP", "virtualized": true}` so the API Gateway sees it as a live service.
- It answers `POST /api/notifications/send` with `HTTP 201 Created`.

### 2. Generates Realistic SMS & Email Messages Dynamically
WireMock uses JSON rule files inside `virtual-notification-service/mappings/`:
- **`02-send-security-alert*.json`**: Matches `SECURITY_ALERT` or `FRAUD_ALERT` payloads (like login/transaction OTPs or blocked fraud alerts).
- **`03-send-credit-alert*.json`**: Matches `CREDIT` deposits.
- **`04-send-default-alert*.json`**: Matches regular `DEBIT` payments.
- **`05`–`19`**: Handles inbox/unread/stats/mark-read endpoints.

Using **Handlebars response templating** (`--global-response-templating`), WireMock reads the incoming JSON (`amount`, `accountNumber`, `transactionReference`, `customerEmail`, current timestamp `{{now}}`) and builds a custom SMS/Email response on the fly.

When our Java backend (`NotificationClient`) receives that `201` response back from WireMock, the message is shown inside the **Virtual Mobile Phone** in the bottom-right corner.

### 3. Lets You Break the Network On Demand (Chaos Testing)
You cannot ask a real telecom company to slow down by 4.5 seconds or crash for 15 seconds so you can test your app. With WireMock, the **WireMock Lab** in the UI sends live commands to WireMock's Admin API (`/__admin`) without restarting anything:

| Mode Button | What WireMock Actually Does on Port `8082` | What Happens Next |
| :--- | :--- | :--- |
| **Normal Mode** | Replies `HTTP 201` in ~10ms (`fixedDelay = 0`). | Payment succeeds, SMS appears on Virtual Phone right away. |
| **+2.2s Slow** | Holds the reply for `2,200ms`, then replies `HTTP 201`. | Under the backend's `3.0s` timeout. Payment still finishes instantly, and SMS appears on the phone ~2.2s later (`DELIVERED_SLOW`). |
| **+4.5s Timeout** | Holds the reply for `4,500ms`. | Backend gives up at `3.0s` (`Timeout`). **No SMS goes to the phone.** Backend queues it and retries every **10s** (up to 3 times). |
| **503 Outage** | Installs a priority-0 stub returning `HTTP 503` instantly. | Backend catches the `503`. **No SMS goes to the phone.** Backend retries every **10s**. |
| **TCP Reset** | Installs a priority-0 stub using `CONNECTION_RESET_BY_PEER` (drops the socket with no HTTP response). | Backend catches the dropped connection cleanly without crashing. **No SMS goes to the phone.** Backend retries every **10s**. |

- **Temporary Glitch (15s) toggle:** Keeps any fault active for **15 seconds**, shows a live countdown timer, and then automatically commands WireMock to switch back to **Normal Mode** so the backend's next 10s retry succeeds and delivers the SMS to the phone.

### 4. Records Every Incoming Call (`WireMock Request Log`)
WireMock automatically logs every HTTP request sent to port `8082` in memory (`GET /__admin/requests`).  
In the UI's **WireMock Request Log** tab, you can click any logged request to inspect:
- What JSON the Java backend sent to port `8082`.
- Which WireMock stub matched it.
- What WireMock sent back (`201`, `503`, or `FAULT`).

---

## What WireMock Does *Not* Do (Common Confusion)
- **WireMock does NOT run fraud detection.** The AI Fraud DNN (`port 8000`) + Transaction Service (`port 8081`) decide whether a payment is safe, suspicious, or fraudulent.
- **WireMock does NOT show the in-app OTP verification popup.** That modal is part of the banking app (`8081` + React). WireMock only simulates sending the **SMS/Email** (like the OTP SMS or payment receipt) to the customer's phone.
- **WireMock does NOT store real money or transactions.** All real transactions stay in Transaction Service (`8081`). Even when WireMock is down (`503`, `4.5s`, or `TCP Reset`), payments still succeed safely and notifications retry in the background.
