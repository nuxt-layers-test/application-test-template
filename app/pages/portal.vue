<template>
  <section aria-labelledby="portal-title">
    <h1 id="portal-title" class="text-title font-bold text-pen-floor-default">User portal</h1>
    <p class="mt-step-xs text-body text-pen-muted-default">This workspace is reserved for the signed-in user experience. The local test identity is synthetic; real IAM and personal content are not yet connected.</p>
  </section>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'portal' })
useHead({ title: 'User portal' })
</script>
