<template>
  <article class="todo-card">
    <div class="todo-card__body">
      <h2 class="todo-card__title">
        {{ todo.title || 'Без названия' }}
      </h2>

      <p class="todo-card__meta">
        {{ completedCount }} из {{ todo.items.length }} выполнено
      </p>

      <todo-preview-list :items="todo.items" />
    </div>

    <div class="todo-card__actions" aria-label="Действия Todo">
      <ui-app-button variant="secondary" title="Изменить" :to="`/todos/${todo.id}`" />
      <ui-app-button variant="danger" title="Удалить" @click="emit('delete', todo)" />
    </div>
  </article>
</template>

<script setup lang="ts">
import type { Todo } from '~/types/todo'

const props = defineProps<{
  todo: Todo
}>()

const emit = defineEmits<{
  delete: [todo: Todo]
}>()

const completedCount = computed(() => {
  return props.todo.items.filter((item) => item.completed).length
})
</script>

<style scoped lang="scss">
.todo-card {
  display: flex;
  min-height: 220px;
  flex-direction: column;
  justify-content: space-between;
  border: 1px solid #dde4ee;
  border-radius: 8px;
  padding: 18px;
  background: #ffffff;
  box-shadow: 0 10px 28px rgb(16 24 40 / 8%);
}

.todo-card__body {
  min-width: 0;
}

.todo-card__title {
  display: -webkit-box;
  overflow: hidden;
  margin: 0 0 8px;
  color: #101828;
  font-size: 1.15rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.todo-card__meta {
  margin: 0 0 14px;
  color: #667085;
  font-size: 0.9rem;
}

.todo-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

@media (max-width: 640px) {
  .todo-card {
    min-height: 0;
  }

  .todo-card__actions {
    flex-direction: column-reverse;
  }

  .todo-card__actions .button {
    width: 100%;
  }
}
</style>
