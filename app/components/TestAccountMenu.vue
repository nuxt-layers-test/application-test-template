<script setup lang="ts">
const props = withDefaults(defineProps<{ placement?: 'sidebar' | 'header'; collapsed?: boolean }>(), { placement: 'sidebar', collapsed: false })
const { data, status, error } = useTestLocalSession()
const configurationTarget = useTestConfigurationTarget()
const route = useRoute()
const open = ref(false)
const mounted = ref(false)
const sections = [
  { name: 'Personal', icon: 'profile' },
  { name: 'Appearance', icon: 'appearance' },
  { name: 'Monitoring', icon: 'monitoring' },
  { name: 'Settings', icon: 'settings' },
  { name: 'Test and Development', icon: 'development' },
] as const
type Section = typeof sections[number]['name']
const activeSection = ref<Section | null>('Personal')
function toggleSection(section: Section) { activeSection.value = activeSection.value === section ? null : section }
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panelId = useId()
const sectionId = useId()
const actor = computed(() => data.value?.actor ?? null)
const canManageConfiguration = computed(() => ['admin', 'alice', 'bob', 'outsider'].includes(actor.value ?? ''))
const label = computed(() => error.value ? 'Session unavailable' : status.value === 'pending' || status.value === 'idle' ? 'Checking session' : actor.value === 'admin' ? 'Installation administrator' : actor.value ?? 'Not signed in')
const signingOut = ref(false)
const signOutError = ref(false)
const itemClass = 'flex w-full min-w-0 items-center gap-step-sm rounded-lg px-step-sm py-step-xs text-left text-body text-pen-base-default no-underline hover:bg-fill-base-hover hover:text-pen-base-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus'
function close(restore = false) {
  open.value = false
  activeSection.value = 'Personal'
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
  mounted.value = true
})
onBeforeUnmount(() => {
  document.removeEventListener('click', outside)
  document.removeEventListener('keydown', keydown)
})
</script>

