import "server-only";

/** Request-time clock read kept outside React render modules. */
export async function getServerTimestamp() {
  return Date.now();
}
