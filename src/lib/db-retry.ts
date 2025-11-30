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
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
  throw new Error("Retry failed")
}

function isConnectionError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : ""
  return [
    "Can't reach database",
    "Connection terminated",
    "timeout",
    "ECONNREFUSED",
  ].some((keyword) => message.includes(keyword))
}
