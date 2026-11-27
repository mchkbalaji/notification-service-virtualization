# IndusInd Bank v2 — Service Virtualization Demo (WireMock)

Version 2 demonstrates **Service Virtualization** on `localhost` by completely replacing the Spring Boot `notification-service` (port `8082`) with **WireMock 3.13.2 Standalone**, while keeping the real `transaction-service` (`8081`), `api-gateway` (`8080`), `app_dnn` (`8000`), and `frontend` (`5173`) running end-to-end.

## Architecture

```mermaid
graph LR
    UI["React UI (:5173 / :8080)<br/>+ WireMock Virtualization Lab"] -->|"/api/**"| GW["API Gateway (:8080)"]
    GW -->|"/api/transactions/**, /api/auth/**"| TXN["Transaction Service (:8081)<br/>0 Code Changes"]
    GW -->|"/api/dnn/**"| DNN["AI Fraud DNN (:8000)<br/>PyTorch FastAPI"]
    GW -->|"/api/notifications/**"| WM["WireMock 3.13.2 (:8082)<br/>Virtual Notification Service"]
    GW -->|"/api/wiremock/** -> /__admin/**"| WM
    TXN -->|"1. Pre-Check Risk Scan"| DNN
    TXN -->|"2. Async Alert Dispatch"| WM
```

## What This Version Demonstrates

1. **Zero-Code-Change Swap**: `backend/transaction-service` still calls `http://localhost:8082/api/notifications/send` — it has no idea port `8082` is WireMock instead of a Spring Boot microservice.
2. **Contract Simulation (`virtual-notification-service/mappings/`)**: All Notification endpoints (`/health`, `/send`, `/customer/{id}`, `/unread/{id}`, `/stats`, `/{id}/read`, `/customer/{id}/read-all`, `/customer/{id}/{status}`) are simulated with WireMock JSON stub mappings.
3. **Dynamic Response Templating**: `POST /api/notifications/send` uses Handlebars (`--global-response-templating`) and `matchesJsonPath` to classify alerts (`SECURITY_ALERT`, `CREDIT_ALERT`, `DEBIT_ALERT`) and dynamically echo `customerId`, `customerName`, `amount`, `transactionReference`, and `{{now}}`.
4. **Stateful Scenarios (`NotificationInboxLifecycle`)**:
   - `Started` -> 2 unread alerts
   - `AlertDispatched` (triggered by `POST /api/notifications/send`) -> 3 unread alerts
   - `AllRead` (triggered by `PUT .../read` or `PUT .../read-all`) -> 0 unread alerts (`[]`)
5. **Interactive Chaos & Request Inspection (`WireMock Lab` in UI)**:
   - View every intercepted request and WireMock response in real time (`GET /__admin/requests`)
   - Inject `+2500ms` latency (`POST /__admin/settings`) and verify async payment dispatch doesn't block transfers
   - Inject a priority-0 `503 Service Unavailable` or `CONNECTION_RESET_BY_PEER` fault stub and prove graceful degradation in `TransactionService`

## Quick Start

```powershell
.\start-all.ps1
```

To stop all services:

```powershell
.\stop-all.ps1
```

## Demo Walkthrough on Localhost

1. Open **http://localhost:5173** (or **http://localhost:8080**).
2. Sign in as Customer (`customer1` / `Password@123`).
3. Click **WireMock Lab `8082`** in the top header to inspect the current scenario state (`Started`) and empty request journal.
4. Make a transfer (e.g., ₹1,000 or a high-risk ₹90,000 transfer) in **Pay & Transfer**.
5. Re-open **WireMock Lab `8082`** to see the exact `POST /api/notifications/send` request sent by `TransactionService` (`8081`) to WireMock (`8082`), the matched stub mapping, and the scenario state transition to `AlertDispatched`.
6. Click **Inject +2.5s Latency** or **Simulate 503 Outage**, then trigger another payment to prove the banking portal stays responsive and resilient when downstream notifications degrade.
7. Click **Normal Mode** to restore healthy responses.
