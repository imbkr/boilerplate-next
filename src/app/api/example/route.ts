import { NextRequest } from "next/server"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getErrorMessage } from "@/lib/errors"
import { ExampleService } from "@/services/ExampleService"

export async function GET() {
  try {
    const examples = await ExampleService.findAll()
    return successResponse(examples)
  } catch (error) {
    return errorResponse(getErrorMessage(error), 500, "DB_ERROR")
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const example = await ExampleService.create(body)
    return successResponse(example, 201)
  } catch (error) {
    return errorResponse(getErrorMessage(error), 400, "CREATE_ERROR")
  }
}
