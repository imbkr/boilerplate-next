# Next.js Full-Stack Boilerplate: Best Practices Guide

This document provides reusable patterns for any Next.js application using Prisma, with critiques of anti-patterns found and recommended solutions.

---

## 1. Database Layer (Prisma-Only Approach)

### 1.1 Singleton Prisma Client

```typescript
// src/lib/prisma.ts
import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" 
      ? ["query", "error", "warn"] 
      : ["error"],
  })

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}
```

**Why:** Prevents connection exhaustion during hot reload in development.

---

### 1.2 Database Retry Utility

```typescript
// src/lib/db-retry.ts
interface RetryOptions {
  maxRetries?: number
  baseDelay?: number
  maxDelay?: number
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const { maxRetries = 3, baseDelay = 1000, maxDelay = 5000 } = options
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      const isRetryable = isConnectionError(error)
      if (!isRetryable || attempt === maxRetries) throw error
      
      const delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  throw new Error("Retry failed")
}

function isConnectionError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : ""
  return ["Can't reach database", "Connection terminated", "timeout", "ECONNREFUSED"].some(
    keyword => message.includes(keyword)
  )
}
```

---

### 1.3 Database Health Check

```typescript
// src/lib/database-health.ts
import { prisma } from "./prisma"

export interface HealthStatus {
  isHealthy: boolean
  latency: number
  error?: string
}

export async function checkDatabaseHealth(): Promise<HealthStatus> {
  const start = Date.now()
  try {
    await prisma.$queryRaw`SELECT 1`
    return { isHealthy: true, latency: Date.now() - start }
  } catch (error) {
    return {
      isHealthy: false,
      latency: Date.now() - start,
      error: error instanceof Error ? error.message : "Unknown error"
    }
  }
}
```

---

## 2. Issues Found & Fixes

### Issue 1: Mixed ORM Usage (Supabase + Prisma)

**Problem Found:**
```typescript
// ❌ Some routes use Supabase
const supabase = await createClient()
const { data } = await supabase.from("customers").select("*")

// ❌ Other routes use Prisma
const customers = await prisma.customers.findMany()
```

**Fix:** Use Prisma exclusively for all database operations:
```typescript
// ✅ Consistent Prisma usage everywhere
import { prisma } from "@/lib/prisma"

export async function GET() {
  const customers = await prisma.customers.findMany({
    include: { building: true, units: true }
  })
  return NextResponse.json(customers)
}
```

---

### Issue 2: Untyped Error Handling

**Problem Found:**
```typescript
// ❌ `error` is implicitly `unknown` or `any`
} catch (error) {
  console.error("Error:", error)
  return NextResponse.json({ error: error.message }) // TypeScript error
}
```

**Fix:** Type-safe error handling:
```typescript
// ✅ Proper error typing
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error"
  console.error("Error:", message)
  return NextResponse.json({ error: message }, { status: 500 })
}

// ✅ Or create a utility
// src/lib/errors.ts
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  return "An unexpected error occurred"
}
```

---

### Issue 3: Excessive `any` Types

**Problem Found:**
```typescript
// ❌ Loses type safety
const emails = data.value.map((msg: any) => ({ ... }))
payment?: any
```

**Fix:** Define proper interfaces:
```typescript
// ✅ Define types
interface EmailMessage {
  id: string
  subject: string
  body: { content: string }
  from: { emailAddress: { address: string } }
}

const emails = data.value.map((msg: EmailMessage) => ({ ... }))
```

---

### Issue 4: Inconsistent API Response Format

**Problem Found:**
```typescript
// ❌ Inconsistent responses
return NextResponse.json(data)                          // Array
return NextResponse.json({ customers: data })           // Object with key
return NextResponse.json({ error: "msg" }, { status: 400 }) // Error object
return NextResponse.json({ error: "msg" }, { status: 200 }) // Wrong status!
```

**Fix:** Standardized API response wrapper:
```typescript
// src/lib/api-response.ts
import { NextResponse } from "next/server"

export type ApiResponse<T> = 
  | { success: true; data: T }
  | { success: false; error: string; code?: string }

export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

export function errorResponse(error: string, status = 400, code?: string) {
  return NextResponse.json({ success: false, error, code }, { status })
}

// Usage in routes:
export async function GET() {
  try {
    const customers = await prisma.customers.findMany()
    return successResponse(customers)
  } catch (error) {
    return errorResponse(getErrorMessage(error), 500, "DB_ERROR")
  }
}
```

---

### Issue 5: BigInt Serialization Scattered

**Problem Found:**
```typescript
// ❌ Manual conversion scattered across routes
const serializedData = data.map(customer => ({
  ...customer,
  account_no: customer.account_no?.toString(),
  primary_phone: customer.primary_phone?.toString()
}))
```

