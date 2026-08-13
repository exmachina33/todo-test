<template>
  <input
    v-bind="$attrs"
    class="input"
    :class="{ 'input--completed': completed }"
    :type="type"
    :value="value"
    @input="handleInput"
  >
</template>

<script setup lang="ts">
defineOptions({
  inheritAttrs: false
})

withDefaults(
  defineProps<{
    value: string
    type?: 'text'
    completed?: boolean
  }>(),
  {
    type: 'text',
    completed: false
  }
)

const emit = defineEmits<{
  input: [value: string]
  'update:value': [value: string]
}>()

const handleInput = (event: Event): void => {
  const value = (event.target as HTMLInputElement).value

  emit('update:value', value)
  emit('input', value)
}
</script>

<style scoped lang="scss">
.input {
  width: 100%;
  min-height: 42px;
  border: 1px solid #c8d1df;
  border-radius: 8px;
  padding: 9px 11px;
  color: #101828;
  background: #ffffff;
  transition:
    border-color 160ms ease,
    color 160ms ease,
    background-color 160ms ease;

  &:focus {
    border-color: #2f80ed;
    outline: 3px solid rgb(47 128 237 / 18%);
  }
}

.input--completed {
  color: #667085;
  text-decoration: line-through;
  background: #f8fafc;
}
</style>
