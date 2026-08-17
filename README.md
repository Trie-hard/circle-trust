# CircleTrust

> **Digitize your savings circle. Build a portable trust score. Unlock formal credit.**

CircleTrust helps members of informal rotating savings groups (chamas, susus, tandas, chit funds, arisan) track contributions with a tamper-evident shared ledger, receive SMS reminders, and build a portable "reliability score" from their real contribution history — a score they can share with a microfinance institution to unlock formal credit.

**Built during Code for Humanity hackathon.**

---

## ⚠️ Critical Scope Boundary

**CircleTrust does not move or custody money — it is a trust and record-keeping layer on top of savings circles that already handle transfers themselves.**

Members *mark* a contribution as paid in the app; the app never processes a payment, holds funds, or connects to any banking or mobile-money infrastructure. This is stated here so that nothing in the UI or demo is mistaken for a payments product.

---

## Problem Statement

Hundreds of millions of people participate in informal savings circles globally. These groups work on trust and social accountability, but:

1. **Record disputes** — a group leader can silently alter "who paid what," with no audit trail.
2. **Credit invisibility** — years of consistent savings discipline are invisible to formal lenders because there is no record they can verify.
3. **No-data problem** — members who move cities or switch groups lose their savings history entirely.

CircleTrust solves all three: tamper-evident records, a portable reliability score, and consent-based sharing with lenders.

---

## How the Ledger and Score Work

### Tamper-Evident Ledger (hash chain)

Every contribution record stores a SHA-256 hash of the previous record. Any retroactive edit breaks the chain — the verify view catches it immediately by recomputing all hashes client-side.

> **Honest limitation:** The hash chain proves records weren't silently altered *through the app after the fact*. It does not make the underlying SQLite database immutable — someone with direct server/DB access could rewrite records and regenerate a consistent chain. This is a fair MVP tradeoff; the claim is "tamper-evident within the app," not blockchain-grade immutability.

### Reliability Score (0–100)

| Component | Weight | What it measures |
|-----------|--------|-----------------|
| On-time rate | **70%** | Contributions marked paid at or before the due date |
| Longest streak | **20%** | Longest run of consecutive on-time contributions (max 12 for full points) |
| Tenure | **10%** | How long the member has been active across circles (max 24 months for full points) |

The score is **portable** — it accumulates across all circles and carries forward when a member changes groups.

---

## Setup & Running Locally

### Prerequisites
- Node.js v18+
- npm v9+

### 1. Clone & install

```bash
git clone <repo>
cd circletrust
npm install
npm install --prefix server
npm install --prefix client
```

### 2. Configure server environment

```bash
cp server/.env.example server/.env
# Edit server/.env and fill in your Twilio credentials (optional — see below)
```

Required variables:
| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | SQLite path — default: `file:./dev.db` |
| `PORT` | Server port — default: `3001` |
| `CLIENT_URL` | Frontend URL for CORS — default: `http://localhost:5173` |
| `TWILIO_ACCOUNT_SID` | From Twilio console (optional for local dev) |
| `TWILIO_AUTH_TOKEN` | From Twilio console (optional for local dev) |
| `TWILIO_PHONE_NUMBER` | Your Twilio number (optional for local dev) |
| `DEV_MODE` | Set `true` to enable the "Simulate Tampering" demo endpoint |

### 3. Set up the database

```bash
cd server
npx prisma migrate dev --name init --schema src/prisma/schema.prisma
```

### 4. (Optional) Seed demo data

```bash
npm run seed
```

This creates:
- 3 members (Amara Osei, Fatima Diallo, Kofi Mensah)
- 1 circle "Nairobi Chama" ($50/month)
- 6 contribution cycles with a mix of on-time and late payments
- 1 dispute record

Demo member phones: `+254700000001`, `+254700000002`, `+254700000003`

### 5. Run both servers

```bash
# From the repo root:
npm run dev
```

This starts:
- Backend at `http://localhost:3001`
- Frontend at `http://localhost:5173`

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS |
| Backend | Node.js + Express + TypeScript |
| Database | SQLite via Prisma ORM |
| Hash chain | Node.js `crypto` (SHA-256) / Web Crypto API |
| SMS | Twilio |
| QR codes | `qrcode` npm package |
| Auth | Phone-number-based (no OTP in MVP) |

---

## Limitations

- **Hash chain:** Tamper-evident within the app. Not an immutable distributed ledger — see "How the Ledger Works" above.
- **Twilio trial:** Trial accounts can only send SMS to manually-verified phone numbers in the Twilio console. Plan your demo accordingly.
- **Auth:** Phone-number signup with no OTP verification in this MVP. Production would require proper OTP.
- **No real payments:** The app never processes money transfers. Members mark their own contributions; the app records the assertion.
- **SQLite:** Zero-config and fast for a hackathon. The Prisma schema is portable to PostgreSQL/Supabase for real scale.

---

## Demo Video

*Link to be added after recording.*

---

## License

MIT — Built during [hackathon dates] for Code for Humanity.
