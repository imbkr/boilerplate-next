"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { SignOutButton } from "@clerk/nextjs"
import { Button } from "@/components/ui/button"

interface DashboardPageProps {
  user: {
    firstName: string | null
    lastName: string | null
    email: string
    imageUrl: string
  }
}

export function DashboardPage({ user }: DashboardPageProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleRefresh = () => {
    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <div className="min-h-screen p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {user.imageUrl && (
              <Image
                src={user.imageUrl}
                alt="Profile"
                width={48}
                height={48}
                className="h-12 w-12 rounded-full"
              />
            )}
            <div>
              <h1 className="text-2xl font-bold">
                Welcome, {user.firstName || "User"}!
              </h1>
              <p className="text-foreground/70">{user.email}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={isPending}
            >
              {isPending ? "Refreshing..." : "Refresh"}
            </Button>
            <SignOutButton>
              <Button variant="ghost">Sign Out</Button>
            </SignOutButton>
          </div>
        </div>

        <div className="rounded-lg border border-foreground/10 p-6">
          <h2 className="mb-4 text-xl font-semibold">Dashboard</h2>
          <p className="text-foreground/70">
            This is a protected page. You can only see this if you are signed
            in.
          </p>
        </div>
      </div>
    </div>
  )
}
