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
