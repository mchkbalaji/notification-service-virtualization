# Enterprise Banking Service Virtualization with WireMock (v2)
## Architecture, Design & Team Technical Guide

> **Author / Project:** Banking Transaction & Fraud Prevention System (v2)  
> **Topic:** Service Virtualization Architecture, Chaos Engineering & Resilient Microservices  
> **Target Audience:** Developers, QA Engineers, Architects, and Project Stakeholders  
> **Date:** November 2026  

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [What is Service Virtualization & Why Do We Use It?](#2-what-is-service-virtualization--why-do-we-use-it)
   - [Virtualization vs. Traditional Mocking](#virtualization-vs-traditional-mocking)
   - [Core Benefits in Enterprise Development](#core-benefits-in-enterprise-development)
3. [The Selected Use Case: Notification Service](#3-the-selected-use-case-notification-service)
   - [Why the Notification Service was Picked](#why-the-notification-service-was-picked)
   - [Why Virtualizing It is Essential](#why-virtualizing-it-is-essential)
4. [System Architecture & Components](#4-system-architecture--components)
   - [Component Breakdown & Port Allocations](#component-breakdown--port-allocations)
   - [System Topology Architecture Diagram (Mermaid)](#system-topology-architecture-diagram)
5. [Where Does Virtualization Fit In?](#5-where-does-virtualization-fit-in)
   - [Architectural Boundary (Port 8082)](#architectural-boundary-port-8082)
   - [In-App Security vs. Out-of-Band Telecom Delivery](#in-app-security-vs-out-of-band-telecom-delivery)
   - [The Virtual Mobile Phone Interface](#the-virtual-mobile-phone-interface)
6. [What are the Different Cases We Simulated?](#6-what-are-the-different-cases-we-simulated)
   - [Case 1: Healthy & Slow Delivery (No Delay vs. +2.2s Slight Delay)](#case-1-healthy--slow-delivery-no-delay-vs-22s-slight-delay)
   - [Case 2: Failure & 10s Auto-Retry Recovery (+4.5s Timeout, 503 Outage, TCP Reset)](#case-2-failure--10s-auto-retry-recovery-45s-timeout-503-outage-tcp-reset)
7. [WireMock Simulator / Lab Controls Guide (Button-by-Button)](#7-wiremock-simulator--lab-controls-guide-button-by-button)
   - [Control 1: Normal Operations (Healthy)](#control-1-normal-operations-healthy)
   - [Control 2: Slow Downlink (+2200ms Latency)](#control-2-slow-downlink-2200ms-latency)
   - [Control 3: Severe Timeout (+4500ms Latency)](#control-3-severe-timeout-4500ms-latency)
   - [Control 4: Telecom Outage (HTTP 503)](#control-4-telecom-outage-http-503)
   - [Control 5: TCP Reset (Drop Connection / Network Fault)](#control-5-tcp-reset-drop-connection--network-fault)
   - [Control 6: Trigger Manual Retry Now](#control-6-trigger-manual-retry-now)
   - [Control 7: Reset Simulation Scenarios](#control-7-reset-simulation-scenarios)
   - [Inspection Tabs: Topology, Request Journal, Stubs, Retry Queue](#inspection-tabs)
8. [Backend Resilience & Fault Handling Workarounds](#8-backend-resilience--fault-handling-workarounds)
   - [Decoupled Asynchronous Execution](#decoupled-asynchronous-execution)
   - [Scheduled 10-Second Auto-Retry Queue](#scheduled-10-second-auto-retry-queue)
   - [Circuit Breaker Pattern](#circuit-breaker-pattern)
   - [Frontend Real-Time Status & Resilience Banner](#frontend-real-time-status--resilience-banner)
9. [Step-by-Step Presentation & Demo Script](#9-step-by-step-presentation--demo-script)
10. [Frequently Asked Questions (FAQ)](#10-frequently-asked-questions-faq)

---

## 1. Executive Summary

In enterprise software engineering, modern systems are composed of distributed microservices that rely heavily on third-party integrations (e.g., payment gateways, SMS/email telecom aggregators, credit bureaus). Testing these systems poses significant challenges: third-party environments are frequently offline, cost money per API call, enforce strict rate limits, and make it impossible to simulate catastrophic network conditions like timeouts, dropped packets, and server crashes.

This project demonstrates **Service Virtualization** using **WireMock Standalone (v3.13.2)** embedded in an **Enterprise Banking & AI Fraud Prevention Platform (`Fraud-detection-app-v2`)**.

By virtualizing the external **Notification Gateway (SMS/Email)**, we decouple the banking system from external telecom providers, eliminate API costs, enable comprehensive offline testing, and prove the effectiveness of advanced resilience patterns—such as **Circuit Breakers**, **Non-blocking Asynchronous Execution**, and **10-Second Scheduled Auto-Retries**—in a live interactive demo environment.

---

## 2. What is Service Virtualization & Why Do We Use It?

### Plain-English Definition
**Service Virtualization** is the practice of simulating the behavior of software components that are unavailable, costly, or difficult to control during testing. Instead of connecting to the real external system over the internet, our application connects to a virtualized duplicate running on our network that looks, acts, and responds identically to the real service.

### Virtualization vs. Traditional Mocking

A common point of confusion across development teams is the difference between a **Mock** and a **Virtual Service**:

| Dimension | Traditional Mock (Unit Test Stub) | Service Virtualization (WireMock) |
| :--- | :--- | :--- |
| **Where it runs** | In-memory inside unit test code (e.g., Mockito, Jest). | Independent standalone process on the network (Port `8082`). |
| **Scope** | Single class, method, or unit test. Disappears when test finishes. | Entire system integration (Frontend + API Gateway + Backend). |
| **Protocol** | Language-level method invocations (`when(x).thenReturn(y)`). | Real protocol-level network traffic (HTTP/1.1, REST, JSON, TCP). |
| **Fault Injection** | Can only throw simulated code exceptions. | Can inject real transport-level faults (TCP resets, dropped sockets, latency, HTTP 503/504). |
| **Multi-Service Sharing**| Cannot be accessed by other microservices or web browsers. | Accessible by any microservice, frontend, or testing harness simultaneously. |
| **Dynamic Logic** | Hardcoded return values. | Dynamic templating (Handlebars), regex matching, stateful multi-step scenarios. |

### Core Benefits in Enterprise Development
1. **Zero External Dependency / Zero Cost:** Real SMS and Email aggregators (e.g., Twilio, AWS SNS, MSG91, SendGrid) charge per message and require live phone numbers. Virtualization eliminates all messaging bills.
2. **Deterministic & Isolated Testing:** Teams can run end-to-end tests 24/7 on localhost or inside CI/CD pipelines without internet connectivity or vendor maintenance windows.
3. **Controlled Chaos & Resilience Verification:** External vendors will never deliberately crash, throttle, or corrupt their APIs on your command. With Service Virtualization, developers can trigger network timeouts, dropped sockets, and server outages with the click of a button to verify that consumer applications fail gracefully.
4. **Shift-Left Development:** Frontend and backend developers can build and test client code against the virtual service long before the real vendor API is contracted or built.

---

## 3. The Selected Use Case: Notification Service

### Why the Notification Service was Picked
In banking and financial institutions, the **Notification Service** sits on the boundary between internal banking core systems and external telecommunications providers:

```
[Core Banking Service] ---> [Notification Gateway] ---> [External Telecom / Twilio / MSG91] ---> [Customer Mobile Phone]
```

When a customer makes a transfer, three critical notifications occur:
1. **One-Time Passwords (OTP):** Sent out-of-band via SMS for high-value or suspicious transactions.
2. **Transaction Receipts:** Immediate SMS and email summaries confirming debit or credit of funds.
3. **Fraud & Security Alerts:** Urgent warnings dispatches when suspicious or anomalous activity is detected.

### Why Virtualizing It is Essential
- **Financial Cost & Spam Prevention:** Sending 500 test SMS messages during an automated QA regression run costs money and triggers telecom spam filters.
- **Unavailable Failure Modes in Production/Staging:** A QA engineer cannot ask Twilio or a telecom carrier: *"Can you please reject our requests with HTTP 503 for the next 2 minutes so we can test our retry logic?"*
- **Real-Time Visibility:** By virtualizing the service, we can capture every outgoing dispatch in WireMock's Request Journal, verify the payload structure, and display the delivered SMS directly on a **Virtual Mobile Phone** inside our UI.

---

## 4. System Architecture & Components

The application (`Fraud-detection-app-v2`) is structured as an enterprise-grade microservice architecture composed of five interacting components:

### Component Breakdown & Port Allocations

| Component | Technology Stack | Port | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **Frontend Application** | React 18, Vite, Tailwind CSS, Lucide Icons | `5173` (Dev) / `8080` (Prod) | Customer banking portal, transfer forms, step-up OTP modals, WireMock Chaos Lab, and the bottom-right **Virtual Mobile Phone** simulator. |
| **API Gateway** | Spring Boot 3.2, Spring Cloud Gateway | `8080` | Reverse proxy, authentication, JWT verification, route dispatching, and WireMock Admin API proxying (`/api/wiremock/**` -> `8082/__admin/**`). |
| **Core Transaction Service** | Java 21, Spring Boot 3.2, Spring Data JPA, H2 Database | `8081` | Core banking accounts, balance checks, transactions, OTP generation/validation, AI fraud scoring integration, and resilient `NotificationClient`. |
| **AI Fraud DNN Service** | Python 3.10+, FastAPI, PyTorch / Keras Deep Neural Network | `8000` | Real-time transaction risk analysis using machine learning. Scores payments into `NORMAL` (score < 0.40), `SUSPICIOUS` (0.40 - 0.79), or `FRAUDULENT` (>= 0.80). |
| **Virtual Notification Service** | WireMock Standalone v3.13.2 | `8082` | **The Virtualized Dependency.** Simulates telecom SMS/Email delivery via REST APIs, dynamic response templating, stateful scenarios, and chaos fault injection. |

---

### System Topology Architecture Diagram

```mermaid
flowchart TB
    subgraph Client_Tier ["Client Browser (Port 5173 / 8080)"]
        UI["Customer Banking Portal"]
        Lab["WireMock Chaos Lab (Simulator)"]
        Phone["Simulated Virtual Mobile Phone\n(Live SMS & Email Inbox)"]
    end

    subgraph Gateway_Tier ["API Gateway (Port 8080)"]
        GW["Spring Cloud Gateway / Reverse Proxy"]
    end

    subgraph Core_Services ["Internal Banking Microservices"]
        TS["Transaction Service (Port 8081)\n• Account Balances & Ledger\n• OTP Security State Machine\n• Resilient NotificationClient\n• 10s Background Auto-Retry Queue\n• In-Memory Circuit Breaker"]
        H2[("H2 In-Memory DB")]
        TS <--> H2
    end

    subgraph AI_Tier ["AI Engine (Port 8000)"]
        DNN["FastAPI Deep Neural Network\n• PyTorch / Keras Model\n• Risk Classification (Normal/Sus/Fraud)"]
    end

    subgraph Virtualized_Boundary ["Service Virtualization Boundary (Port 8082)"]
        WM["WireMock Standalone v3.13.2\n• Virtual SMS & Email Gateway\n• Dynamic Handlebars Templating\n• Scenario State Engine\n• Fault Injection (Delays, 503, TCP Reset)"]
    end

    UI -->|"HTTP REST API Requests"| GW
    Lab -->|"Chaos Controls & Status Checks"| GW
    Phone -->|"Poll Delivered SMS/Emails"| GW

    GW -->|"Route: /api/transactions/**"| TS
    GW -->|"Route: /api/wiremock/**"| WM
    GW -->|"Route: /api/notifications/**"| WM

    TS -->|"1. POST /predict (Evaluate Risk)"| DNN
    TS -->|"2. POST /api/notifications/dispatch\n(Asynchronous, Circuit Protected)"| WM
```

---

## 5. Where Does Virtualization Fit In?

### Architectural Boundary (Port 8082)
The virtualization layer sits between the **Transaction Service (Port 8081)** and the outside world.

1. **Before Virtualization (Production Assumption):**
   `Transaction Service` calls an external telecom provider (e.g., `https://api.twilio.com/v1/Messages`). If the internet fails, the provider has an outage, or credit expires, notification delivery crashes or blocks transactions.
2. **With Service Virtualization (Port 8082):**
   `Transaction Service` directs all notification traffic to `http://localhost:8082/api/notifications/dispatch`. WireMock matches incoming JSON payloads against stub definitions, renders dynamic template strings, updates scenario states, and returns realistic responses in milliseconds.

```
+-----------------------------------------------------------------------------------------+
|                                    BANKING SYSTEM                                       |
|                                                                                         |
|   +-----------------------+              HTTP POST /api/notifications/dispatch          |
|   |  Transaction Service  | -------------------------------------------------+          |
|   |      (Port 8081)      |                                                  |          |
|   +-----------------------+                                                  |          |
+------------------------------------------------------------------------------|----------+
                                                                               |
                                                       [VIRTUALIZATION BOUNDARY - Port 8082]
                                                                               |
                                                                               v
                                                          +-----------------------------------+
                                                          |    WireMock Virtual Gateway       |
                                                          |                                   |
                                                          |  • Stub: 01-health.json           |
                                                          |  • Stub: 02-send-security-alert   |
                                                          |  • Stub: 04-send-default-alert    |
                                                          |  • Dynamic Response Templating    |
                                                          |  • Scenario State Escalation      |
                                                          |  • Chaos & Latency Injection      |
                                                          +-----------------------------------+
                                                                               |
                                                           Delivered messages visible in:
                                                                               v
                                                          +-----------------------------------+
                                                          |   Virtual Mobile Phone UI Widget  |
                                                          |      (Customer SMS & Email)       |
                                                          +-----------------------------------+
```

### In-App Security vs. Out-of-Band Telecom Delivery

A critical distinction in this project is the separation between **In-App Banking UI** and **External Telecom Notifications**:

1. **In-App Security Modals (Produced by Transaction Service + AI DNN):**
   - When a transaction is flagged as **Suspicious** (e.g., transfer amount > ₹25,000 to an unknown account), the **Transaction Service** puts the transfer into `PENDING_OTP` state and returns an HTTP 200 with an in-app challenge requirement.
   - The React frontend displays the **"Additional Verification Required"** modal prompting the user for an OTP.
   - This modal is part of the core banking application.

2. **External Out-of-Band Notifications (Produced by WireMock):**
   - The actual **SMS containing the OTP code (`123456`)**, the **Debit/Credit SMS transaction receipts**, and the **Fraud Security Alerts** are sent to the external telecom gateway.
   - Because this external gateway is virtualized by WireMock on port 8082, these messages are displayed on the **Virtual Mobile Phone** in the bottom-right corner of the customer's screen.

### The Virtual Mobile Phone Interface
To make service virtualization visible and interactive, the frontend includes a floating **Simulated Mobile Phone** in the bottom-right corner:
- **Starts Blank:** Emulates a real smartphone lockscreen/inbox.
- **Dynamic Delivery:** As transactions occur, WireMock dispatches SMS and email messages that appear on the screen with real timestamps, sender labels (e.g., `INDUS-BANK`, `SECURITY-ALERT`), and transaction references.
- **Full Message Reader:** Clicking any message unfolds a readable detail card.
- **Clear Button (`✕`):** Clears the inbox to prepare for the next test.
- **Carrier Signal Indicator:** Reflects live network conditions (e.g., `INDUS-SIM 5G` during normal operations, `3G (Slow)` during latency tests, and `No Signal` during outages).

---

## 6. What are the Different Cases We Simulated?

Rather than testing business risk levels (which belong to the AI Fraud service), our **Service Virtualization** cases focus on how the banking system behaves when the external **Notification Gateway (WireMock on Port 8082)** is fast, slow, timing out, returning HTTP errors, or dropping network connections.

### Case 1: Healthy & Slow Delivery (No Delay vs. +2.2s Slight Delay)

- **No Delay (`0ms` — Normal Mode):**
  - Payment completes immediately in the **Transaction Service (`8081`)**.
  - `NotificationClient` sends `POST /api/notifications/send` asynchronously to **WireMock (`8082`)**.
  - WireMock responds `HTTP 201 Created` in ~10ms with the templated SMS/Email payload, and the message appears immediately on the **Virtual Mobile Phone** (`INDUS-SIM 5G`).
- **Slight Delay (`+2,200ms` — Slow Downlink):**
  - WireMock waits **2.2 seconds** before replying `HTTP 201 Created`.
  - Because `2.2s` is still below the backend client's **3.0-second timeout limit**, **no retry is triggered**.
  - The customer's payment screen still finishes immediately (proving asynchronous non-blocking design), and the SMS arrives on the **Virtual Mobile Phone** (`3G Slow`) after ~2.2 seconds (`DELIVERED_SLOW`).

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (Browser)
    participant UI as Customer Portal (Port 5173)
    participant TS as Transaction Service (Port 8081)
    participant WM as Virtual Notification Service (Port 8082)
    participant Phone as Virtual Mobile Phone

    Customer->>UI: Submit Payment (₹1,500)
    UI->>TS: POST /api/transactions
    Note over TS: Payment saved & balance updated immediately.<br/>Transaction completes in <50ms.
    TS-->>UI: HTTP 201 Payment Successful
    UI-->>Customer: Show Success Receipt immediately

    rect rgb(240, 249, 255)
        Note over TS,Phone: Sub-case 1A: No Delay (Normal Mode - 0ms)
        TS-)WM: POST /api/notifications/send
        WM-->>TS: HTTP 201 Created (~10ms)
        TS-->>Phone: Confirmed Delivery (DELIVERED) -> SMS appears immediately
    end

    rect rgb(255, 251, 235)
        Note over TS,Phone: Sub-case 1B: Slight Delay (+2.2s Slow Downlink)
        TS-)WM: POST /api/notifications/send
        Note over WM: WireMock sleeps 2,200ms<br/>(Still under 3,000ms client timeout)
        WM-->>TS: HTTP 201 Created (after 2.2s)
        TS-->>Phone: Confirmed Delivery (DELIVERED_SLOW) -> SMS arrives after ~2.2s
    end
```

---

### Case 2: Failure & 10s Auto-Retry Recovery (+4.5s Timeout, 503 Outage, TCP Reset)

This case simulates three real-world telecom/network failures on port `8082` and demonstrates automatic recovery without losing payments or SMS alerts:

1. **`+4.5s` Delay (`Timeout > 3.0s`):**
   - WireMock holds the connection open for **4.5 seconds**. Because `NotificationClient` enforces a **3.0-second read timeout**, the backend aborts waiting at `3.0s` with `Request Timeout (>3,000ms)` and triggers the retry queue.
2. **`503` Outage (`HTTP 503 Service Unavailable`):**
   - WireMock rejects the request immediately (~10ms) with `HTTP 503` via a priority-0 chaos stub and triggers the retry queue.
3. **`TCP Reset` (`CONNECTION_RESET_BY_PEER`):**
   - WireMock abruptly cuts the TCP socket mid-call (~10ms) without sending any HTTP status code. The backend catches the socket crash safely without crashing the app and triggers the retry queue.

- **What happens to the Payment & Virtual Phone:**
  - The customer's payment **still succeeds immediately**.
  - **No SMS is shown on the Virtual Mobile Phone** while the fault is active.
  - Instead, both the **Customer Dashboard** and **WireMock Lab** show the exact fault reason, retry number (`Retry #1/3`), and a live **10-second countdown timer** (`in 10s... 9s... 8s...`).
  - Once WireMock recovers—either when you click **Normal Mode** or automatically after the **15-second Temporary Glitch** countdown ends—the next scheduled retry receives `HTTP 201` (`RECOVERED_ON_RETRY`) and the SMS arrives on the **Virtual Mobile Phone**.

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (Browser)
    participant UI as Customer Portal (Port 5173)
    participant TS as Transaction Service (Port 8081)
    participant WM as Virtual Notification Service (Port 8082)
    participant Phone as Virtual Mobile Phone

    Note over WM: Fault active: +4.5s Delay OR 503 Outage OR TCP Reset
    Customer->>UI: Submit Payment (₹2,000) or "Send Test SMS"
    UI->>TS: POST /api/transactions
    Note over TS: Core payment SUCCEEDS immediately!
    TS-->>UI: HTTP 201 Payment Completed

    TS-)WM: Attempt 1: POST /api/notifications/send
    alt +4.5s Delay
        Note over TS,WM: Backend waits 3.0s -> Aborts (Read Timeout)
    else 503 Outage
        WM-->>TS: Rejects in ~10ms (HTTP 503 Service Unavailable)
    else TCP Reset
        WM--xTS: Cuts socket in ~10ms (CONNECTION_RESET_BY_PEER)
    end

    Note over TS: Fault caught! Message queued for 10s auto-retry (up to 3 retries).<br/>Virtual Phone receives nothing yet.
    UI->>TS: GET /api/transactions/notification-status
    TS-->>UI: status="RETRY_SCHEDULED", retryCount=0, secondsUntilNextRetry=10
    UI-->>Customer: Shows Retry #1/3 countdown (10s... 9s... 8s...)

    Note over WM: WireMock returns to Normal (manually or via 15s Temporary Glitch timer)
    TS-)WM: Retry Attempt: POST /api/notifications/send
    WM-->>TS: HTTP 201 Created (~12ms)
    Note over TS: Marked RECOVERED_ON_RETRY -> Pending queue cleared!

    UI->>TS: GET /api/transactions/notification-status
    TS-->>UI: status="RECOVERED_ON_RETRY" + deliveredPayload
    UI-->>Customer: Recovery banner shown & SMS arrives on Virtual Phone!
```

---

## 7. WireMock Simulator / Lab Controls Guide (Button-by-Button)

The **WireMock Simulator (Lab)** tab at the top of the application provides an interactive control panel to inject chaos into the virtualized dependency. Below is an exact reference of what happens when each button is pressed:

```
+------------------------------------------------------------------------------------------------------+
|                                   WIREMOCK CHAOS & SIMULATION LAB                                    |
|                                                                                                      |
|  [ Normal (Healthy) ]  [ Slow Downlink (+2.2s) ]  [ Timeout (+4.5s) ]  [ Outage (503) ]  [ TCP Reset ] |
|                                                                                                      |
|  [ Reset All Scenarios ]                 [ Force Retry Now ]                                         |
+------------------------------------------------------------------------------------------------------+
```

### Control 1: Normal Operations (Healthy)
- **Technical Action:** 
  Sends a request to WireMock Admin API (`DELETE /__admin/scenarios/reset` and sets global fixed delay to `0ms`).
- **WireMock Behavior:** 
  WireMock responds to all health checks and dispatches instantly (latency < 15ms) with HTTP 200.
- **Client & Banking App Impact:** 
  Payments complete instantly. SMS receipts and OTP alerts arrive on the Virtual Phone immediately.
- **Virtual Mobile Phone State:** 
  Carrier signal displays `INDUS-SIM 5G` with full signal bars.

---

### Control 2: Slow Downlink (+2200ms Latency)
- **Technical Action:** 
  Sends `POST /__admin/settings` with `{"fixedDelay": 2200}`.
- **WireMock Behavior:** 
  Injects an artificial 2.2-second delay before returning any HTTP response.
- **Client & Banking App Impact:** 
  The core Java `NotificationClient` has a read timeout of **3.0 seconds**. Because 2.2s is within the 3.0s threshold, the connection does **not** time out. The notification succeeds after a slight delay.
- **What this proves:** 
  Proves the system's asynchronous decoupling: the customer's payment screen does not freeze, and the UI remains responsive while the notification processes in the background.
- **Virtual Mobile Phone State:** 
  Carrier indicator changes to `3G (Slow)` with a warning badge.

---

### Control 3: Severe Timeout (+4500ms Latency)
- **Technical Action:** 
  Sends `POST /__admin/settings` with `{"fixedDelay": 4500}`.
- **WireMock Behavior:** 
  WireMock holds the HTTP socket open for 4.5 seconds before replying.
- **Client & Banking App Impact:** 
  1. The Java `NotificationClient` reaches its 3.0-second timeout deadline and aborts with a `java.net.http.HttpTimeoutException`.
  2. Because notification dispatch is asynchronous, **the customer's payment is NOT aborted**; the money transfer has already succeeded.
  3. The `NotificationClient` catches the timeout and places the failed dispatch payload into the **10-Second Auto-Retry Queue**.
  4. The Customer Dashboard displays a yellow resilience alert:  
     `"⚠️ Telecom Gateway Timeout: Out-of-band notification delayed. Auto-retrying in 10s... (Attempt 1 of 3)"`.
- **Virtual Mobile Phone State:** 
  Carrier indicator displays `Searching...` with an orange warning indicator.

---

### Control 4: Telecom Outage (HTTP 503)
- **Technical Action:** 
  Updates the `/api/notifications/dispatch` stub in WireMock to immediately return `HTTP 503 Service Unavailable` with body `{"error": "Telecom Gateway Outage - Upstream SMS Provider Down"}`.
- **WireMock Behavior:** 
  Rejects all incoming notification dispatches immediately with HTTP 503.
- **Client & Banking App Impact:** 
  1. `NotificationClient` records the 503 failure.
  2. The internal **Circuit Breaker** trips to `OPEN` after 2 consecutive failures, preventing further outbound requests from flooding the broken provider.
  3. The dispatch is moved to the retry queue.
  4. The Customer Dashboard displays:  
     `"Carrier 503 Outage: SMS delivery failed. Circuit Breaker OPEN. Auto-retrying in 10s..."`.
- **Virtual Mobile Phone State:** 
  Carrier indicator displays `No Service / Outage`.

---

### Control 5: TCP Reset (Drop Connection / Network Fault)
- **Technical Action:** 
  Configures WireMock's transport-level fault injection: `fault: "CONNECTION_RESET_BY_PEER"`.
- **WireMock Behavior:** 
  WireMock accepts the initial TCP handshake and then forcefully tears down the socket connection without sending any HTTP headers or status code.
- **Client & Banking App Impact:** 
  1. The Java HTTP client throws a low-level `IOException: Connection reset by peer`.
  2. Tests that the application does not crash with an uncaught runtime exception when facing corrupted network sockets.
  3. The resilience layer catches the network exception and routes the message to the scheduled retry queue.
- **Virtual Mobile Phone State:** 
  Carrier indicator displays `Network Dropped`.

---

### Control 6: Trigger Manual Retry Now
- **Technical Action:** 
  Sends `POST /api/transactions/notification-retry` to the Transaction Service.
- **Behavior:** 
  Instantly forces the Transaction Service to drain and reprocess all items in its pending retry queue without waiting for the 10-second background timer.
- **Use in Demos:** 
  After resetting WireMock back to "Normal (Healthy)", click this button to show the audience immediate recovery without waiting for the 10-second countdown.

---

### Control 7: Reset Simulation Scenarios
- **Technical Action:** 
  Invokes `DELETE /__admin/scenarios/reset` and clears all delays and fault overrides.
- **Behavior:** 
  Restores all WireMock stubs back to their baseline pristine configuration (`Healthy`, `Delay: 0ms`).

---

### Inspection Tabs

Inside the WireMock Lab interface, four tabs provide complete transparency into the virtualized environment:

1. **Live Topology:** 
   Visual block diagram showing all five microservices, their ports, and a real-time pulsing heartbeat (Green = Healthy, Yellow = Latency/Degraded, Red = Outage).
2. **Request Journal:** 
   A live audit log querying WireMock's internal `/__admin/requests` journal. Developers can click on any recorded request to inspect the exact HTTP headers, request body sent by the Spring Boot backend, matched stub mapping, and response latency.
3. **Active Stub Mappings:** 
   Displays all JSON stub mappings currently registered inside WireMock (e.g., `01-health.json`, `02-send-security-alert.json`, `04-send-default-alert.json`).
4. **Backend Retry Queue:** 
   Displays the internal state of the Java `NotificationClient` retry queue: shows how many messages are pending delivery, their target phone numbers, retry attempts (e.g., `Attempt 1/3`), and remaining seconds until the next retry attempt.

---

## 8. Backend Resilience & Fault Handling Workarounds

When integrating with third-party APIs, real enterprise applications must employ robust resilience patterns. In `Fraud-detection-app-v2`, we implemented four key architectural workarounds in `NotificationClient.java`:

### 1. Decoupled Asynchronous Execution
- **The Problem:** If notification calls are synchronous, a 4.5-second telecom timeout causes the user's browser to hang for 4.5 seconds. If the telecom provider crashes, the customer's transfer fails, even though the core bank ledger is perfectly healthy.
- **The Solution:** The `TransactionService` uses an isolated background `ExecutorService` for notification delivery. When a transfer is submitted, funds are debited immediately and confirmed to the customer in <50ms. Notification delivery proceeds asynchronously in the background.

### 2. Scheduled 10-Second Auto-Retry Queue
- **The Problem:** When an SMS fails to deliver due to temporary carrier downtime, dropping the message causes the customer to miss critical OTPs and receipts.
- **The Solution:** A thread-safe `ConcurrentLinkedQueue` retains all failed dispatches. A Spring `@Scheduled(fixedDelay = 10000)` background task runs every **10 seconds**, inspecting the queue and re-attempting delivery up to **3 times**. If WireMock recovers during any retry, the message delivers successfully.

### 3. Circuit Breaker Pattern
- **The Problem:** When an external service is completely offline (HTTP 503 or network failure), continuing to send thousands of requests consumes server threads and sockets, eventually bringing down the caller.
- **The Solution:** An in-memory Circuit Breaker tracks consecutive delivery failures:
  - **CLOSED (Normal):** All requests pass through to WireMock.
  - **OPEN (Tripped):** After **2 consecutive failures**, the circuit trips to `OPEN`. Outbound HTTP calls are immediately bypassed, and messages are sent directly to the retry queue without waiting for network timeouts.
  - **HALF-OPEN (Probing):** When the 10-second retry fires, a single trial request is sent. If it succeeds, the circuit resets to `CLOSED`.

### 4. Frontend Real-Time Status & Resilience Banner
- The React frontend polls `GET /api/transactions/notification-status` every 3 seconds.
- If a delivery failure occurs, a yellow banner dynamically appears on the customer's dashboard:
  - Explains the exact failure reason (e.g., `"Carrier 503 Outage"` or `"Gateway Timeout"`).
  - Shows an active **10-second countdown timer** to the next automated retry.
  - Provides a **"Retry Now"** button to trigger instant retry once the virtual service is restored.

---

## 9. Step-by-Step Presentation & Demo Script

Follow this script to demonstrate the project to team members or stakeholders:

### Step 1: Baseline Normal Payment (1 Minute)
1. Open the banking portal at `http://localhost:5173`.
2. Notice the **Virtual Mobile Phone** in the bottom-right corner (blank, signal `INDUS-SIM 5G`).
3. Log in as `customer1` / `Password@123`.
4. Initiate a transfer of **₹1,500** to an existing payee.
5. **Show the Result:** 
   - Balance updates immediately.
   - Look at the Virtual Mobile Phone: An SMS receipt instantly appears:  
     `"INDUS-BANK: Your account has been debited for INR 1,500.00. Ref: TXN-..."`.
   - Tap the message on the phone to expand the full detail view, then tap Close.

### Step 2: Suspicious Payment & AI Fraud OTP Verification (1.5 Minutes)
1. In the transfer form, enter an anomalous amount: **₹35,000**.
2. Click **Proceed to Transfer**.
3. **Show the Result:**
   - The AI Fraud Engine flags the payment as `SUSPICIOUS` (risk score > 0.60).
   - An in-app modal appears: **"Additional Verification Required"**.
   - Direct audience attention to the Virtual Mobile Phone: A new urgent SMS appears:  
     `"SECURITY-ALERT: Use OTP 123456 to authorize transfer of INR 35,000.00"`.
   - Type `123456` into the in-app modal and click **Verify & Complete**.
   - Payment succeeds, and an updated receipt arrives on the phone.

### Step 3: Inject Severe Timeout & Demonstrate Resilience (2 Minutes)
1. Switch to the **WireMock Simulator (Lab)** tab.
2. Click the **"Severe Timeout (+4.5s)"** button. Notice the status badge switches to `TIMEOUT (+4.5s)` and the phone carrier shows `Searching...`.
3. Switch back to the **Customer Dashboard** and transfer **₹2,000**.
4. **Show the Result:**
   - Payment succeeds **instantly without hanging** (proving asynchronous decoupling).
   - After 3 seconds, a yellow resilience banner appears at the top:  
     `"⚠️ Telecom Gateway Timeout: Out-of-band notification delayed. Auto-retrying in 10s... (Attempt 1 of 3)"`.
   - Explain to the team: The bank didn't freeze, customer funds are safe, and the notification is safely queued.
5. Switch back to **WireMock Lab**, click **"Normal Operations (Healthy)"**, and return to the dashboard.
6. Watch the 10-second countdown hit `0s` (or click **"Retry Now"**).
7. The banner turns green and disappears, and the SMS instantly arrives on the Virtual Phone!

### Step 4: Outage Simulation & Inspecting WireMock Journal (1.5 Minutes)
1. In WireMock Lab, click **"Telecom Outage (503)"**.
2. Make a transfer; observe the Circuit Breaker trip and the banner appear.
3. Click the **Request Journal** tab inside the WireMock Lab:
   - Point out the exact POST request logged by WireMock.
   - Expand the request to show the JSON payload sent by the backend (`amount`, `phoneNumber`, `channel`).
   - Show the HTTP 503 response generated by WireMock.
4. Click **"Reset All Scenarios"** to restore pristine condition.

---

## 10. Frequently Asked Questions (FAQ)

#### Q1: Why did we remove the bell icon and in-app toasts from the banking dashboard?
**Answer:** In-app notification bells represent internal website alerts (like a Facebook notification). However, the **Notification Service** represents an *external telecommunications gateway* (sending real SMS and email over telecom towers). Putting SMS alerts into an in-app dropdown confused the architecture. By building a dedicated **Virtual Mobile Phone** at the bottom right, we accurately simulate out-of-band mobile delivery.

#### Q2: Why does a payment succeed even when the Notification Service times out or throws 503?
**Answer:** This is a core architectural principle of resilient banking systems: **Decoupled Business Execution**. A customer's money transfer should never be rolled back or frozen just because an SMS provider has an outage. The financial ledger transaction succeeds first, and the notification is queued for guaranteed asynchronous delivery.

#### Q3: How is WireMock different from writing a Mock in Java using Mockito?
**Answer:** Mockito only works inside isolated unit tests running in the same JVM. WireMock runs as a real HTTP server on port 8082. It accepts real HTTP calls from any language, tests real network connections, supports dynamic JSON templating, and allows us to inject real TCP packet drops and latency that Mockito cannot simulate.

#### Q4: Can this setup be used in CI/CD pipelines?
**Answer:** Yes. Because WireMock Standalone runs as a lightweight, zero-dependency JAR file (`wiremock-standalone-3.13.2.jar`), it can be started inside Docker containers or GitHub Actions / GitLab CI pipelines to execute full end-to-end regression tests without incurring third-party API costs.

---
*End of Documentation — Banking Fraud Detection & Service Virtualization Platform (v2)*
