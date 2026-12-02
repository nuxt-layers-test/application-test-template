<script setup lang="ts">
const props = withDefaults(defineProps<{ placement?: 'sidebar' | 'header'; collapsed?: boolean }>(), { placement: 'sidebar', collapsed: false })
const { data, status, error } = useTestLocalSession()
const capabilities = useTestCapabilities()
const route = useRoute()
const open = ref(false)
const capabilitiesOpen = ref(false)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panelId = useId()
const capabilitiesId = useId()
const actor = computed(() => data.value?.actor ?? null)
const label = computed(() => error.value ? 'Session unavailable' : status.value === 'pending' || status.value === 'idle' ? 'Checking session' : actor.value === 'admin' ? 'Installation administrator' : actor.value ?? 'Not signed in')
const signingOut = ref(false)
const signOutError = ref(false)
const itemClass = 'flex w-full min-w-0 items-center gap-step-sm rounded-control px-step-sm py-step-xs text-left text-body text-pen-base-default no-underline hover:bg-fill-base-hover hover:text-pen-base-hover focus-visible:outline-focus focus-visible:outline-edge-base-focus'
function close(restore = false) {
  open.value = false
  capabilitiesOpen.value = false
  if (restore) trigger.value?.focus()
}
function toggle() { if (open.value) close(); else open.value = true }
function outside(event: MouseEvent) {
  if (open.value && !root.value?.contains(event.target as Node)) close()
}
function keydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    close(true)
  }
}
async function signOut() {
  signingOut.value = true
  signOutError.value = false
  try {
    await $fetch('/api/local-test-session', { method: 'DELETE' })
    window.location.assign(route.fullPath)
  } catch {
    signingOut.value = false
    signOutError.value = true
  }
}
watch(() => route.fullPath, () => close())
onMounted(() => {
  document.addEventListener('click', outside)
  document.addEventListener('keydown', keydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', outside)
  document.removeEventListener('keydown', keydown)
})
</script>

<template>
  <div ref="root" class="test-account-menu relative">
    <button ref="trigger" type="button" aria-label="Account and settings" :title="label" :aria-expanded="open" :aria-controls="open ? panelId : undefined" class="flex w-full items-center gap-step-sm rounded-control border border-edge-base-default bg-fill-base-default p-step-sm text-left text-pen-base-default hover:bg-fill-base-hover focus-visible:outline-focus focus-visible:outline-edge-base-focus" @click="toggle">
      <span class="flex size-8 shrink-0 items-center justify-center rounded-full border border-edge-base-default bg-fill-base-default text-caption font-semibold" aria-hidden="true">{{ actor ? actor.slice(0, 2).toUpperCase() : 'G' }}</span>
      <span v-if="!props.collapsed" class="min-w-0 flex-1"><span class="block truncate font-medium text-label">{{ label }}</span><span class="block text-caption text-pen-muted-default">{{ actor ? 'Local test identity' : 'Guest' }}</span></span>
      <span v-if="!props.collapsed" aria-hidden="true">{{ open ? '▾' : '›' }}</span>
    </button>
    <section v-if="open" :id="panelId" aria-label="Account and settings" class="test-account-panel space-y-step-xs rounded-panel border border-edge-base-default bg-fill-base-default p-step-sm text-pen-base-default shadow-lg" :class="props.placement === 'header' ? 'test-account-panel--header' : 'test-account-panel--sidebar'">
      <div class="border-b border-edge-base-default px-step-sm pb-step-sm">
        <p role="status" aria-label="Authentication status" class="font-semibold">{{ label }}</p>
        <p class="text-caption text-pen-muted-default">Local development · synthetic identities only</p>
      </div>
      <p class="px-step-sm pt-step-xs text-caption font-semibold text-pen-muted-default">Personal</p>
      <div class="px-step-sm py-step-xs"><TestAppearanceMenu embedded /></div>
      <button type="button" disabled :class="itemClass + ' opacity-60'" title="Profile is not integrated"><TestNavigationIcon name="profile" /><span class="flex-1">Profile</span><span class="text-caption">Planned</span></button>
      <button type="button" disabled :class="itemClass + ' opacity-60'" title="Personal settings are not integrated"><TestNavigationIcon name="settings" /><span class="flex-1">Settings</span><span class="text-caption">Planned</span></button>
      <div class="border-t border-edge-base-default pt-step-xs">
        <p class="px-step-sm text-caption font-semibold text-pen-muted-default">Installation &amp; test facilities</p>
        <button type="button" :class="itemClass" :aria-expanded="capabilitiesOpen" :aria-controls="capabilitiesOpen ? capabilitiesId : undefined" @click="capabilitiesOpen = !capabilitiesOpen">
          <img src="/capabilities-logo.svg" alt="" class="size-6 shrink-0" /><span class="flex-1 font-medium">Capabilities</span><span aria-hidden="true">{{ capabilitiesOpen ? '▾' : '›' }}</span>
        </button>
        <nav v-if="capabilitiesOpen" :id="capabilitiesId" aria-label="Capability navigation" class="space-y-step-2xs pl-step-sm">
          <NuxtLink to="/capabilities" :class="itemClass" @click="close()"><img src="/capabilities-logo.svg" alt="" class="size-6 shrink-0" />Capability directory</NuxtLink>
          <NuxtLink v-for="capability in capabilities" :key="capability.path" :to="{ path: capability.path, query: capability.query }" :class="itemClass" @click="close()"><img :src="capability.logo" alt="" class="size-6 shrink-0 rounded-control object-contain" />{{ capability.name }}</NuxtLink>
        </nav>
      </div>
      <div class="border-t border-edge-base-default px-step-sm pt-step-sm">
        <p class="mb-step-xs text-caption font-semibold text-pen-muted-default">Test environments</p>
        <TestDomainNavigation />
      </div>
      <div class="border-t border-edge-base-default pt-step-xs">
        <NuxtLink v-if="!actor" to="/sign-in" :class="itemClass" @click="close()">Sign in</NuxtLink>
        <template v-else>
          <NuxtLink to="/sign-in" :class="itemClass" @click="close()">Switch test identity</NuxtLink>
          <button type="button" :class="itemClass" :disabled="signingOut" @click="signOut">{{ signingOut ? 'Signing out…' : 'Sign out' }}</button>
        </template>
        <p v-if="signOutError" role="alert" class="px-step-sm text-caption text-pen-error-default">Sign-out failed. Try again.</p>
      </div>
    </section>
  </div>
</template>

<style>
.test-account-panel{position:absolute;z-index:50;width:min(20rem,calc(100vw - 2rem));max-height:min(75dvh,42rem);overflow-y:auto;overscroll-behavior:contain}
.test-account-panel--sidebar{bottom:calc(100% + .5rem);left:0}
.test-account-panel--header{right:0;top:calc(100% + .5rem)}
</style>
