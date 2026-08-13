<template>
  <div v-if="items.length > 0" class="todo-preview">
    <ul class="todo-preview__list" aria-label="Пункты Todo">
      <li
        v-for="item in visibleItems"
        :key="item.id"
        class="todo-preview__item"
        :class="{ 'todo-preview__item--completed': item.completed }"
      >
        <ui-app-checkbox
          class="todo-preview__checkbox"
          :checked="item.completed"
          disabled
          aria-hidden="true"
        />
        <span class="todo-preview__text">{{ item.text }}</span>
      </li>
    </ul>

    <p v-if="hiddenCount > 0" class="todo-preview__more">
      Ещё {{ hiddenCount }}
    </p>
  </div>

  <p v-else class="todo-preview__empty">
    Нет пунктов
  </p>
</template>

<script setup lang="ts">
import type { TodoItem } from '~/types/todo'

const props = withDefaults(
  defineProps<{
    items: TodoItem[]
    limit?: number
  }>(),
  {
    limit: 4
  }
)

const visibleItems = computed(() => props.items.slice(0, props.limit))
const hiddenCount = computed(() => Math.max(props.items.length - props.limit, 0))
</script>

<style scoped lang="scss">
.todo-preview__list {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.todo-preview__item {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  color: #344054;
}

.todo-preview__item--completed {
  color: #667085;

  .todo-preview__text {
    text-decoration: line-through;
  }
}

.todo-preview__checkbox {
  width: 18px;
  height: 18px;
  margin-top: 2px;
}

.todo-preview__text {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.todo-preview__more,
.todo-preview__empty {
  margin: 12px 0 0;
  color: #667085;
  font-size: 0.92rem;
}
</style>
