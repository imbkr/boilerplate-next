export interface PaginationParams {
  page?: number
  limit?: number
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface ApiError {
  success: false
  error: string
  code?: string
}

export interface ApiSuccess<T> {
  success: true
  data: T
}

export type ApiResult<T> = ApiSuccess<T> | ApiError
