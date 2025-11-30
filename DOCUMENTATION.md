# Boilerplate Documentation

This is the comprehensive guide for understanding and using this Next.js boilerplate. It covers project structure, patterns, conventions, and how to extend the codebase.

---

## Table of Contents

1. [Project Structure](#1-project-structure)
2. [Architecture Overview](#2-architecture-overview)
3. [Database Layer (Prisma)](#3-database-layer-prisma)
4. [Authentication (Clerk)](#4-authentication-clerk)
5. [API Routes](#5-api-routes)
6. [Service Layer](#6-service-layer)
7. [Error Handling](#7-error-handling)
8. [Logging](#8-logging)
9. [Environment Configuration](#9-environment-configuration)
10. [Components](#10-components)
11. [Styling](#11-styling)
12. [Adding New Features](#12-adding-new-features)
13. [Best Practices](#13-best-practices)
14. [Anti-Patterns to Avoid](#14-anti-patterns-to-avoid)

---

## 1. Project Structure

```
boilerplate-next/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── (auth)/            # Auth route group
│   │   │   ├── sign-in/       # Sign-in page
│   │   │   └── sign-up/       # Sign-up page
│   │   ├── api/               # API routes
│   │   │   ├── health/        # Health check endpoint
│   │   │   └── example/       # Example CRUD API
│   │   ├── dashboard/         # Protected dashboard
│   │   │   ├── page.tsx       # Server Component (data fetching)
│   │   │   └── DashboardPage.tsx  # Client Component (interactivity)
│   │   ├── globals.css        # Global styles
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home page
│   ├── components/
│   │   ├── ui/                # Reusable UI components
│   │   │   ├── button.tsx
│   │   │   └── data-table.tsx
│   │   └── providers.tsx      # Context providers (Clerk)
│   ├── hooks/                 # Custom React hooks
│   │   └── use-debounce.ts
│   ├── lib/                   # Utility libraries
│   │   ├── prisma.ts          # Prisma client singleton
│   │   ├── db-retry.ts        # Database retry logic
│   │   ├── database-health.ts # Health check utility
│   │   ├── api-response.ts    # API response helpers
│   │   ├── errors.ts          # Error utilities
│   │   ├── logger.ts          # Logging utility
│   │   ├── serializers.ts     # BigInt/JSON serialization
│   │   ├── env.ts             # Environment validation
│   │   └── utils.ts           # General utilities
│   ├── services/              # Business logic layer
│   │   └── ExampleService.ts
│   └── types/                 # TypeScript types
│       ├── api.ts             # API types
│       └── domain.ts          # Business domain types
├── middleware.ts              # Clerk auth middleware
├── .env.example               # Environment template
├── next.config.ts             # Next.js config
├── tailwind.config.ts         # Tailwind config
└── tsconfig.json              # TypeScript config
```

### Key Directories

| Directory | Purpose |
|-----------|---------|
| `src/app/` | Pages and API routes (App Router) |
| `src/components/` | Reusable React components |
| `src/lib/` | Utility functions and configurations |
| `src/services/` | Business logic (database operations) |
| `src/types/` | TypeScript type definitions |
| `src/hooks/` | Custom React hooks |
| `prisma/` | Database schema and migrations |

---

## 2. Architecture Overview

This boilerplate follows a **layered architecture**:

```
┌─────────────────────────────────────────────────────────┐
│                    App Router (Pages)                   │
│                  src/app/**/page.tsx                    │
├─────────────────────────────────────────────────────────┤
│                    API Routes                           │
│                 src/app/api/**/route.ts                 │
├─────────────────────────────────────────────────────────┤
│                   Service Layer                         │
│                   src/services/*.ts                     │
├─────────────────────────────────────────────────────────┤
│                   Database Layer                        │
│                    src/lib/prisma.ts                    │
├─────────────────────────────────────────────────────────┤
│                     PostgreSQL                          │
└─────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Pages** (Server Components) fetch data directly from services or Prisma
2. **API Routes** handle client-side requests, call services
3. **Services** contain business logic, call Prisma
4. **Prisma** handles all database operations

---

## 3. Database Layer (Prisma)

### 3.1 Prisma Client Singleton

Located at `src/lib/prisma.ts`. Uses the singleton pattern to prevent connection exhaustion during hot reload.

```typescript
import { prisma } from "@/lib/prisma"

// Use it anywhere
const users = await prisma.user.findMany()
```

**Why singleton?** Next.js hot reload creates new module instances. Without singleton, you'd create a new database connection on every reload, eventually exhausting the pool.

### 3.2 Database Retry Logic

Located at `src/lib/db-retry.ts`. Wraps operations with exponential backoff for transient failures.

```typescript
import { withRetry } from "@/lib/db-retry"

const users = await withRetry(() => prisma.user.findMany())

// With custom options
const data = await withRetry(
  () => prisma.example.findMany(),
  { maxRetries: 5, baseDelay: 500, maxDelay: 10000 }
)
```

### 3.3 Health Check

Located at `src/lib/database-health.ts`. Use it to monitor database connectivity.

```typescript
import { checkDatabaseHealth } from "@/lib/database-health"

const health = await checkDatabaseHealth()
// { isHealthy: true, latency: 5 }
// { isHealthy: false, latency: 1000, error: "Connection refused" }
```

### 3.4 Schema Definition

Edit `prisma/schema.prisma` to define your models:

```prisma
model User {
  id        String   @id @default(cuid())
  clerkId   String   @unique
  email     String   @unique
  firstName String?
  lastName  String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  posts     Post[]   // Relations
}

model Post {
  id        String   @id @default(cuid())
  title     String
  content   String?
  authorId  String
  author    User     @relation(fields: [authorId], references: [id])
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### 3.5 Database Commands

```bash
# Generate Prisma client after schema changes
npm run db:generate

# Push schema to database (development)
npm run db:push

# Create migration (production)
npm run db:migrate

# Open Prisma Studio (GUI)
npm run db:studio
```

---

## 4. Authentication (Clerk)

### 4.1 Middleware

Located at `middleware.ts`. Controls which routes are public vs protected.

```typescript
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"

const isPublicRoute = createRouteMatcher([
  "/",                    // Home page
  "/sign-in(.*)",         // Sign-in pages
  "/sign-up(.*)",         // Sign-up pages
  "/api/health(.*)",      // Health check API
])

export default clerkMiddleware(async (auth, request) => {
  if (!isPublicRoute(request)) {
    await auth.protect()  // Redirect to sign-in if not authenticated
  }
})
```

**To add a public route**, add it to the `createRouteMatcher` array.

### 4.2 Getting User in Server Components

```typescript
import { currentUser, auth } from "@clerk/nextjs/server"

// Get full user object
export default async function Page() {
  const user = await currentUser()
  // user.id, user.firstName, user.emailAddresses, etc.
}

// Get just userId (faster)
export default async function Page() {
  const { userId } = await auth()
  if (!userId) redirect("/sign-in")
}
```

### 4.3 Getting User in Client Components

```typescript
"use client"
import { useUser, useAuth } from "@clerk/nextjs"

export function MyComponent() {
  const { user, isLoaded } = useUser()
  const { userId, isSignedIn } = useAuth()
  
  if (!isLoaded) return <div>Loading...</div>
  // ...
}
```

### 4.4 Getting User in API Routes

```typescript
import { auth } from "@clerk/nextjs/server"

export async function GET() {
  const { userId } = await auth()
  
  if (!userId) {
    return errorResponse("Unauthorized", 401)
  }
  
  // userId is now available
}
```

### 4.5 Sign Out

```typescript
import { SignOutButton } from "@clerk/nextjs"

<SignOutButton>
  <button>Sign Out</button>
</SignOutButton>
```

---

## 5. API Routes

### 5.1 Route Structure

API routes live in `src/app/api/`. Each `route.ts` file exports HTTP method handlers.

```
src/app/api/
├── health/
│   └── route.ts       # GET /api/health
├── example/
│   └── route.ts       # GET, POST /api/example
└── users/
    ├── route.ts       # GET, POST /api/users
    └── [id]/
        └── route.ts   # GET, PUT, DELETE /api/users/:id
```

### 5.2 Standard Response Format

All API responses use a consistent format:

```typescript
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": "Error message", "code": "ERROR_CODE" }
```

Use helpers from `src/lib/api-response.ts`:

```typescript
import { successResponse, errorResponse } from "@/lib/api-response"

// Success response
return successResponse({ id: 1, name: "Test" })        // 200
return successResponse({ id: 1 }, 201)                  // 201 Created

// Error response
return errorResponse("Not found", 404, "NOT_FOUND")
return errorResponse("Validation failed", 400)
```

### 5.3 Complete API Route Example

```typescript
// src/app/api/posts/route.ts
import { NextRequest } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getErrorMessage } from "@/lib/errors"
import { PostService } from "@/services/PostService"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const status = searchParams.get("status") ?? undefined
    
    const posts = await PostService.findAll({ status })
    return successResponse(posts)
  } catch (error) {
    return errorResponse(getErrorMessage(error), 500, "DB_ERROR")
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }
    
    const body = await request.json()
    const post = await PostService.create(userId, body)
    return successResponse(post, 201)
  } catch (error) {
    return errorResponse(getErrorMessage(error), 400, "CREATE_ERROR")
  }
}
```

### 5.4 Dynamic Route Parameters

```typescript
// src/app/api/posts/[id]/route.ts
import { NextRequest } from "next/server"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  
  const post = await PostService.findById(id)
  if (!post) {
    return errorResponse("Post not found", 404, "NOT_FOUND")
  }
  
  return successResponse(post)
}
```

---

## 6. Service Layer

Services encapsulate business logic and database operations. Located in `src/services/`.

### 6.1 Service Pattern

```typescript
// src/services/PostService.ts
import { prisma } from "@/lib/prisma"
import { withRetry } from "@/lib/db-retry"
import type { Post, PostCreateInput } from "@/types/domain"

export class PostService {
  static async findAll(filters?: { status?: string }): Promise<Post[]> {
    return withRetry(() =>
      prisma.post.findMany({
        where: filters,
        include: { author: true },
        orderBy: { createdAt: "desc" },
      })
    )
  }

  static async findById(id: string): Promise<Post | null> {
    return prisma.post.findUnique({
      where: { id },
      include: { author: true },
    })
  }

  static async create(userId: string, data: PostCreateInput): Promise<Post> {
    // Business validation
    if (!data.title?.trim()) {
      throw new Error("Title is required")
    }

    return prisma.post.create({
      data: {
        ...data,
        authorId: userId,
      },
    })
  }

  static async update(id: string, data: Partial<PostCreateInput>): Promise<Post> {
    return prisma.post.update({
      where: { id },
      data,
    })
  }

  static async delete(id: string): Promise<Post> {
    return prisma.post.delete({
      where: { id },
    })
  }
}
```

### 6.2 Why Use Services?

| Without Services | With Services |
|------------------|---------------|
| Business logic scattered in API routes | Centralized, reusable logic |
| Hard to test | Easy to unit test |
| Code duplication | DRY code |
| Tight coupling to HTTP | Can be used from pages, API, scripts |

---

## 7. Error Handling

### 7.1 Error Utilities

Located at `src/lib/errors.ts`:

```typescript
import { getErrorMessage, AppError, NotFoundError, ValidationError } from "@/lib/errors"

// Extract message from unknown error
try {
  await riskyOperation()
} catch (error) {
  const message = getErrorMessage(error)
  // Always returns a string, never throws
}

// Custom errors with codes
throw new NotFoundError("User")           // 404, "User not found"
throw new ValidationError("Invalid email") // 400
throw new AppError("Custom error", "CUSTOM_CODE", 422)
```

### 7.2 Error Handling in API Routes

```typescript
export async function GET() {
  try {
    const data = await SomeService.getData()
    return successResponse(data)
  } catch (error) {
    // Handle known errors
    if (error instanceof NotFoundError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    
    // Handle unknown errors
    return errorResponse(getErrorMessage(error), 500, "INTERNAL_ERROR")
  }
}
```

---

## 8. Logging

### 8.1 Log Levels

The logger supports 5 levels (in order of verbosity):

| Level | When to Use |
|-------|-------------|
| `debug` | Detailed debugging info (SQL queries, variable values) |
| `info` | General operational info (requests, business events) |
| `warn` | Warning conditions (deprecated usage, retry attempts) |
| `error` | Error conditions (exceptions, failures) |
| `silent` | Disable all logging |

### 8.2 Configuration

Set log level via environment variable:

```bash
# .env.local
LOG_LEVEL="debug"   # Development: see everything
LOG_LEVEL="info"    # Staging: operational info
LOG_LEVEL="warn"    # Production: warnings and errors only
LOG_LEVEL="error"   # Production (quiet): errors only
LOG_LEVEL="silent"  # Disable logging
```

**Defaults:**
- Development: `debug`
- Production: `warn`

### 8.3 Usage

```typescript
import { logger } from "@/lib/logger"

// Debug - detailed info for debugging
logger.debug("Fetching user", { userId: "123" })

// Info - general operational messages
logger.info("User created", { userId: "123", email: "user@example.com" })

// Warn - warning conditions
logger.warn("Deprecated API called", { endpoint: "/api/old" })

// Error - error conditions
logger.error("Failed to create user", error, { email: "user@example.com" })
```

### 8.4 Log Output

```
[DEBUG] Fetching user { userId: '123' }
[INFO] User created { userId: '123', email: 'user@example.com' }
[WARN] Deprecated API called { endpoint: '/api/old' }
[ERROR] Failed to create user { error: 'Connection refused', email: 'user@example.com' }
```

---

## 9. Environment Configuration

### 9.1 Validation with Zod

Environment variables are validated at startup using Zod. Located at `src/lib/env.ts`:

```typescript
import { z } from "zod"

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
  CLERK_SECRET_KEY: z.string().min(1),
})

export const env = validateEnv()
```

**If a required variable is missing**, the app fails fast with a clear error.

### 9.2 Adding New Environment Variables

1. Add to `.env.example`:
```bash
MY_NEW_VAR="value"
```

2. Add to `src/lib/env.ts`:
```typescript
const envSchema = z.object({
  // ... existing
  MY_NEW_VAR: z.string().min(1),
})
```

3. Use in code:
```typescript
import { env } from "@/lib/env"
console.log(env.MY_NEW_VAR)
```

---

## 10. Components

### 10.1 Component Organization

```
src/components/
├── ui/              # Generic, reusable UI components
│   ├── button.tsx
│   ├── data-table.tsx
│   ├── input.tsx
│   └── modal.tsx
├── features/        # Feature-specific components (create as needed)
│   ├── posts/
│   │   ├── PostCard.tsx
│   │   └── PostList.tsx
│   └── users/
│       └── UserAvatar.tsx
└── providers.tsx    # Context providers
```

### 10.2 Button Component

```typescript
import { Button } from "@/components/ui/button"

<Button>Default</Button>
<Button variant="outline">Outline</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="destructive">Delete</Button>

<Button size="sm">Small</Button>
<Button size="lg">Large</Button>

<Button disabled>Disabled</Button>
```

### 10.3 DataTable Component

```typescript
import { DataTable } from "@/components/ui/data-table"

const columns = [
  { key: "title", header: "Title", sortable: true },
  { key: "status", header: "Status", sortable: true },
  { 
    key: "actions", 
    header: "Actions",
    render: (item) => <Button onClick={() => edit(item.id)}>Edit</Button>
  },
]

<DataTable 
  data={posts}
  columns={columns}
  searchKeys={["title", "description"]}
/>
```

---

## 11. Styling

### 11.1 Tailwind CSS

Use utility classes directly:

```tsx
<div className="flex items-center gap-4 p-4 rounded-lg border border-gray-200">
  <h1 className="text-2xl font-bold text-gray-900">Title</h1>
</div>
```

### 11.2 CSS Variables for Theming

Defined in `src/app/globals.css`:

```css
:root {
  --background: #ffffff;
  --foreground: #171717;
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}
```

Use in Tailwind:

```tsx
<div className="bg-background text-foreground">
  Automatically adapts to dark mode
</div>
```

### 11.3 The `cn()` Utility

Merges Tailwind classes safely:

```typescript
import { cn } from "@/lib/utils"

<div className={cn(
  "p-4 rounded-lg",
  isActive && "bg-blue-500",
  className  // Props override
)}>
```

---

## 12. Adding New Features

### 12.1 Adding a New Model

1. **Add to Prisma schema** (`prisma/schema.prisma`):
```prisma
model Post {
  id        String   @id @default(cuid())
  title     String
  content   String?
  authorId  String
  author    User     @relation(fields: [authorId], references: [id])
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

2. **Run migrations**:
```bash
npm run db:generate
npm run db:push  # or db:migrate
```

3. **Add types** (`src/types/domain.ts`):
```typescript
export interface Post {
  id: string
  title: string
  content: string | null
  authorId: string
  createdAt: Date
  updatedAt: Date
}

export interface PostCreateInput {
  title: string
  content?: string
}
```

4. **Create service** (`src/services/PostService.ts`):
```typescript
export class PostService {
  static async findAll() { ... }
  static async create(data: PostCreateInput) { ... }
  // ...
}
```

5. **Create API routes** (`src/app/api/posts/route.ts`)

6. **Create pages** (`src/app/posts/page.tsx`)

### 12.2 Adding a Protected Page

1. Create page file:
```typescript
// src/app/admin/page.tsx
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"

export default async function AdminPage() {
  const { userId } = await auth()
  if (!userId) redirect("/sign-in")
  
  return <div>Admin content</div>
}
```

The middleware automatically protects it since `/admin` isn't in the public routes list.

### 12.3 Adding a Public Route

Edit `middleware.ts`:

```typescript
const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/health(.*)",
  "/about",           // Add new public route
  "/blog(.*)",        // Add route with sub-paths
])
```

---

## 13. Best Practices

### 13.1 Database

- **Always use the Prisma singleton** from `@/lib/prisma`
- **Use `withRetry()`** for critical operations
- **Add indexes** to frequently queried columns
- **Use relations** instead of manual joins

### 13.2 API Routes

- **Always return standardized responses** using `successResponse`/`errorResponse`
- **Handle all errors** with try/catch
- **Validate input** before processing
- **Check authentication** at the start of protected routes

### 13.3 Components

- **Server Components by default** - only use `"use client"` when needed
- **Separate data fetching from UI** - page.tsx fetches, *Page.tsx renders
- **Use TypeScript interfaces** for all props

### 13.4 General

- **Never commit secrets** - use `.env.local`
- **Type everything** - avoid `any`
- **Use services** for business logic
- **Log appropriately** - debug for dev, warn/error for prod

---

## 14. Anti-Patterns to Avoid

| Anti-Pattern | Issue | Solution |
|--------------|-------|----------|
| `any` types | Loses type safety | Define interfaces |
| `catch (error) { error.message }` | Error is `unknown` | Use `getErrorMessage(error)` |
| Console.log in production | Unstructured, noisy | Use `logger` utility |
| Inconsistent API responses | Client confusion | Use `successResponse`/`errorResponse` |
| Business logic in API routes | Hard to test/reuse | Move to services |
| `"use client"` on page.tsx | Breaks SSR | Separate into page.tsx + *Page.tsx |
| New PrismaClient() everywhere | Connection exhaustion | Use singleton |
| `window.location.reload()` | Bad UX | Use `router.refresh()` or state |
| Hardcoded env values | Security risk | Use `env` from `@/lib/env` |

---

## Quick Reference

### Imports Cheat Sheet

```typescript
// Database
import { prisma } from "@/lib/prisma"
import { withRetry } from "@/lib/db-retry"

// API
import { successResponse, errorResponse } from "@/lib/api-response"
import { getErrorMessage, NotFoundError } from "@/lib/errors"

// Auth
import { auth, currentUser } from "@clerk/nextjs/server"
import { useUser, useAuth, SignOutButton } from "@clerk/nextjs"

// Utilities
import { cn, formatDate, formatCurrency } from "@/lib/utils"
import { logger } from "@/lib/logger"
import { env } from "@/lib/env"

// Components
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
```

### File Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Pages | `page.tsx` | `src/app/dashboard/page.tsx` |
| Client components | `PascalCase.tsx` | `DashboardPage.tsx` |
| API routes | `route.ts` | `src/app/api/users/route.ts` |
| Utilities | `kebab-case.ts` | `api-response.ts` |
| Services | `PascalCase.ts` | `UserService.ts` |
| Types | `kebab-case.ts` | `domain.ts` |
| Hooks | `use-kebab-case.ts` | `use-debounce.ts` |
