import {
  HISTORY_LIMIT,
  type EditHistory,
  type HistoryPatch,
  type Todo,
  type TodoItem
} from '~/types/todo'
import { cloneValue } from '~/utils/clone'

export interface HistoryResult {
  todo: Todo
  history: EditHistory
}

export const createEditHistory = (): EditHistory => ({
  undoStack: [],
  redoStack: [],
  limit: HISTORY_LIMIT
})

export const resetHistory = (): EditHistory => createEditHistory()

export const recordChange = (
  history: EditHistory,
  patch: HistoryPatch
): EditHistory => {
  const undoStack = [...history.undoStack, cloneValue(patch)].slice(-history.limit)

  return {
    ...history,
    undoStack,
    redoStack: []
  }
}

export const undo = (todo: Todo, history: EditHistory): HistoryResult => {
  const patch = history.undoStack.at(-1)

  if (patch === undefined) {
    return {
      todo: cloneValue(todo),
      history: cloneValue(history)
    }
  }

  return {
    todo: applyPatchBackward(todo, patch),
    history: {
      ...history,
      undoStack: history.undoStack.slice(0, -1),
      redoStack: [...history.redoStack, cloneValue(patch)]
    }
  }
}

export const redo = (todo: Todo, history: EditHistory): HistoryResult => {
  const patch = history.redoStack.at(-1)

  if (patch === undefined) {
    return {
      todo: cloneValue(todo),
      history: cloneValue(history)
    }
  }

  return {
    todo: applyPatchForward(todo, patch),
    history: {
      ...history,
      undoStack: [...history.undoStack, cloneValue(patch)].slice(-history.limit),
      redoStack: history.redoStack.slice(0, -1)
    }
  }
}

export const applyPatchForward = (todo: Todo, patch: HistoryPatch): Todo => {
  switch (patch.type) {
    case 'title:update':
      return {
        ...cloneValue(todo),
        title: patch.after
      }

    case 'todo-item:text:update':
      return updateItem(todo, patch.itemId, (item) => ({
        ...item,
        text: patch.after
      }))

    case 'todo-item:completed:update':
      return updateItem(todo, patch.itemId, (item) => ({
        ...item,
        completed: patch.after
      }))

    case 'todo-item:add':
      return insertItem(todo, patch.item, patch.index)

    case 'todo-item:remove':
      return removeItem(todo, patch.item.id)
  }
}

export const applyPatchBackward = (todo: Todo, patch: HistoryPatch): Todo => {
  switch (patch.type) {
    case 'title:update':
      return {
        ...cloneValue(todo),
        title: patch.before
      }

    case 'todo-item:text:update':
      return updateItem(todo, patch.itemId, (item) => ({
        ...item,
        text: patch.before
      }))

    case 'todo-item:completed:update':
      return updateItem(todo, patch.itemId, (item) => ({
        ...item,
        completed: patch.before
      }))

    case 'todo-item:add':
      return removeItem(todo, patch.item.id)

    case 'todo-item:remove':
      return insertItem(todo, patch.item, patch.index)
  }
}

const updateItem = (
  todo: Todo,
  itemId: string,
  update: (item: TodoItem) => TodoItem
): Todo => {
  return {
    ...cloneValue(todo),
    items: todo.items.map((item) =>
      item.id === itemId ? update(cloneValue(item)) : cloneValue(item)
    )
  }
}

const insertItem = (todo: Todo, item: TodoItem, index: number): Todo => {
  const items = cloneValue(todo.items)
  const safeIndex = Math.max(0, Math.min(index, items.length))
  items.splice(safeIndex, 0, cloneValue(item))

  return {
    ...cloneValue(todo),
    items
  }
}

const removeItem = (todo: Todo, itemId: string): Todo => {
  return {
    ...cloneValue(todo),
    items: todo.items.filter((item) => item.id !== itemId).map(cloneValue)
  }
}
