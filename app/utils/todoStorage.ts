import {
  STORAGE_SCHEMA_VERSION,
  type DraftStorageSchema,
  type Todo,
  type TodoDraft,
  type TodoItem,
  type TodosStorageSchema
} from '~/types/todo'

export const TODOS_STORAGE_KEY = 'todo-app:todos'
export const TODO_DRAFTS_STORAGE_KEY = 'todo-app:drafts'

const emptyTodosStorage = (): TodosStorageSchema => ({
  version: STORAGE_SCHEMA_VERSION,
  todos: []
})

const emptyDraftStorage = (): DraftStorageSchema => ({
  version: STORAGE_SCHEMA_VERSION,
  drafts: {}
})

export const loadTodosFromStorage = (storage: Storage): TodosStorageSchema => {
  const rawValue = storage.getItem(TODOS_STORAGE_KEY)

  if (rawValue === null) {
    return emptyTodosStorage()
  }

  try {
    const parsedValue: unknown = JSON.parse(rawValue)

    if (isTodosStorageSchema(parsedValue)) {
      return parsedValue
    }
  } catch {
    return emptyTodosStorage()
  }

  return emptyTodosStorage()
}

export const saveTodosToStorage = (
  storage: Storage,
  todos: Todo[]
): TodosStorageSchema => {
  const payload: TodosStorageSchema = {
    version: STORAGE_SCHEMA_VERSION,
    todos
  }

  storage.setItem(TODOS_STORAGE_KEY, JSON.stringify(payload))

  return payload
}

export const loadDraftsFromStorage = (storage: Storage): DraftStorageSchema => {
  const rawValue = storage.getItem(TODO_DRAFTS_STORAGE_KEY)

  if (rawValue === null) {
    return emptyDraftStorage()
  }

  try {
    const parsedValue: unknown = JSON.parse(rawValue)

    if (isDraftStorageSchema(parsedValue)) {
      return parsedValue
    }
  } catch {
    return emptyDraftStorage()
  }

  return emptyDraftStorage()
}

export const saveDraftToStorage = (
  storage: Storage,
  draft: TodoDraft
): DraftStorageSchema => {
  const currentDrafts = loadDraftsFromStorage(storage).drafts
  const payload: DraftStorageSchema = {
    version: STORAGE_SCHEMA_VERSION,
    drafts: {
      ...currentDrafts,
      [draft.todoId]: draft
    }
  }

  storage.setItem(TODO_DRAFTS_STORAGE_KEY, JSON.stringify(payload))

  return payload
}

export const removeDraftFromStorage = (
  storage: Storage,
  todoId: string
): DraftStorageSchema => {
  const currentDrafts = { ...loadDraftsFromStorage(storage).drafts }
  delete currentDrafts[todoId]

  const payload: DraftStorageSchema = {
    version: STORAGE_SCHEMA_VERSION,
    drafts: currentDrafts
  }

  storage.setItem(TODO_DRAFTS_STORAGE_KEY, JSON.stringify(payload))

  return payload
}

const isTodosStorageSchema = (value: unknown): value is TodosStorageSchema => {
  if (!isRecord(value)) {
    return false
  }

  return value.version === STORAGE_SCHEMA_VERSION && isTodoArray(value.todos)
}

const isDraftStorageSchema = (value: unknown): value is DraftStorageSchema => {
  if (!isRecord(value) || value.version !== STORAGE_SCHEMA_VERSION) {
    return false
  }

  if (!isRecord(value.drafts)) {
    return false
  }

  return Object.values(value.drafts).every(isTodoDraft)
}

const isTodoDraft = (value: unknown): value is TodoDraft => {
  return (
    isRecord(value) &&
    typeof value.todoId === 'string' &&
    isTodo(value.todo)
  )
}

const isTodoArray = (value: unknown): value is Todo[] => {
  return Array.isArray(value) && value.every(isTodo)
}

const isTodo = (value: unknown): value is Todo => {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    Array.isArray(value.items) &&
    value.items.every(isTodoItem)
  )
}

const isTodoItem = (value: unknown): value is TodoItem => {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.text === 'string' &&
    typeof value.completed === 'boolean'
  )
}

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
