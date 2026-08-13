export const STORAGE_SCHEMA_VERSION = 1
export const HISTORY_LIMIT = 50
export const NEW_TODO_DRAFT_ID = 'new'

export interface TodoItem {
  id: string
  text: string
  completed: boolean
}

export interface Todo {
  id: string
  title: string
  items: TodoItem[]
}

export interface TodosStorageSchema {
  version: typeof STORAGE_SCHEMA_VERSION
  todos: Todo[]
}

export interface TodoDraft {
  todoId: string
  todo: Todo
}

export interface DraftStorageSchema {
  version: typeof STORAGE_SCHEMA_VERSION
  drafts: Record<string, TodoDraft>
}

export interface TitleUpdatePatch {
  type: 'title:update'
  before: string
  after: string
}

export interface TodoItemTextUpdatePatch {
  type: 'todo-item:text:update'
  itemId: string
  before: string
  after: string
}

export interface TodoItemCompletedUpdatePatch {
  type: 'todo-item:completed:update'
  itemId: string
  before: boolean
  after: boolean
}

export interface TodoItemAddPatch {
  type: 'todo-item:add'
  item: TodoItem
  index: number
}

export interface TodoItemRemovePatch {
  type: 'todo-item:remove'
  item: TodoItem
  index: number
}

export type HistoryPatch =
  | TitleUpdatePatch
  | TodoItemTextUpdatePatch
  | TodoItemCompletedUpdatePatch
  | TodoItemAddPatch
  | TodoItemRemovePatch

export interface EditHistory {
  undoStack: HistoryPatch[]
  redoStack: HistoryPatch[]
  limit: typeof HISTORY_LIMIT
}
