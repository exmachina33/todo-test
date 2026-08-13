<template>
  <li class="todo-item-editor" :class="{ 'todo-item-editor--completed': item.completed }">
    <ui-app-checkbox
      :checked="item.completed"
      :aria-label="`Отметить «${item.text || 'пункт'}»`"
      @change="emit('toggle', item.id, $event)"
    />

    <ui-app-input
      :value="item.text"
      :completed="item.completed"
      placeholder="Текст пункта"
      @focus="emit('focusText', item.id, item.text)"
      @input="emit('updateText', item.id, $event)"
      @blur="emit('blurText')"
    />

    <ui-app-button
      class="icon-button"
      :aria-label="`Удалить пункт «${item.text || 'без текста'}»`"
      title="Удалить пункт"
      @click="emit('delete', item)"
    >
      <span aria-hidden="true">×</span>
    </ui-app-button>
  </li>
</template>

<script setup lang="ts">
import type { TodoItem } from '~/types/todo'

defineProps<{
  item: TodoItem
}>()

const emit = defineEmits<{
  toggle: [itemId: string, completed: boolean]
  focusText: [itemId: string, text: string]
  updateText: [itemId: string, text: string]
  blurText: []
  delete: [item: TodoItem]
}>()
</script>

<style scoped lang="scss">
.todo-item-editor {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) 36px;
  gap: 10px;
  align-items: center;
}

.icon-button {
  display: inline-flex;
  min-width: 36px;
  min-height: 36px;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border: 1px solid #c8d1df;
  border-radius: 8px;
  cursor: pointer;
  color: #b42318;
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1;
  padding: 0;
  background: #ffffff;
  transition:
    border-color 160ms ease,
    background-color 160ms ease;

  &:hover {
    border-color: #fecdca;
    background: #fff3f2;
  }
}

@media (max-width: 520px) {
  .todo-item-editor {
    grid-template-columns: 28px minmax(0, 1fr) 36px;
    gap: 8px;
  }
}
</style>
