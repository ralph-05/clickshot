export function isAuthRetryableFetchError(error: unknown): error is Error {
  return error instanceof Error && error.name === 'AuthRetryableFetchError'
}
