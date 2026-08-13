<template>
  <main class="home-page">
    <header class="home-page__header">
      <div>
        <p class="home-page__eyebrow">
          Todo notes
        </p>
        <h1 class="home-page__title">
          Заметки
        </h1>
        <p class="home-page__summary" aria-live="polite">
          {{ todoSummary }}
        </p>
      </div>

      <ui-app-button title="Новая заметка" to="/todos/new" />
    </header>

    <section v-if="todos.length > 0" class="todo-grid" aria-label="Список заметок">
      <todo-card
        v-for="todo in todos"
        :key="todo.id"
        :todo="todo"
        @delete="requestDelete"
      />
    </section>

    <empty-state
      v-else
      label="Пустой список"
      title="Заметок пока нет"
      text="Создайте первую заметку и добавьте в неё пункты Todo."
    >
      <ui-app-button title="Создать заметку" to="/todos/new" />
    </empty-state>

    <confirm-modal
      :open="todoToDelete !== null"
      title="Удалить заметку"
      :message="`Заметка «${todoToDelete?.title || 'Без названия'}» будет удалена.`"
      confirm-label="Удалить"
      cancel-label="Оставить"
      danger
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </main>
</template>

<script setup lang="ts">
import type { Todo } from '~/types/todo'

const todosStore = useTodosStore()
const todoToDelete = ref<Todo | null>(null)

const todos = computed(() => todosStore.allTodos)
const todoSummary = computed(() => {
  if (todos.value.length === 0) {
    return 'Нет сохранённых заметок'
  }

  return `${todos.value.length} сохранено`
})

onMounted(() => {
  todosStore.load()
  todosStore.startStorageSync()
})

onBeforeUnmount(() => {
  todosStore.stopStorageSync()
})

const requestDelete = (todo: Todo): void => {
  todoToDelete.value = todo
}

const cancelDelete = (): void => {
  todoToDelete.value = null
}

const confirmDelete = (): void => {
  if (todoToDelete.value === null) {
    return
  }

  todosStore.deleteTodo(todoToDelete.value.id)
  todoToDelete.value = null
}
</script>

<style scoped lang="scss">
.home-page {
  width: min(1120px, calc(100% - 32px));
  margin: 0 auto;
  padding: 48px 0;
}

.home-page__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 28px;
}

.home-page__eyebrow {
  margin: 0 0 6px;
  color: #667085;
  font-size: 0.82rem;
  font-weight: 800;
  letter-spacing: 0;
  text-transform: uppercase;
}

.home-page__title {
  margin: 0;
  color: #101828;
  font-size: clamp(2rem, 5vw, 3.25rem);
  line-height: 1.05;
  letter-spacing: 0;
}

.home-page__summary {
  margin: 10px 0 0;
  color: #667085;
}

.todo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: 16px;
}

@media (max-width: 640px) {
  .home-page {
    width: min(100% - 24px, 1120px);
    padding: 28px 0;
  }

  .home-page__header {
    align-items: stretch;
    flex-direction: column;
  }

  .home-page__header .button {
    width: 100%;
  }
}
</style>
