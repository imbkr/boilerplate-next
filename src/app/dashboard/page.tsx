import { currentUser } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { DashboardPage } from "./DashboardPage"

export default async function Page() {
  const user = await currentUser()

  if (!user) {
    redirect("/sign-in")
  }

  return (
    <DashboardPage
      user={{
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.emailAddresses[0]?.emailAddress ?? "",
        imageUrl: user.imageUrl,
      }}
    />
  )
}
