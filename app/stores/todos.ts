import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Todo, TodoDraft } from '~/types/todo'
import { cloneValue } from '~/utils/clone'
import {
  TODOS_STORAGE_KEY,
  loadDraftsFromStorage,
  loadTodosFromStorage,
  removeDraftFromStorage,
  saveDraftToStorage,
  saveTodosToStorage
} from '~/utils/todoStorage'

export const useTodosStore = defineStore('todos', () => {
  const todos = ref<Todo[]>([])
  const isLoaded = ref(false)
  const syncStarted = ref(false)

  const allTodos = computed(() => cloneValue(todos.value))
  const todoCount = computed(() => todos.value.length)

  const load = (storage = getBrowserStorage()): Todo[] => {
    if (storage === null) {
      isLoaded.value = true
      todos.value = []
      return []
    }

    const payload = loadTodosFromStorage(storage)
    todos.value = cloneValue(payload.todos)
    isLoaded.value = true

    return cloneValue(todos.value)
  }

  const persist = (storage = getBrowserStorage()): void => {
    if (storage === null) {
      return
    }

    saveTodosToStorage(storage, cloneValue(todos.value))
  }

  const getById = (todoId: string): Todo | null => {
    const todo = todos.value.find((item) => item.id === todoId)

    return todo === undefined ? null : cloneValue(todo)
  }

  const hasTodo = (todoId: string): boolean => {
    return todos.value.some((todo) => todo.id === todoId)
  }

  const createTodo = (
    title = '',
    storage = getBrowserStorage(),
    id = createId()
  ): Todo => {
    const todo: Todo = {
      id,
      title,
      items: []
    }

    todos.value = [...todos.value, todo]
    persist(storage)

    return cloneValue(todo)
  }

  const updateTodo = (
    todo: Todo,
    storage = getBrowserStorage()
  ): Todo | null => {
    const index = todos.value.findIndex((item) => item.id === todo.id)

    if (index === -1) {
      return null
    }

    const nextTodos = [...todos.value]
    nextTodos[index] = cloneValue(todo)
    todos.value = nextTodos
    persist(storage)
    clearDraft(todo.id, storage)

    return cloneValue(todo)
  }

  const deleteTodo = (
    todoId: string,
    storage = getBrowserStorage()
  ): boolean => {
    const nextTodos = todos.value.filter((todo) => todo.id !== todoId)

    if (nextTodos.length === todos.value.length) {
      return false
    }

    todos.value = nextTodos
    persist(storage)
    clearDraft(todoId, storage)

    return true
  }

  const getDraft = (
    todoId: string,
    storage = getBrowserStorage()
  ): TodoDraft | null => {
    if (storage === null) {
      return null
    }

    const draft = loadDraftsFromStorage(storage).drafts[todoId]

    return draft === undefined ? null : cloneValue(draft)
  }

  const hasDraft = (
    todoId: string,
    storage = getBrowserStorage()
  ): boolean => {
    return getDraft(todoId, storage) !== null
  }

  const saveDraft = (
    todo: Todo,
    storage = getBrowserStorage(),
    todoId = todo.id
  ): TodoDraft | null => {
    if (storage === null) {
      return null
    }

    const draft: TodoDraft = {
      todoId,
      todo: cloneValue(todo)
    }

    saveDraftToStorage(storage, draft)

    return cloneValue(draft)
  }

  const clearDraft = (
    todoId: string,
    storage = getBrowserStorage()
  ): boolean => {
    if (storage === null) {
      return false
    }

    const hadDraft = loadDraftsFromStorage(storage).drafts[todoId] !== undefined
    removeDraftFromStorage(storage, todoId)

    return hadDraft
  }

  const replaceFromStorage = (storage = getBrowserStorage()): void => {
    if (storage === null) {
      todos.value = []
      return
    }

    todos.value = cloneValue(loadTodosFromStorage(storage).todos)
  }

  const startStorageSync = (): void => {
    if (syncStarted.value || typeof window === 'undefined') {
      return
    }

    window.addEventListener('storage', handleStorageEvent)
    syncStarted.value = true
  }

  const stopStorageSync = (): void => {
    if (!syncStarted.value || typeof window === 'undefined') {
      return
    }

    window.removeEventListener('storage', handleStorageEvent)
    syncStarted.value = false
  }

  const handleStorageEvent = (event: StorageEvent): void => {
    if (event.key !== TODOS_STORAGE_KEY) {
      return
    }

    replaceFromStorage()
  }

  return {
    todos,
    isLoaded,
    allTodos,
    todoCount,
    load,
    persist,
    getById,
    hasTodo,
    createTodo,
    updateTodo,
    deleteTodo,
    getDraft,
    hasDraft,
    saveDraft,
    clearDraft,
    replaceFromStorage,
    startStorageSync,
    stopStorageSync
  }
})

const getBrowserStorage = (): Storage | null => {
  if (typeof window === 'undefined') {
    return null
  }

  return window.localStorage
}

const createId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}
