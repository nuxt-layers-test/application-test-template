<template>
  <header class="flex flex-wrap items-center justify-between gap-step-md border-b border-edge-base-default bg-fill-base-default px-step-lg py-step-md">
    <NuxtLink to="/" aria-label="Nuxt Layers Test home" class="flex min-w-0 items-center gap-step-sm font-semibold text-pen-base-default no-underline focus-visible:outline-focus focus-visible:outline-edge-base-focus">
      <TestBrand />
    </NuxtLink>
    <TestDomainNavigation />
    <div class="flex flex-wrap items-center gap-step-sm">
      <TestAppearanceMenu />
      <div class="flex items-center gap-step-xs rounded-control border border-edge-base-default bg-fill-base-default px-step-sm py-step-xs text-caption text-pen-muted-default" role="status" aria-label="Authentication status">
        <span class="size-2 rounded-full bg-fill-muted-default" aria-hidden="true"></span>
        Not signed in
      </div>
    </div>
  </header>
</template>
