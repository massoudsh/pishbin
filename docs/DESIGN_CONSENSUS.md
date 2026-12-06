# 💡 Design Consensus & Project Memory Lane

**Purpose:** This document serves as a single source of truth for architectural decisions, data conventions, and service layer boundaries in Pishbin. All future development must adhere to these guidelines to maintain consistency.

## 📂 I. Core Architecture Principles
1.  **Three-Tier Stack:** The application strictly uses Next.js (Frontend) $\rightarrow$ FastAPI (Backend) $\rightarrow$ PostgreSQL (Database). Direct client-to-database communication is forbidden.
2.  **Layer Separation:** Business logic MUST reside in the **Service Layer** (`app/services/*.py`). API Endpoints merely validate input and call the appropriate service methods, they must *not* contain core business logic themselves.
3.  **Data Flow (Request Life Cycle):** HTTP Request $\rightarrow$ Middleware (Auth) $\rightarrow$ Pydantic Validation $\rightarrow$ Service Call $\rightarrow$ ORM Query $\rightarrow$ Database $\rightarrow$ Serialization $\rightarrow$ HTTP Response.

## 💾 II. Data Schema Conventions & Rules
1.  **Primary Keys:** Use `UUID` (`uuid`) for all major entity IDs (`User`, `Account`, `Goal`, etc.) where possible, rather than simple auto-incrementing integers, to ensure scalability and prevent collision.
2.  **Timestamps:** All key models (`User`, `Account`, `Transaction`, etc.) must include `created_at` and `updated_at` columns using server defaults.
3.  **Balance/Amount Handling:** Financial calculations (balances, amounts) *must* use `Numeric(10,2)` or a Decimal type in Python/SQLAlchemy to avoid floating-point inaccuracies inherent in standard floats.
4.  **Authentication Secrets:** The `SECRET_KEY` for JWT must be stored in an environment variable and **never hardcoded**.

## 🔑 III. Authentication & Security Protocols
1.  **API Keys:** A dedicated `ApiKey` model is required. API keys are generated as a plain string, immediately hashed (SHA-256), and associated with the user. The service must return the *plain key* once, for the user to copy/save, but only store the hash afterwards.
2.  **Two-Factor Authentication (2FA):** 2FA relies on TOTP secrets stored in `User.totp_secret`. Verification must use a library like `pyotp` and check codes within the current time window $\pm$ one step.
3.  **Rate Limiting:** Implement rate limiting at the API gateway/middleware level for `/auth/*` endpoints to prevent brute-force attacks.

## 🔄 IV. Service Specific Methodologies
*   **Account Management (`AccountsService`):** Always perform validation checks (e.g., checking if an account exists and belongs to the `user_id`) before modifying data. Account balance updates must be transactional and atomic.
*   **Transaction Flow:** The sequence **POST /transactions** requires three steps: 1) Validate $\rightarrow$ 2) INSERT Transaction record $\rightarrow$ 3) UPDATE dependent Account balance. These steps must occur within a single database transaction to guarantee atomicity (all succeed or all fail).
*   **Budget Calculation:** Budget progress calculation is complex and cannot rely on simple filtering. It requires querying transactions within the specified `period` (`weekly`, `monthly`, etc.) and aggregating them by category, comparing the sum against the defined budget limit.

## 🌐 V. Irani Market Context & Naming
*   **Localization/Currency:** Always treat currency codes (e.g., USD vs IRR) as critical parameters passed with every financial transaction and account creation.
*   **Payment Gateways:** Integrate specific local payment flow logic (like ZarinPal redirects/webhooks) into the **Transaction Service**, keeping external API calls confined to a dedicated `zarinpal_service`.