<template>
  <div ref="root" class="test-account-menu relative">
    <button ref="trigger" type="button" aria-label="Account and settings" :disabled="!mounted" :title="label" :aria-expanded="open" :aria-controls="open ? panelId : undefined" class="flex w-full items-center gap-step-sm rounded-lg p-step-sm text-left text-pen-base-default hover:bg-fill-base-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus" :class="open ? 'bg-fill-base-selected text-pen-base-selected' : 'bg-fill-base-default'" @click="toggle">
      <span class="flex size-8 shrink-0 items-center justify-center rounded-full border border-edge-base-default bg-fill-base-default text-caption font-semibold" aria-hidden="true">{{ actor ? actor.slice(0, 2).toUpperCase() : 'G' }}</span>
      <span v-if="!props.collapsed" class="min-w-0 flex-1"><span class="block truncate font-medium text-label">{{ label }}</span><span class="block text-caption text-pen-muted-default">{{ actor ? 'Local test identity' : 'Guest' }}</span></span>
      <span v-if="!props.collapsed" aria-hidden="true">{{ open ? '▾' : '›' }}</span>
    </button>
    <section v-if="open" :id="panelId" aria-label="Account and settings" class="test-account-panel space-y-step-xs rounded-panel border border-edge-base-default bg-fill-base-default p-step-sm text-pen-base-default shadow-lg" :class="props.placement === 'header' ? 'test-account-panel--header' : 'test-account-panel--sidebar'">
      <div class="border-b border-edge-base-default px-step-sm pb-step-sm">
        <p role="status" aria-label="Authentication status" class="font-semibold">{{ label }}</p>
        <p class="text-caption text-pen-muted-default">Local development · synthetic identities only</p>
      </div>
      <div v-for="(section, index) in sections" :key="section.name" class="space-y-step-2xs">
        <button type="button" :class="[itemClass, activeSection === section.name ? 'bg-fill-base-selected text-pen-base-selected' : '']" :aria-expanded="activeSection === section.name" :aria-controls="sectionId + '-' + index" @click="toggleSection(section.name)">
          <TestNavigationIcon :name="section.icon" /><span class="flex-1 font-medium">{{ section.name }}</span><TestNavigationIcon name="chevron" class="test-account-chevron" :class="{ 'test-account-chevron--open': activeSection === section.name }" />
        </button>
        <div v-show="activeSection === section.name" :id="sectionId + '-' + index" class="space-y-step-2xs pb-step-sm pl-step-sm">
          <template v-if="section.name === 'Personal'">
            <button type="button" disabled :class="itemClass + ' opacity-60'"><TestNavigationIcon name="profile" /><span class="flex-1">Profile</span><span class="text-caption">Planned</span></button>
            <button type="button" disabled :class="itemClass + ' opacity-60'"><TestNavigationIcon name="security" /><span class="flex-1">Identity and Security</span><span class="text-caption">Planned</span></button>
            <button type="button" disabled :class="itemClass + ' opacity-60'"><TestNavigationIcon name="accounts" /><span class="flex-1">Accounts</span><span class="text-caption">Planned</span></button>
            <NuxtLink v-if="!actor" to="/sign-in" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="sign-in" />Sign in</NuxtLink>
            <button v-else type="button" :class="itemClass" :disabled="signingOut" @click="signOut"><TestNavigationIcon name="sign-out" />{{ signingOut ? 'Signing out…' : 'Sign out' }}</button>
            <p v-if="signOutError" role="alert" class="px-step-sm text-caption text-pen-error-default">Sign-out failed. Try again.</p>
          </template>
          <template v-else-if="section.name === 'Appearance'">
            <div class="px-step-sm py-step-xs"><TestAppearanceMenu embedded /></div>
            <NuxtLink to="/theme-manager" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="appearance" />Theme Manager</NuxtLink>
            <button type="button" disabled :class="itemClass + ' opacity-60'"><TestNavigationIcon name="components" /><span class="flex-1">UI Components</span><span class="text-caption">Planned</span></button>
            <button type="button" disabled :class="itemClass + ' opacity-60'"><TestNavigationIcon name="page-builder" /><span class="flex-1">Page Builder</span><span class="text-caption">Planned</span></button>
          </template>
          <template v-else-if="section.name === 'Monitoring'">
            <NuxtLink v-if="actor === 'admin' && route.meta.layout !== 'public' && route.meta.layout !== 'portal'" to="/admin/infrastructure/temporal" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="temporal" />Infrastructure · Temporal</NuxtLink>
            <NuxtLink v-if="actor && actor !== 'outsider' && route.meta.layout !== 'public'" to="/message-queue" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="message-queue" />Message Queue</NuxtLink>
            <NuxtLink to="/clock" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="clock" />Clock</NuxtLink>
            <NuxtLink v-if="actor" to="/logging" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="logging" />Logging</NuxtLink>
            <NuxtLink v-if="actor && route.meta.layout !== 'public' && route.meta.layout !== 'portal'" to="/audit" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="audit" />Audit</NuxtLink>
            <button type="button" disabled :class="itemClass + ' opacity-60'"><TestNavigationIcon name="audit" /><span class="flex-1">Audit</span><span class="text-caption">Planned</span></button>
            <button type="button" disabled :class="itemClass + ' opacity-60'"><TestNavigationIcon name="observability" /><span class="flex-1">Observability</span><span class="text-caption">Planned</span></button>
          </template>
          <template v-else-if="section.name === 'Settings'">
            <NuxtLink v-if="canManageConfiguration" :to="{ path: '/configuration', query: configurationTarget }" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="configuration" />Configuration</NuxtLink>
            <p v-else class="px-step-sm py-step-xs text-caption text-pen-muted-default">Configuration management requires an authorised test identity.</p>
          </template>
          <template v-else>
            <NuxtLink v-if="!canManageConfiguration" :to="{ path: '/configuration', query: configurationTarget }" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="configuration" />Configuration access test</NuxtLink>
            <NuxtLink v-if="actor" to="/sign-in" :class="itemClass" exact-active-class="bg-fill-base-selected text-pen-base-selected font-medium" @click="close()"><TestNavigationIcon name="switch" />Switch test identity</NuxtLink>
            <div class="px-step-sm py-step-xs"><p class="mb-step-xs text-caption text-pen-muted-default">Test environments</p><TestDomainNavigation /></div>
          </template>
        </div>
      </div>
    </section>
  </div>
</template>

<style>
.test-account-panel{position:absolute;z-index:50;width:min(20rem,calc(100vw - 2rem));max-height:min(75dvh,42rem);overflow-y:auto;overscroll-behavior:contain}
.test-account-panel--sidebar{bottom:calc(100% + .5rem);left:0}
.test-account-panel--header{right:0;top:calc(100% + .5rem)}
.test-account-chevron{width:16px;height:16px;transition:transform .15s}
.test-account-chevron--open{transform:rotate(90deg)}
@media(prefers-reduced-motion:reduce){.test-account-chevron{transition:none}}
</style>
