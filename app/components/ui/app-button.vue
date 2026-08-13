<template>
  <NuxtLink
    v-if="to !== undefined"
    v-bind="$attrs"
    :to="to"
    class="button"
    :class="buttonClass"
  >
    <slot>{{ title }}</slot>
  </NuxtLink>

  <button
    v-else
    ref="buttonRef"
    v-bind="$attrs"
    class="button"
    :class="buttonClass"
    :type="type"
    :disabled="disabled"
  >
    <slot>{{ title }}</slot>
  </button>
</template>

<script setup lang="ts">
defineOptions({
  inheritAttrs: false
})

const props = withDefaults(
  defineProps<{
    title?: string
    variant?: 'primary' | 'secondary' | 'danger'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    to?: string
  }>(),
  {
    title: '',
    variant: 'primary',
    type: 'button',
    disabled: false,
    to: undefined
  }
)

const buttonRef = ref<HTMLButtonElement | null>(null)
const buttonClass = computed(() => `button--${props.variant}`)

const focus = (): void => {
  buttonRef.value?.focus()
}

defineExpose({
  focus
})
</script>

<style scoped lang="scss">
.button {
  display: inline-flex;
  min-width: 0;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid transparent;
  border-radius: 8px;
  padding: 9px 14px;
  cursor: pointer;
  font-weight: 700;
  color: #ffffff;
  background: #1f6feb;
  overflow-wrap: anywhere;
  text-align: center;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    transform 160ms ease;

  &:hover {
    background: #185abc;
  }

  &:active {
    transform: translateY(1px);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
    transform: none;
  }
}

.button--primary {
  background: #1f6feb;
}

.button--secondary {
  border-color: #c8d1df;
  color: #1d2433;
  background: #ffffff;

  &:hover {
    border-color: #8ea0b8;
    background: #f4f7fb;
  }
}

.button--danger {
  background: #d92d20;

  &:hover {
    background: #b42318;
  }
}
</style>
