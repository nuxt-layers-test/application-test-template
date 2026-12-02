<template>
  <header class="flex flex-wrap items-center justify-between gap-step-md border-b border-edge-base-default bg-fill-base-default px-step-lg py-step-md">
    <NuxtLink to="/" aria-label="Nuxt Layers Test home" class="flex min-w-0 items-center gap-step-sm font-semibold text-pen-base-default no-underline focus-visible:outline-focus focus-visible:outline-edge-base-focus">
      <TestBrand />
    </NuxtLink>
    <TestDomainNavigation />
    <div class="flex flex-wrap items-center gap-step-sm">
      <TestAppearanceMenu />
      <TestLocalSession />
    </div>
  </header>
</template>
