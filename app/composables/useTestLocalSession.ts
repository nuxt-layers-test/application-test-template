export function useTestLocalSession() {
  return useFetch('/api/local-test-session', { key: 'local-test-session', server: false, cache: 'no-store' })
}

export function useTestConfigurationTarget() {
  const { data } = useTestLocalSession()
  return computed(() => data.value?.actor === 'admin'
    ? { scope: 'platform' }
    : { scope: 'group', groupId: data.value?.actor === 'outsider' ? '01900000-0000-7000-8000-000000000002' : '01900000-0000-7000-8000-000000000001' })
}
