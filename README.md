# Next.js Boilerplate

A production-ready Next.js 15 starter with Prisma, Clerk Auth, and Tailwind CSS. Use this as your starting point for any new application.

## Tech Stack

| Technology | Purpose |
|------------|---------|
| Next.js 15 | React framework with App Router |
| React 18 | UI library |
| TypeScript | Type safety |
| Prisma | Database ORM |
| PostgreSQL | Database |
| Clerk | Authentication |
| Tailwind CSS | Styling |
| Zod | Schema validation |

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy environment file and configure
cp .env.example .env.local
# IMPORTANT: Add your Clerk keys before running dev or build
# Get keys at: https://dashboard.clerk.com

# 3. Generate Prisma client
npm run db:generate

# 4. Push schema to database (or use migrations)
npm run db:push

# 5. Start development server
npm run dev
```

> **Note:** Clerk requires `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` to be set before running `npm run dev` or `npm run build`.

## Environment Variables

Create `.env.local` with these variables:

```bash
# Database (PostgreSQL)
DATABASE_URL="postgresql://user:password@localhost:5432/mydb?schema=public"

# Clerk Authentication (get from clerk.com)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sk_test_..."

# Clerk URLs
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL="/dashboard"
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL="/dashboard"

# Environment
NODE_ENV="development"

# Logging (debug | info | warn | error | silent)
LOG_LEVEL="debug"
```

## Available Scripts

```bash
npm run dev        # Start development server
npm run build      # Build for production
npm run start      # Start production server
npm run lint       # Run ESLint

npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:migrate   # Run migrations
npm run db:studio    # Open Prisma Studio
```

---

For detailed documentation, see [DOCUMENTATION.md](./DOCUMENTATION.md).
