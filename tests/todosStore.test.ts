import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTodosStore } from '../app/stores/todos'
import {
  TODO_DRAFTS_STORAGE_KEY,
  TODOS_STORAGE_KEY
} from '../app/utils/todoStorage'
import { STORAGE_SCHEMA_VERSION, type Todo } from '../app/types/todo'
import { NEW_TODO_DRAFT_ID } from '../app/types/todo'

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

describe('useTodosStore', () => {
  let storage: Storage

  const todo: Todo = {
    id: 'todo-1',
    title: 'Project tasks',
    items: [
      {
        id: 'item-1',
        text: 'Set up store',
        completed: false
      }
    ]
  }

  beforeEach(() => {
    setActivePinia(createPinia())
    storage = createStorageMock()
  })

  it('loads todos from storage', () => {
    storage.setItem(
      TODOS_STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_SCHEMA_VERSION,
        todos: [todo]
      })
    )

    const store = useTodosStore()

    expect(store.load(storage)).toEqual([todo])
    expect(store.isLoaded).toBe(true)
    expect(store.todoCount).toBe(1)
  })

  it('creates and persists a todo', () => {
    const store = useTodosStore()

    const createdTodo = store.createTodo('New todo', storage, 'todo-2')

    expect(createdTodo).toEqual({
      id: 'todo-2',
      title: 'New todo',
      items: []
    })
    expect(JSON.parse(storage.getItem(TODOS_STORAGE_KEY) ?? '')).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      todos: [createdTodo]
    })
  })

  it('updates and persists an existing todo', () => {
    const store = useTodosStore()
    store.load(storage)
    store.createTodo('Old title', storage, 'todo-1')

    const updatedTodo: Todo = {
      id: 'todo-1',
      title: 'Updated title',
      items: []
    }

    expect(store.updateTodo(updatedTodo, storage)).toEqual(updatedTodo)
    expect(store.getById('todo-1')).toEqual(updatedTodo)
  })

  it('does not expose mutable todo state through getters', () => {
    const store = useTodosStore()
    store.createTodo('Stored title', storage, 'todo-1')

    const todoFromGetter = store.getById('todo-1')
    const todosFromComputed = store.allTodos

    todoFromGetter!.title = 'Changed through getter'
    todosFromComputed[0]!.title = 'Changed through computed'

    expect(store.getById('todo-1')).toEqual({
      id: 'todo-1',
      title: 'Stored title',
      items: []
    })
  })

  it('returns null when updating a missing todo', () => {
    const store = useTodosStore()

    expect(store.updateTodo(todo, storage)).toBeNull()
  })

  it('deletes and persists an existing todo', () => {
    const store = useTodosStore()
    store.createTodo('To remove', storage, 'todo-1')

    expect(store.deleteTodo('todo-1', storage)).toBe(true)
    expect(store.hasTodo('todo-1')).toBe(false)
    expect(JSON.parse(storage.getItem(TODOS_STORAGE_KEY) ?? '')).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      todos: []
    })
  })

  it('replaces state from storage for external changes', () => {
    const store = useTodosStore()
    store.createTodo('Local todo', storage, 'todo-local')
    storage.setItem(
      TODOS_STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_SCHEMA_VERSION,
        todos: [todo]
      })
    )

    store.replaceFromStorage(storage)

    expect(store.allTodos).toEqual([todo])
  })

  it('saves and reads an edit draft without changing persisted todos', () => {
    const store = useTodosStore()
    store.createTodo('Stored title', storage, 'todo-1')

    const draftTodo: Todo = {
      id: 'todo-1',
      title: 'Draft title',
      items: [
        {
          id: 'item-1',
          text: 'Draft item',
          completed: true
        }
      ]
    }

    expect(store.saveDraft(draftTodo, storage)).toEqual({
      todoId: 'todo-1',
      todo: draftTodo
    })
    expect(store.getDraft('todo-1', storage)).toEqual({
      todoId: 'todo-1',
      todo: draftTodo
    })
    expect(store.getById('todo-1')).toEqual({
      id: 'todo-1',
      title: 'Stored title',
      items: []
    })
  })

  it('can save a new todo draft under a stable draft key', () => {
    const store = useTodosStore()

    expect(store.saveDraft(todo, storage, NEW_TODO_DRAFT_ID)).toEqual({
      todoId: NEW_TODO_DRAFT_ID,
      todo
    })
    expect(store.getDraft(NEW_TODO_DRAFT_ID, storage)).toEqual({
      todoId: NEW_TODO_DRAFT_ID,
      todo
    })
  })

  it('clears a draft explicitly', () => {
    const store = useTodosStore()
    store.saveDraft(todo, storage)

    expect(store.hasDraft(todo.id, storage)).toBe(true)
    expect(store.clearDraft(todo.id, storage)).toBe(true)
    expect(store.getDraft(todo.id, storage)).toBeNull()
    expect(JSON.parse(storage.getItem(TODO_DRAFTS_STORAGE_KEY) ?? '')).toEqual({
      version: STORAGE_SCHEMA_VERSION,
      drafts: {}
    })
  })

  it('clears a draft after saving todo changes', () => {
    const store = useTodosStore()
    store.createTodo('Stored title', storage, 'todo-1')
    store.saveDraft(todo, storage)

    expect(store.updateTodo(todo, storage)).toEqual(todo)
    expect(store.getDraft(todo.id, storage)).toBeNull()
  })

  it('clears a draft after deleting a todo', () => {
    const store = useTodosStore()
    store.createTodo('Stored title', storage, 'todo-1')
    store.saveDraft(todo, storage)

    expect(store.deleteTodo(todo.id, storage)).toBe(true)
    expect(store.getDraft(todo.id, storage)).toBeNull()
  })
})
