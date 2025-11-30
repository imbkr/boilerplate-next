import { prisma } from "@/lib/prisma"
import { withRetry } from "@/lib/db-retry"
import type { Example, ExampleCreateInput, ExampleUpdateInput } from "@/types/domain"

export class ExampleService {
  static async findAll(): Promise<Example[]> {
    return withRetry(() =>
      prisma.example.findMany({
        orderBy: { createdAt: "desc" },
      })
    )
  }

  static async findById(id: string): Promise<Example | null> {
    return prisma.example.findUnique({
      where: { id },
    })
  }

  static async create(data: ExampleCreateInput): Promise<Example> {
    if (!data.title?.trim()) {
      throw new Error("Title is required")
    }

    return prisma.example.create({
      data: {
        title: data.title.trim(),
        description: data.description?.trim(),
      },
    })
  }

  static async update(id: string, data: ExampleUpdateInput): Promise<Example> {
    return prisma.example.update({
      where: { id },
      data,
    })
  }

  static async delete(id: string): Promise<Example> {
    return prisma.example.delete({
      where: { id },
    })
  }
}