**Fix:** Centralized BigInt handling:
```typescript
// src/lib/serializers.ts
export function serializeBigInt<T>(obj: T): T {
  return JSON.parse(
    JSON.stringify(obj, (_, value) =>
      typeof value === "bigint" ? value.toString() : value
    )
  )
}

// Or configure globally in prisma.ts
BigInt.prototype.toJSON = function () {
  return this.toString()
}
```

---

### Issue 6: Console Logging in Production

**Problem Found:**
```typescript
// ❌ Console logs everywhere
console.log("Fetching emails from", mailbox)
console.error("Error:", error)
```

**Fix:** Structured logging utility:
```typescript
// src/lib/logger.ts
const isDev = process.env.NODE_ENV === "development"

export const logger = {
  debug: (msg: string, meta?: object) => isDev && console.log(`[DEBUG] ${msg}`, meta),
  info: (msg: string, meta?: object) => console.info(`[INFO] ${msg}`, meta),
  warn: (msg: string, meta?: object) => console.warn(`[WARN] ${msg}`, meta),
  error: (msg: string, error?: unknown, meta?: object) => {
    console.error(`[ERROR] ${msg}`, { error: getErrorMessage(error), ...meta })
    // In production: send to monitoring service (Sentry, etc.)
  }
}
```

---

## 3. Recommended Folder Structure

```
src/
├── app/                      # Next.js App Router
│   ├── api/                  # API routes
│   │   └── customers/
│   │       └── route.ts      # Thin route handler
│   ├── admin/               
│   │   └── customers/
│   │       ├── page.tsx      # Server Component (data fetching)
│   │       └── CustomerPage.tsx  # Client Component (interactivity)
│   └── layout.tsx
├── components/
│   ├── ui/                   # Shadcn/UI primitives
│   └── features/             # Feature-specific components
├── lib/
│   ├── prisma.ts            # DB client singleton
│   ├── db-retry.ts          # Retry utility
│   ├── api-response.ts      # Response helpers
│   ├── errors.ts            # Error utilities
│   ├── logger.ts            # Logging utility
│   └── utils.ts             # General utilities (cn, etc.)
├── services/                 # Business logic
│   ├── CustomerService.ts
│   └── PaymentService.ts
├── types/                    # Shared TypeScript types
│   ├── api.ts               # API request/response types
│   └── domain.ts            # Business domain types
└── hooks/                    # Custom React hooks
    ├── use-toast.ts
    └── use-debounce.ts
```

---

## 4. Service Layer Pattern

```typescript
// src/services/CustomerService.ts
import { prisma } from "@/lib/prisma"
import { withRetry } from "@/lib/db-retry"
import type { Customer, CustomerCreateInput } from "@/types/domain"

export class CustomerService {
  static async findAll(filters?: { status?: string }): Promise<Customer[]> {
    return withRetry(() =>
      prisma.customers.findMany({
        where: filters,
        include: { building: true }
      })
    )
  }

  static async findById(id: string): Promise<Customer | null> {
    return prisma.customers.findUnique({
      where: { id },
      include: { building: true, units: true }
    })
  }

  static async create(data: CustomerCreateInput): Promise<Customer> {
    // Business validation
    if (!data.email) throw new Error("Email is required")
    
    return prisma.customers.create({ data })
  }
}
```

---

## 5. API Route Pattern

```typescript
// src/app/api/customers/route.ts
import { NextRequest } from "next/server"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getErrorMessage } from "@/lib/errors"
import { CustomerService } from "@/services/CustomerService"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const status = searchParams.get("status") ?? undefined
    
    const customers = await CustomerService.findAll({ status })
    return successResponse(customers)
  } catch (error) {
    return errorResponse(getErrorMessage(error), 500)
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const customer = await CustomerService.create(body)
    return successResponse(customer, 201)
  } catch (error) {
    return errorResponse(getErrorMessage(error), 400)
  }
}
```

---

## 6. Utility Functions

```typescript
// src/lib/utils.ts
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// Tailwind class merger
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Safe JSON parse
export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json)
  } catch {
    return fallback
  }
}

// Format currency
export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency
  }).format(amount)
}
```

---

## 7. Environment Validation

```typescript
// src/lib/env.ts
import { z } from "zod"

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  // Add all required env vars
})

export const env = envSchema.parse(process.env)
```

---

## 8. Error Utilities

```typescript
// src/lib/errors.ts

// Extract message from unknown error
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  return "An unexpected error occurred"
}

// Custom application errors
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 400
  ) {
    super(message)
    this.name = "AppError"
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, "NOT_FOUND", 404)
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, "VALIDATION_ERROR", 400)
  }
}
```

---

## 9. Reusable Table Component Pattern

