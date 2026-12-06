<script setup lang="ts">
import TemporalOperations from '@nuxt-layers/temporal-gateway/presentation'
import type { TemporalOperations as Observation } from '@nuxt-layers/temporal-gateway/operations'

definePageMeta({ path: '/admin/infrastructure/temporal' })
const { data: session, status } = useTestLocalSession()
const access = computed(() => status.value === 'pending' || status.value === 'idle' ? 'checking' : session.value?.actor === 'admin' ? 'permitted' : 'denied')
const enabled = useRuntimeConfig().public.temporalGatewayPresentation
const load = () => $fetch<Observation>('/api/temporal-operations', { cache: 'no-store', retry: 0 })
</script>
<template>
  <TemporalOperations v-if="enabled" :access="access" :load="load"/>
</template>
