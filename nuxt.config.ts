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
  // Nuxt 4.7.0 serial client/server builders add css.devSourcemap after vite:extend.
  // Translate it in vite:extendConfig, before each final Vite configuration is resolved.
  hooks: {
    'vite:extendConfig'(config) {
      const legacy = config.css?.devSourcemap
      if (legacy === undefined || !config.css) return
      delete config.css.devSourcemap
      const dev = config.dev ??= {}
      const previous = (dev as { sourcemap?: boolean | { js?: boolean, css?: boolean } }).sourcemap
      Object.assign(dev, { sourcemap: typeof previous === 'boolean' ? { js: previous, css: previous } : { ...previous, css: previous?.css ?? legacy } })
    },
  },
  runtimeConfig: { themeManager: { mode: 'test' } },
})