```typescript
// src/components/ui/DataTable.tsx
"use client"

import { useState, useMemo } from "react"

interface Column<T> {
  key: keyof T | string
  header: string
  sortable?: boolean
  render?: (item: T) => React.ReactNode
}

interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  searchKeys?: (keyof T)[]
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  searchKeys = []
}: DataTableProps<T>) {
  const [search, setSearch] = useState("")
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")

  const filteredData = useMemo(() => {
    let result = [...data]
    
    // Search filter
    if (search && searchKeys.length) {
      result = result.filter(item =>
        searchKeys.some(key =>
          String(item[key]).toLowerCase().includes(search.toLowerCase())
        )
      )
    }
    
    // Sort
    if (sortKey) {
      result.sort((a, b) => {
        const aVal = a[sortKey]
        const bVal = b[sortKey]
        const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
        return sortDir === "asc" ? cmp : -cmp
      })
    }
    
    return result
  }, [data, search, searchKeys, sortKey, sortDir])

  function handleSort(key: string) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc")
    } else {
      setSortKey(key)
      setSortDir("asc")
    }
  }

  return (
    <div>
      <input
        type="text"
        placeholder="Search..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4 p-2 border rounded"
      />
      <table className="w-full border-collapse">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                onClick={() => col.sortable && handleSort(String(col.key))}
                className={col.sortable ? "cursor-pointer" : ""}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filteredData.map((item, idx) => (
            <tr key={idx}>
              {columns.map((col) => (
                <td key={String(col.key)}>
                  {col.render ? col.render(item) : String(item[col.key as keyof T] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

---

## 10. State Management with Zustand

```typescript
// src/lib/store.ts
import { create } from "zustand"
import { persist } from "zustand/middleware"

interface AppState {
  user: User | null
  setUser: (user: User | null) => void
  theme: "light" | "dark"
  toggleTheme: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      theme: "light",
      toggleTheme: () => set((state) => ({ 
        theme: state.theme === "light" ? "dark" : "light" 
      })),
    }),
    { name: "app-storage" }
  )
)
```

---

## 11. Summary: Patterns to Adopt

| Pattern | Purpose |
|---------|---------|
| Prisma singleton | Prevent connection exhaustion |
| Retry with backoff | Handle transient DB failures |
| Service layer | Encapsulate business logic |
| Typed API responses | Consistent client experience |
| Error utility | Type-safe error handling |
| Logger utility | Structured, environment-aware logging |
| BigInt serializer | JSON-safe database responses |
| Env validation | Fail-fast on missing config |
| Custom errors | Meaningful error codes and statuses |

---

## 12. Anti-Patterns to Avoid

| Anti-Pattern | Issue |
|--------------|-------|
| Mixed ORMs (Supabase + Prisma) | Inconsistent queries, duplicate logic |
| `any` types | Loses TypeScript benefits |
| `catch (error)` without typing | Runtime errors accessing `.message` |
| Console.log in production | No structure, hard to monitor |
| Inconsistent API responses | Client confusion, error handling issues |
| BigInt handling per-route | Code duplication |
| No retry logic | Single failure = user error |
| `page.tsx` as client component | Breaks SSR benefits |
| `window.location.reload()` | Bad UX, use state/callbacks instead |

---

## 13. Authentication Pattern (Clerk + Middleware)

```typescript
// src/middleware.ts
import { clerkMiddleware } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"

export default clerkMiddleware(async (auth, request) => {
  const { userId } = await auth()
  const path = request.nextUrl.pathname

  // Public routes
  if (path.startsWith("/public") || path.startsWith("/auth")) {
    return NextResponse.next()
  }

  // Protected routes
  if (!userId) {
    return NextResponse.redirect(new URL("/auth/sign-in", request.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
```

---

## 14. Page Component Pattern

```typescript
// src/app/admin/customers/page.tsx (Server Component)
import { prisma } from "@/lib/prisma"
import { CustomerPage } from "./CustomerPage"

export default async function Page() {
  const customers = await prisma.customers.findMany({
    include: { building: true }
  })
  
  return <CustomerPage initialCustomers={customers} />
}

// src/app/admin/customers/CustomerPage.tsx (Client Component)
"use client"

import { useState, useTransition } from "react"

interface Props {
  initialCustomers: Customer[]
}

export function CustomerPage({ initialCustomers }: Props) {
  const [customers, setCustomers] = useState(initialCustomers)
  const [isPending, startTransition] = useTransition()

  // Use useTransition instead of useState for loading
  const handleRefresh = () => {
    startTransition(async () => {
      const res = await fetch("/api/customers")
      const data = await res.json()
      setCustomers(data.data)
    })
  }

  return (
    <div>
      <button onClick={handleRefresh} disabled={isPending}>
        {isPending ? "Loading..." : "Refresh"}
      </button>
      {/* Render customers */}
    </div>
  )
}
```

---

*Generated from axis-app codebase analysis*
