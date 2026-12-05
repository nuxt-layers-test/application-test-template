import { loggingSource, loggingTenant } from '../../shared/logging-scope'

/** Host overrides the layer's presentation-only guard; API authority remains server-side. */
export default defineNuxtRouteMiddleware(async () => {
  const config = useRuntimeConfig()
  if (!config.public.loggingPresentation) return abortNavigation(createError({ statusCode: 404 }))
  if (import.meta.server) return
  const defaults = config.public.loggingQueryDefaults
  defaults.tenantId = ''; defaults.source = ''; defaults.autoLoad = false
  try {
    const session = await $fetch('/api/local-test-session', { cache: 'no-store' })
    const tenantId = loggingTenant(session.actor)
    if (!tenantId) return navigateTo('/sign-in')
    defaults.tenantId = tenantId
    defaults.source = loggingSource
    defaults.autoLoad = true
  } catch { return navigateTo('/sign-in') }
})
