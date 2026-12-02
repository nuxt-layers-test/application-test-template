export function useTestCapabilities() {
  const configurationTarget = useTestConfigurationTarget()
  return computed(() => [
    {name:'Theme Manager',path:'/theme-manager',logo:'/theme-manager-logo.png',description:'Exercise theme selection, creation, editing and preview with the built-in test store.'},
    {name:'Configuration',path:'/configuration',logo:'/configuration-logo.png',description:'Manage governed settings and applied history in the dedicated PostgreSQL schema.',query:configurationTarget.value},
    {name:'Clock',path:'/clock',logo:'/clock-logo.png',description:'Inspect persisted presentation preferences, server and browser time, and infrastructure UTC evidence.'},
  ])
}
