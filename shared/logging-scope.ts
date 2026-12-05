// Synthetic local identities only; the server independently authorises every operation.
export const loggingSource = 'application-test-template'
export function loggingTenant(actor: string | null | undefined): string | null {
  const prefix = '01900000-0000-7000-8000-00000000000'
  if (actor === 'admin') return prefix + 'b'
  if (actor === 'outsider') return prefix + '4'
  if (actor === 'alice' || actor === 'bob' || actor === 'reader') return prefix + '3'
  return null
}
