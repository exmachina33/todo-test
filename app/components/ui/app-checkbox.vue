<template>
  <label class="todo-checkbox">
    <input
      v-bind="$attrs"
      class="todo-checkbox__input"
      type="checkbox"
      :checked="checked"
      :disabled="disabled"
      @change="handleChange"
    >
    <span class="todo-checkbox__box" aria-hidden="true" />
  </label>
</template>

<script setup lang="ts">
defineOptions({
  inheritAttrs: false
})

withDefaults(
  defineProps<{
    checked: boolean
    disabled?: boolean
  }>(),
  {
    disabled: false
  }
)

const emit = defineEmits<{
  change: [checked: boolean]
  'update:checked': [checked: boolean]
}>()

const handleChange = (event: Event): void => {
  const checked = (event.target as HTMLInputElement).checked

  emit('update:checked', checked)
  emit('change', checked)
}
</script>

<style scoped lang="scss">
.todo-checkbox {
  position: relative;
  display: inline-flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  caret-color: transparent;
  cursor: pointer;
  user-select: none;
}

.todo-checkbox__input {
  appearance: none;
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  margin: 0;
  caret-color: transparent;
  cursor: pointer;
  opacity: 0;
  user-select: none;

  &:disabled {
    cursor: not-allowed;
  }
}

.todo-checkbox:has(.todo-checkbox__input:disabled) {
  cursor: default;
}

.todo-checkbox__box {
  display: inline-flex;
  width: 22px;
  height: 22px;
  align-items: center;
  justify-content: center;
  border: 1px solid #98a2b3;
  border-radius: 6px;
  caret-color: transparent;
  background: #ffffff;
  pointer-events: none;
  user-select: none;
  transition:
    border-color 160ms ease,
    background-color 160ms ease;
}

.todo-checkbox__input:focus-visible + .todo-checkbox__box {
  outline: 3px solid #2f80ed;
  outline-offset: 3px;
}

.todo-checkbox__input:checked + .todo-checkbox__box {
  border-color: #21835b;
  background: #21835b;

  &::after {
    width: 10px;
    height: 6px;
    border-bottom: 2px solid #ffffff;
    border-left: 2px solid #ffffff;
    content: "";
    transform: rotate(-45deg) translate(1px, -1px);
  }
}

.todo-checkbox__input:disabled + .todo-checkbox__box {
  cursor: default;
}
</style>
