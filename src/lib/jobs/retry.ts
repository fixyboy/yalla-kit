/** One minute, two minutes, four minutes, capped at one hour. */
export function retryDelaySeconds(attempt: number) {
  return Math.min(60 * 60, 60 * 2 ** Math.max(0, attempt - 1));
}

export function truncateJobError(value: unknown) {
  const message = value instanceof Error ? value.message : String(value);
  return message.slice(0, 1000);
}
