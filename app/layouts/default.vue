<template>
  <div class="test-shell bg-fill-floor-default text-pen-floor-default">
    <aside id="test-navigation" class="test-sidebar gap-step-md p-step-md border-edge-base-default bg-fill-base-default text-pen-base-default" :class="{ 'test-sidebar--collapsed': collapsed, 'test-sidebar--open': mobileOpen }" aria-label="Test application navigation">
      <div class="test-brand gap-step-xs">
        <NuxtLink to="/" aria-label="Nuxt Layers Test home" class="test-brand__title gap-step-xs" @click="mobileOpen = false">
          <TestBrand :show-name="!collapsed || mobileOpen" compact />
        </NuxtLink>
        <button class="test-icon-button rounded-control px-step-xs py-step-2xs test-sidebar__collapse border-edge-base-default bg-fill-base-default text-pen-base-default hover:border-edge-base-hover hover:bg-fill-base-hover hover:text-pen-base-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus" type="button" :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'" :aria-expanded="!collapsed" @click="collapsed = !collapsed">
          {{ collapsed ? '»' : '«' }}
        </button>
        <button class="test-icon-button rounded-control px-step-xs py-step-2xs test-sidebar__close border-edge-base-default bg-fill-base-default text-pen-base-default hover:border-edge-base-hover hover:bg-fill-base-hover hover:text-pen-base-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus" type="button" aria-label="Close navigation" @click="mobileOpen = false">×</button>
      </div>
      <nav class="test-nav gap-step-2xs" aria-label="Application navigation">
        <NuxtLink to="/admin" aria-label="Dashboard" title="Dashboard" class="test-nav__link gap-step-sm rounded-lg px-step-sm py-step-xs text-pen-base-default hover:bg-fill-base-hover hover:text-pen-base-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus" exact-active-class="test-nav__link--active bg-fill-base-selected text-pen-base-selected font-medium" @click="mobileOpen = false">
          <TestNavigationIcon name="dashboard" /><span v-if="!collapsed || mobileOpen">Dashboard</span>
        </NuxtLink>
        <p v-if="!collapsed || mobileOpen" class="px-step-sm pt-step-sm text-caption font-semibold text-pen-muted-default">Application</p>
        <button v-for="area in businessAreas" :key="area.name" type="button" disabled :aria-label="area.name + ' — planned'" :title="area.name + ' — not yet integrated'" class="test-nav__link gap-step-sm rounded-lg px-step-sm py-step-xs text-pen-muted-default opacity-70">
          <TestNavigationIcon :name="area.icon" /><span v-if="!collapsed || mobileOpen" class="flex-1">{{ area.name }}</span>
        </button>
      </nav>
      <div class="test-sidebar__footer space-y-step-sm">
        <p v-if="!collapsed || mobileOpen" class="text-caption text-pen-muted-default">Local capability testing only</p>
        <TestAccountMenu :collapsed="collapsed && !mobileOpen" />
      </div>
    </aside>
    <button v-if="mobileOpen" class="test-backdrop bg-fill-floor-default opacity-70" type="button" aria-label="Close navigation" @click="mobileOpen = false" />
    <div class="test-content">
      <header class="test-header gap-step-sm px-step-lg border-edge-base-default bg-fill-base-default text-pen-base-default">
        <button type="button" class="test-icon-button rounded-control px-step-xs py-step-2xs test-mobile-toggle border-edge-base-default bg-fill-base-default text-pen-base-default hover:border-edge-base-hover hover:bg-fill-base-hover hover:text-pen-base-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus" aria-label="Open navigation" aria-controls="test-navigation" :disabled="!navigationMounted" :aria-expanded="mobileOpen" @click="mobileOpen = true">☰</button>
        <NuxtLink to="/" aria-label="Nuxt Layers Test home" class="flex min-w-0 items-center gap-step-sm text-pen-base-default no-underline focus-visible:outline-focus focus-visible:outline-edge-base-focus">
          <TestBrand class="test-toolbar-brand" compact />
        </NuxtLink>
        <span class="ml-auto text-caption text-pen-muted-default">Administration workspace</span>
      </header>
      <main id="main-content" class="test-main p-step-md md:p-step-lg">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
const collapsed = ref(false)
const mobileOpen = ref(false)
const navigationMounted = ref(false)
onMounted(() => { navigationMounted.value = true })
const businessAreas = useTestBusinessAreas()
const route = useRoute()
watch(() => route.fullPath, () => { mobileOpen.value = false })
</script>

<style>
/* Only positioning and responsive shell mechanics live here; presentation uses public Theme Manager utilities. */
.test-shell{display:flex;min-height:100dvh}
.test-sidebar{position:sticky;top:0;display:flex;flex-direction:column;width:16rem;min-width:16rem;height:100dvh;box-sizing:border-box;border-right-width:1px;transition:width .2s,min-width .2s;z-index:20}
.test-sidebar--collapsed{width:4.5rem;min-width:4.5rem;padding-inline:.5rem}
.test-sidebar--collapsed .test-nav__link{justify-content:center;padding-inline:.25rem}
.test-sidebar--collapsed .test-account-menu>button{justify-content:center;padding-inline:.25rem}
.test-brand{display:flex;flex-shrink:0;align-items:center;justify-content:space-between;min-height:2.5rem}
.test-brand__title{display:flex;align-items:center;color:inherit;text-decoration:none;font-weight:700;white-space:nowrap}
.test-icon-button{border-width:1px;cursor:pointer}
.test-nav{display:grid;min-height:0;overflow-y:auto;padding-block:2px}
.test-nav__link{display:flex;width:100%;align-items:center;border:0;text-decoration:none;text-align:left;cursor:pointer;white-space:nowrap}
.test-nav__link:disabled{cursor:default}
.test-sidebar__footer{margin-top:auto;min-width:0;flex-shrink:0}
.test-content{flex:1;min-width:0}
.test-header{display:flex;align-items:center;flex-wrap:wrap;min-height:3.75rem;border-bottom-width:1px;font-weight:600}
.test-mobile-toggle,.test-sidebar__close{display:none}
.test-backdrop{display:none}
.test-toolbar-brand > span:last-child{display:none}
@media(min-width:640px){.test-toolbar-brand > span:last-child{display:inline}}
@media(max-width:700px){
  .test-sidebar{position:fixed;left:0;top:0;transform:translateX(-100%);visibility:hidden;transition:transform .2s;width:min(16rem,100vw);min-width:0}
  .test-sidebar--open{transform:translateX(0);visibility:visible}
  .test-sidebar--open .test-sidebar__collapse{display:none}
  .test-sidebar__close,.test-mobile-toggle{display:inline-flex}
  .test-backdrop{display:block;position:fixed;inset:0;border:0;z-index:10}
}
@media(prefers-reduced-motion:reduce){.test-sidebar{transition:none}}
</style>