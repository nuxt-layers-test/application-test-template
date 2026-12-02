// Local-only capability composition; no public deployment or real IAM.
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  devServer: { host: '127.0.0.1', port: 3109 },
  extends: ['@nuxt-layers/theme-manager', '@nuxt-layers/configuration', '@nuxt-layers/clock'],
  css: ['~/assets/css/capabilities.css'],
  configuration: { signIn: '/sign-in' },
  // Local synthetic credentials belong to browser HTTP requests, not SSR internal fetches.
  routeRules: { '/configuration': { ssr: false }, '/configuration/**': { ssr: false } },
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
  runtimeConfig: { themeManager: { mode: 'test' } },
})
