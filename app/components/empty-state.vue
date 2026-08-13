<template>
  <section class="empty-state" :aria-label="label">
    <h2 class="empty-state__title">
      {{ title }}
    </h2>
    <p class="empty-state__text">
      {{ text }}
    </p>
    <slot />
  </section>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  title: string
  text: string
}>()
</script>

<style scoped lang="scss">
.empty-state {
  display: grid;
  min-height: 340px;
  place-items: center;
  justify-items: center;
  border: 1px dashed #b8c4d6;
  border-radius: 8px;
  padding: 48px 24px;
  text-align: center;
  background: #ffffff;
}

.empty-state__title {
  margin: 0;
  color: #101828;
  font-size: 1.5rem;
}

.empty-state__text {
  max-width: 420px;
  margin: 8px 0 22px;
  color: #667085;
}

@media (max-width: 640px) {
  .empty-state {
    min-height: 260px;
    padding: 36px 18px;
  }
}
</style>
