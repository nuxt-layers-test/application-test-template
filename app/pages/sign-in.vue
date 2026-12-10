<script setup lang="ts">
definePageMeta({ layout: 'public' })
useHead({ title: 'Local test sign-in' })
const actor = ref('admin')
const token = ref('')
const pending = ref(false)
const error = ref('')
async function signIn() {
  pending.value = true
  error.value = ''
  try {
    await $fetch('/api/local-test-session', { method: 'POST', headers: { 'x-configuration-test-token': token.value }, body: { actor: actor.value } })
    // Reload the host and its capability state with the new server-side identity.
    window.location.assign('/admin')
  } catch {
    error.value = 'Local sign-in failed. Use the loopback development server and try again.'
    pending.value = false
  } finally {
    token.value = ''
  }
}
</script>

<template>
  <section class="mx-auto max-w-xl space-y-step-md rounded-panel border border-edge-base-default bg-fill-base-default p-step-lg text-pen-base-default" aria-labelledby="local-sign-in-title">
    <h1 id="local-sign-in-title" class="text-title font-bold">Local test sign-in</h1>
    <p class="text-body text-pen-muted-default">Enter the local acceptance token and select a synthetic identity for capability testing. This is not real authentication or an IAM security boundary.</p>
    <form class="space-y-step-md" @submit.prevent="signIn">
      <div class="space-y-step-xs">
        <label for="local-test-actor" class="block text-label font-semibold">Test identity</label>
        <select id="local-test-actor" v-model="actor" class="w-full rounded-control border border-edge-input-default bg-fill-input-default p-step-sm text-pen-input-default focus-visible:outline-focus focus-visible:outline-edge-input-focus">
          <option value="admin">admin — Installation Owner / Administrator (Domain 2)</option>
          <option value="alice">alice — group A manager</option>
          <option value="bob">bob — group A manager / second actor</option>
          <option value="reader">reader — group A non-manager</option>
          <option value="outsider">outsider — group B manager</option>
        </select>
      </div>
      <div class="space-y-step-xs">
        <label for="local-test-token" class="block text-label font-semibold">Local acceptance token</label>
        <input id="local-test-token" v-model="token" type="password" required autocomplete="off" spellcheck="false" class="w-full rounded-control border border-edge-input-default bg-fill-input-default p-step-sm text-pen-input-default focus-visible:outline-focus focus-visible:outline-edge-input-focus" />
      </div>
      <p v-if="error" role="alert" class="text-pen-error-default">{{ error }}</p>
      <button type="submit" :disabled="pending" class="rounded-control border border-edge-primary-default bg-fill-primary-default px-step-md py-step-sm font-medium text-pen-primary-default hover:bg-fill-primary-hover focus-visible:outline-focus focus-visible:outline-edge-primary-focus">{{ pending ? 'Signing in…' : 'Sign in as ' + actor }}</button>
    </form>
  </section>
</template>
