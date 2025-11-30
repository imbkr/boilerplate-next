import Link from "next/link"
import { auth } from "@clerk/nextjs/server"
import { Button } from "@/components/ui/button"

export default async function Home() {
  const { userId } = await auth()

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="max-w-2xl text-center">
        <h1 className="mb-4 text-4xl font-bold">Next.js Boilerplate</h1>
        <p className="mb-8 text-foreground/70">
          A production-ready starter with Next.js 15, Prisma, Clerk Auth, and
          Tailwind CSS.
        </p>

        <div className="flex flex-wrap justify-center gap-4">
          {userId ? (
            <Link href="/dashboard">
              <Button size="lg">Go to Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link href="/sign-in">
                <Button size="lg">Sign In</Button>
              </Link>
              <Link href="/sign-up">
                <Button variant="outline" size="lg">
                  Sign Up
                </Button>
              </Link>
            </>
          )}
        </div>

        <div className="mt-16 grid gap-4 text-left sm:grid-cols-2">
          <div className="rounded-lg border border-foreground/10 p-4">
            <h3 className="mb-2 font-semibold">Prisma + PostgreSQL</h3>
            <p className="text-sm text-foreground/70">
              Type-safe database access with singleton pattern and retry logic.
            </p>
          </div>
          <div className="rounded-lg border border-foreground/10 p-4">
            <h3 className="mb-2 font-semibold">Clerk Authentication</h3>
            <p className="text-sm text-foreground/70">
              Full auth flow with protected routes and middleware.
            </p>
          </div>
          <div className="rounded-lg border border-foreground/10 p-4">
            <h3 className="mb-2 font-semibold">API Best Practices</h3>
            <p className="text-sm text-foreground/70">
              Standardized responses, error handling, and service layer.
            </p>
          </div>
          <div className="rounded-lg border border-foreground/10 p-4">
            <h3 className="mb-2 font-semibold">Tailwind CSS</h3>
            <p className="text-sm text-foreground/70">
              Utility-first CSS with dark mode and reusable components.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
