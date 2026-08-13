import type { Todo } from '~/types/todo'

export const DEFAULT_TODO_TITLE = 'Без названия'
export const DEFAULT_TODO_ITEM_TEXT = 'Без текста'

export const normalizeTodo = (todo: Todo): Todo => ({
  ...todo,
  title: todo.title.trim() || DEFAULT_TODO_TITLE,
  items: todo.items.map((item) => ({
    ...item,
    text: item.text.trim() || DEFAULT_TODO_ITEM_TEXT
  }))
})

export const areTodosEqual = (firstTodo: Todo, secondTodo: Todo): boolean => {
  return JSON.stringify(firstTodo) === JSON.stringify(secondTodo)
}
