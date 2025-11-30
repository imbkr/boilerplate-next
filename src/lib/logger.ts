import { getErrorMessage } from "./errors"

type LogLevel = "debug" | "info" | "warn" | "error" | "silent"

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  silent: 4,
}

function getLogLevel(): LogLevel {
  const level = (process.env.LOG_LEVEL?.toLowerCase() ?? "") as LogLevel
  if (level in LOG_LEVELS) return level
  return process.env.NODE_ENV === "production" ? "warn" : "debug"
}

const currentLevel = getLogLevel()

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[currentLevel]
}

export const logger = {
  debug: (msg: string, meta?: object) => {
    if (shouldLog("debug")) {
      console.log(`[DEBUG] ${msg}`, meta ?? "")
    }
  },
  info: (msg: string, meta?: object) => {
    if (shouldLog("info")) {
      console.info(`[INFO] ${msg}`, meta ?? "")
    }
  },
  warn: (msg: string, meta?: object) => {
    if (shouldLog("warn")) {
      console.warn(`[WARN] ${msg}`, meta ?? "")
    }
  },
  error: (msg: string, error?: unknown, meta?: object) => {
    if (shouldLog("error")) {
      console.error(`[ERROR] ${msg}`, {
        error: getErrorMessage(error),
        ...meta,
      })
    }
  },
}

export { type LogLevel }
