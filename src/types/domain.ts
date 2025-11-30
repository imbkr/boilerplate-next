export interface User {
  id: string
  clerkId: string
  email: string
  firstName: string | null
  lastName: string | null
  imageUrl: string | null
  createdAt: Date
  updatedAt: Date
}

export interface Example {
  id: string
  title: string
  description: string | null
  completed: boolean
  createdAt: Date
  updatedAt: Date
}

export interface ExampleCreateInput {
  title: string
  description?: string
}

export interface ExampleUpdateInput {
  title?: string
  description?: string
  completed?: boolean
}
