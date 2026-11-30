<template>
  <section class="space-y-step-md" aria-labelledby="home-title">
    <p class="text-label text-pen-muted-default">Application Test Template</p>
    <h1 id="home-title" class="text-title font-bold text-pen-floor-default">Nuxt Layers capability testing</h1>
    <p class="max-w-2xl text-body text-pen-muted-default">A shared foundation for independently testing Nuxt capability layers. The user portal and administration workspace are separate application environments.</p>
    <NuxtLink to="/portal" class="inline-block rounded-control border border-edge-primary-default bg-fill-primary-default px-step-md py-step-sm font-semibold text-pen-primary-default no-underline hover:border-edge-primary-hover hover:bg-fill-primary-hover hover:text-pen-primary-hover focus-visible:outline-focus focus-visible:outline-edge-primary-focus">Open user portal</NuxtLink>
  </section>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'public' })
</script>
