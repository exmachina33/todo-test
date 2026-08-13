import { describe, expect, it } from 'vitest'
import { type Todo } from '../app/types/todo'
import {
  DEFAULT_TODO_ITEM_TEXT,
  DEFAULT_TODO_TITLE,
  areTodosEqual,
  normalizeTodo
} from '../app/utils/todoRules'

describe('todoRules', () => {
  it('normalizes an empty title and empty item text', () => {
    const todo: Todo = {
      id: 'todo-1',
      title: '   ',
      items: [
        {
          id: 'item-1',
          text: '   ',
          completed: false
        }
      ]
    }

    expect(normalizeTodo(todo)).toEqual({
      id: 'todo-1',
      title: DEFAULT_TODO_TITLE,
      items: [
        {
          id: 'item-1',
          text: DEFAULT_TODO_ITEM_TEXT,
          completed: false
        }
      ]
    })
  })

  it('trims meaningful title and item text', () => {
    const todo: Todo = {
      id: 'todo-1',
      title: '  Work  ',
      items: [
        {
          id: 'item-1',
          text: '  Review  ',
          completed: true
        }
      ]
    }

    expect(normalizeTodo(todo)).toEqual({
      id: 'todo-1',
      title: 'Work',
      items: [
        {
          id: 'item-1',
          text: 'Review',
          completed: true
        }
      ]
    })
  })

  it('compares todos by saved shape', () => {
    const todo: Todo = {
      id: 'todo-1',
      title: 'Work',
      items: []
    }

    expect(areTodosEqual(todo, { ...todo })).toBe(true)
    expect(areTodosEqual(todo, { ...todo, title: 'Home' })).toBe(false)
  })
})
