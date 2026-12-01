# Maa Tarini Stationery & Book House (Phase 2 Full-Stack Platform)

A responsive, high-performance web application designed for a stationery and office supplies store in Medchal, Hyderabad, Telangana, India. This project supports both a public online customer storefront and an internal store management / POS console, backed by a persistent PostgreSQL database and Express REST API.

---

## Architecture & Visual Identity

- **Frontend Tech Stack**: React 19, TypeScript (Strict), Vite 8, Tailwind CSS v4, React Router 7, Lucide Icons.
- **Backend Tech Stack**: Node.js, Express, TypeScript, Prisma ORM 6, PostgreSQL, Zod validation, bcryptjs, Helmet, cookie-parser.
- **Visual Identity**: Tailored Indian stationery aesthetic — crisp light backgrounds (`#f8fafc`), ink and indigo accents (`#4f46e5`, `#1e3a8a`), warm paper highlights, high-contrast readable typography, and authentic Indian rupee (`₹`) pricing.
- **Route Separation**:
  - **Customer Storefront (`/`)**: E-commerce experience with interactive cart, live category filtering, product specifications, and live product data from PostgreSQL.
  - **Admin & Store Operations (`/admin`)**: High-density ERP & POS dashboard with a dedicated navigation sidebar, KPI widgets, stock alerts, in-store billing, and live product catalog management.
  - **Route Protection**: `/admin` routes require an authenticated `ADMIN` session managed via secure HttpOnly cookies and CSRF headers.

---

## 7 Core Product Categories

1. **Notebooks & Diaries**: Spiral subject notebooks (Classmate Pulse), long books (Navneet Youva), sketch pads, and executive diaries.
2. **Pens & Inks**: Fountain pens (Parker Frontier), rollerballs (Pilot V7), gel pens, and calligraphic inks.
3. **Pencils & Sharpeners**: Artist graphite grading sets (Faber-Castell 9000), charcoal (Staedtler Mars), and neon student pencils.
4. **School Supplies**: Self-centering geometry boxes (Doms), student scissors, glue sticks, and exam kits.
5. **Office Supplies**: Heavy duty staplers (Kangaro HD-10), lever arch ring binders (Solo), paper clips, and sticky notes.
6. **Art Supplies**: 300 GSM cold-pressed watercolour paper (Brustro), archival pigment fineliners (Sakura Micron), and acrylics.
7. **Accessories & Tapes**: Desktop organizer jars, packaging tapes, steel metric rulers, and binder clips.

---

## Implemented Database Schema (Prisma ORM)

- **`Category`**: `id`, `name`, `slug` (unique), `description`, timestamps.
- **`Product`**: `id`, `name`, `slug` (unique), `sku` (unique), `description`, `sellingPrice` (Decimal 10,2), `costPrice` (Decimal 10,2), `stockQuantity` (Int), `lowStockThreshold` (Int), `imageUrl`, `isActive`, `categoryId`, timestamps.
- **`User`**: `id`, `name`, `email` (unique), `passwordHash`, `role` (`CUSTOMER`, `ADMIN`, `CASHIER`), `isActive`, timestamps.
- **`StockMovement`**: `id`, `productId`, `movementType` (`INWARD`, `OUTWARD`, `AUDIT_ADJUSTMENT`, `SALE`, `RETURN`), `quantityDelta` (Int), `reason`, `referenceId`, timestamps, `createdByUserId`.

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | System uptime & PostgreSQL database connectivity check |
| `GET` | `/api/v1/categories` | Public | List categories with active product counts |
| `GET` | `/api/v1/products` | Public | List products with pagination, category filter, search, and sorting |
| `GET` | `/api/v1/products/:id` | Public | Single product details by ID or slug |
| `POST` | `/api/v1/products` | Admin | Create product with validation, duplicate SKU check & stock intake |
| `PATCH` | `/api/v1/products/:id` | Admin | Update product details |
| `DELETE` | `/api/v1/products/:id` | Admin | Soft-delete / deactivate product |
| `POST` | `/api/v1/products/:id/stock` | Admin | Atomic stock adjustment with `StockMovement` audit record |
| `POST` | `/api/v1/auth/login` | Public | Rate-limited login issuing HttpOnly session cookie & CSRF token |
| `POST` | `/api/v1/auth/logout` | Public | Terminate active session and clear cookies |
| `GET` | `/api/v1/auth/me` | Authenticated | Retrieve current session user profile |

---

## Getting Started

### Prerequisites
- Node.js (v18+ or v20+; tested on v24)
- npm (v9+)
- PostgreSQL 14+ running locally on port 5432

### 1. Database Setup & Migrations

If PostgreSQL is not running, start it:
```bash
/opt/homebrew/opt/postgresql@14/bin/pg_ctl -D /Users/shashank_970/postgres_stationery start
```

Run database migrations:
```bash
cd backend
npx prisma migrate deploy
```

### 2. Bootstrap First Administrator

Safely bootstrap the initial store administrator from environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`):
```bash
npm run seed:admin
```
Default Development Admin Credentials:
- **Email**: `admin@lekhanistationery.in`
- **Password**: `AdminStationery@2026`

### 3. Seed Catalog & Baseline Inventory

Populate the 7 stationery categories and initial products:
```bash
npm run seed
```

### 4. Running the Development Servers

Open two terminal tabs:

**Terminal 1 — Backend REST API:**
```bash
npm run dev:backend
# API will start at http://localhost:5001/api/v1
```

**Terminal 2 — Frontend Application:**
```bash
npm run dev:frontend
# App will open at http://localhost:5173/
```

---

## Verification & Testing

```bash
# 1. Run all 20 automated backend integration tests (health, auth, RBAC, products, stock transactions)
npm run test

# 2. Run fast Oxlint code quality verification (0 warnings, 0 errors)
npm run lint

# 3. Build production bundles for both backend and frontend
npm run build
```

---

## Phase 2 Status & Upcoming Scope (Phase 3)

- **Completed in Phase 2**:
  - Live PostgreSQL database with Prisma ORM.
  - Express REST API with Zod validation, error handling, rate limiting, and Helmet security headers.
  - HttpOnly cookie session management with CSRF protection and role-based access control (RBAC).
  - Products catalog CRUD and transactional stock adjustments logging to `StockMovement`.
  - Storefront and admin product/inventory screens fully connected to PostgreSQL.
- **Phase 3 Roadmap (Pending Approval)**:
  - Online checkout order placement and payment gateway integration (Razorpay / UPI).
  - Walk-in counter POS billing with live inventory deduction.
  - Multi-warehouse rack locations and purchase order reconciliation.
