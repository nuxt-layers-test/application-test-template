// Local-only capability composition; no public deployment or real IAM.
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  // The current host presents English (UK) content, including client-rendered administration routes.
  app: { head: { htmlAttrs: { lang: 'en-GB', dir: 'ltr' } } },
  devtools: { enabled: false },
  devServer: { host: 'localhost', port: 3000 },
  extends: ['@nuxt-layers/theme-manager', '@nuxt-layers/configuration', '@nuxt-layers/clock', '@nuxt-layers/ui', '@nuxt-layers/logging/nuxt', '@nuxt-layers/message-queue', '@nuxt-layers/temporal-gateway/nuxt', '@nuxt-layers/audit/nuxt'],
  css: ['~/assets/css/capabilities.css'],
  configuration: { signIn: '/sign-in' },
  // Local synthetic credentials belong to browser HTTP requests, not SSR internal fetches.
  routeRules: { '/audit': { ssr: false, headers: { 'Content-Security-Policy': "frame-ancestors 'none'", 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' } }, '/admin/infrastructure/temporal': { ssr: false, headers: { 'Content-Security-Policy': "frame-ancestors 'none'", 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } }, '/configuration': { ssr: false }, '/configuration/**': { ssr: false }, '/logging': { ssr: false, headers: { 'Content-Security-Policy': "frame-ancestors 'none'" } }, '/logging/**': { ssr: false, headers: { 'Content-Security-Policy': "frame-ancestors 'none'" } }, '/message-queue': { ssr: false, headers: { 'Content-Security-Policy': "frame-ancestors 'none'" } } },
  // Nuxt's serial builders add the legacy option after assembling Vite configuration.
  // Vite's mutable config hook runs before resolution and deprecation diagnostics.
  vite: {
    plugins: [{
      name: 'test-host-css-sourcemap-compatibility',
      enforce: 'pre',
      config(config) {
        const legacy = config.css?.devSourcemap
        if (legacy === undefined || !config.css) return
        delete config.css.devSourcemap
        const dev = config.dev ??= {}
        const previous = dev.sourcemap
        dev.sourcemap = typeof previous === 'boolean'
          ? { js: previous, css: previous }
          : { ...previous, css: previous?.css ?? legacy }
      },
    }],
  },
  runtimeConfig: { themeManager: { mode: 'test' }, logging: { presentation: true, origin: 'http://localhost:3000' }, public: { temporalGatewayPresentation: true, loggingPresentation: true, loggingQueryDefaults: { tenantId: '', source: '', autoLoad: false } } },
})
