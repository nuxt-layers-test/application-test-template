<script setup lang="ts">
const { data, status, error } = useTestLocalSession()
const signingOut = ref(false)
const signOutError = ref(false)
async function signOut() {
  signingOut.value = true
  signOutError.value = false
  try {
    await $fetch('/api/local-test-session', { method: 'DELETE' })
    window.location.assign('/admin')
  } catch {
    signOutError.value = true
    signingOut.value = false
  }
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-step-xs rounded-control border border-edge-base-default bg-fill-base-default px-step-sm py-step-xs text-caption text-pen-base-default">
    <span role="status" aria-label="Authentication status">{{ error ? 'Local session unavailable' : status === 'pending' || status === 'idle' ? 'Checking session' : data?.actor ? (data.actor === 'admin' ? 'Installation administrator: admin' : 'Test identity: ' + data.actor) : 'Not signed in' }}</span>
    <button v-if="data?.actor" type="button" :disabled="signingOut" class="rounded-control border border-edge-base-default px-step-xs py-step-2xs hover:bg-fill-base-hover focus-visible:outline-focus focus-visible:outline-edge-base-focus" @click="signOut">Sign out</button>
    <NuxtLink v-else to="/sign-in" class="rounded-control border border-edge-primary-default bg-fill-primary-default px-step-xs py-step-2xs text-pen-primary-default focus-visible:outline-focus focus-visible:outline-edge-primary-focus">Sign in</NuxtLink>
    <span v-if="signOutError" role="alert" class="text-pen-error-default">Sign-out failed. Try again.</span>
  </div>
</template>
