export default defineAppConfig({
  configuration: {
    messages: {
      'configuration.setting.clock.locale': 'Locale',
      'configuration.setting.clock.time-zone': 'Time zone',
      'configuration.setting.clock.hour-cycle': 'Hour cycle',
      'configuration.setting.clock.date-pattern': 'Date format',
      'configuration.setting.clock.time-pattern': 'Time format',
      'configuration.setting.clock.date-time-pattern': 'Date and time format',
      'configuration.setting.message-queue.max-claim-bytes': 'Maximum claim size (bytes)',
      'configuration.setting.message-queue.max-fanout': 'Maximum fan-out',
      'configuration.setting.message-queue.max-active-deliveries': 'Maximum active deliveries',
      'configuration.setting.message-queue.max-custody': 'Maximum custody records',
      'configuration.setting.message-queue.max-attempts': 'Maximum delivery attempts',
      'configuration.setting.message-queue.max-replays': 'Maximum replays',
      'configuration.setting.message-queue.retry-base-seconds': 'Initial retry delay (seconds)',
      'configuration.setting.message-queue.retry-max-seconds': 'Maximum retry delay (seconds)',
      'configuration.setting.message-queue.retention-days': 'Retention period (days)',
    },
  },
  testBrand: {
    name: 'Nuxt Layers Test',
    logoSrc: '/nuxt-layers-logo.png',
    logoAlt: 'Nuxt Layers logo',
  },
})
