// Local-only capability composition; no public deployment or real IAM.
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  devServer: { host: '127.0.0.1', port: 3109 },
  extends: ['@nuxt-layers/theme-manager', '@nuxt-layers/configuration', '@nuxt-layers/clock'],
  css: ['~/assets/css/capabilities.css'],
  configuration: { signIn: '/admin' },
  // Local synthetic credentials belong to browser HTTP requests, not SSR internal fetches.
  routeRules: { '/configuration': { ssr: false }, '/configuration/**': { ssr: false } },
  runtimeConfig: { themeManager: { mode: 'test' } },
})
