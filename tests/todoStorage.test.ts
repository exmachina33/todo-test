import { beforeEach, describe, expect, it } from 'vitest'
import {
  TODO_DRAFTS_STORAGE_KEY,
  TODOS_STORAGE_KEY,
  loadDraftsFromStorage,
  loadTodosFromStorage,
  removeDraftFromStorage,
  saveDraftToStorage,
  saveTodosToStorage
} from '../app/utils/todoStorage'
import { STORAGE_SCHEMA_VERSION, type Todo } from '../app/types/todo'

const createStorageMock = (): Storage => {
  let values: Record<string, string> = {}

  return {
    get length() {
      return Object.keys(values).length
    },
    clear: () => {
      values = {}
    },
    getItem: (key: string) => values[key] ?? null,
    key: (index: number) => Object.keys(values)[index] ?? null,
    removeItem: (key: string) => {
      delete values[key]
    },
    setItem: (key: string, value: string) => {
      values[key] = value
    }
  }
}

describe('todoStorage', () => {
  let storage: Storage

  const todo: Todo = {
    id: 'todo-1',
    title: 'Groceries',
    items: [
      {
        id: 'item-1',
        text: 'Milk',
        completed: false
      }
    ]
  }

  beforeEach(() => {
    storage = createStorageMock()
  })

  it('returns an empty versioned todo schema when storage is empty', () => {
    expect(loadTodosFromStorage(storage)).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      todos: []
    })
  })

  it('saves todos as a versioned schema', () => {
    const payload = saveTodosToStorage(storage, [todo])

    expect(payload).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      todos: [todo]
    })
    expect(JSON.parse(storage.getItem(TODOS_STORAGE_KEY) ?? '')).toEqual(payload)
  })

  it('ignores malformed todo storage data', () => {
    storage.setItem(TODOS_STORAGE_KEY, '{')

    expect(loadTodosFromStorage(storage)).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      todos: []
    })
  })

  it('ignores todo storage data with an unsupported version', () => {
    storage.setItem(
      TODOS_STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_SCHEMA_VERSION + 1,
        todos: [todo]
      })
    )

    expect(loadTodosFromStorage(storage)).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      todos: []
    })
  })

  it('saves and removes drafts as a versioned schema', () => {
    const draft = {
      todoId: todo.id,
      todo
    }

    expect(saveDraftToStorage(storage, draft)).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      drafts: {
        [todo.id]: draft
      }
    })

    expect(loadDraftsFromStorage(storage).drafts[todo.id]).toEqual(draft)

    expect(removeDraftFromStorage(storage, todo.id)).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      drafts: {}
    })
    expect(JSON.parse(storage.getItem(TODO_DRAFTS_STORAGE_KEY) ?? '')).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      drafts: {}
    })
  })

  it('ignores draft storage data with an unsupported version', () => {
    storage.setItem(
      TODO_DRAFTS_STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_SCHEMA_VERSION + 1,
        drafts: {
          [todo.id]: {
            todoId: todo.id,
            todo
          }
        }
      })
    )

    expect(loadDraftsFromStorage(storage)).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      drafts: {}
    })
  })
})
