import { describe, expect, it } from 'vitest'
import { HISTORY_LIMIT, type EditHistory, type Todo } from '../app/types/todo'
import {
  createEditHistory,
  recordChange,
  redo,
  resetHistory,
  undo
} from '../app/utils/todoHistory'

const baseTodo: Todo = {
  id: 'todo-1',
  title: 'Initial title',
  items: [
    {
      id: 'item-1',
      text: 'First item',
      completed: false
    },
    {
      id: 'item-2',
      text: 'Second item',
      completed: true
    }
  ]
}

describe('todoHistory', () => {
  it('undoes and redoes a title change', () => {
    const patch = {
      type: 'title:update',
      before: 'Initial title',
      after: 'Updated title'
    } as const
    const history = recordChange(createEditHistory(), patch)
    const editedTodo = {
      ...baseTodo,
      title: 'Updated title'
    }

    const undoResult = undo(editedTodo, history)

    expect(undoResult.todo.title).toBe('Initial title')
    expect(undoResult.history.undoStack).toHaveLength(0)
    expect(undoResult.history.redoStack).toEqual([patch])

    const redoResult = redo(undoResult.todo, undoResult.history)

    expect(redoResult.todo.title).toBe('Updated title')
    expect(redoResult.history.undoStack).toEqual([patch])
    expect(redoResult.history.redoStack).toHaveLength(0)
  })

  it('handles todo item text changes as one atomic patch', () => {
    const patch = {
      type: 'todo-item:text:update',
      itemId: 'item-1',
      before: 'First item',
      after: 'Changed after typing'
    } as const
    const history = recordChange(createEditHistory(), patch)
    const editedTodo: Todo = {
      ...baseTodo,
      items: [
        {
          ...baseTodo.items[0]!,
          text: 'Changed after typing'
        },
        baseTodo.items[1]!
      ]
    }

    const undoResult = undo(editedTodo, history)

    expect(undoResult.todo.items[0]?.text).toBe('First item')
    expect(undoResult.history.redoStack).toEqual([patch])
  })

  it('treats checkbox changes as atomic patches', () => {
    const patch = {
      type: 'todo-item:completed:update',
      itemId: 'item-1',
      before: false,
      after: true
    } as const
    const history = recordChange(createEditHistory(), patch)
    const editedTodo: Todo = {
      ...baseTodo,
      items: [
        {
          ...baseTodo.items[0]!,
          completed: true
        },
        baseTodo.items[1]!
      ]
    }

    const undoResult = undo(editedTodo, history)
    const redoResult = redo(undoResult.todo, undoResult.history)

    expect(undoResult.todo.items[0]?.completed).toBe(false)
    expect(redoResult.todo.items[0]?.completed).toBe(true)
  })

  it('undoes and redoes added todo items', () => {
    const item = {
      id: 'item-3',
      text: 'Third item',
      completed: false
    }
    const patch = {
      type: 'todo-item:add',
      item,
      index: 1
    } as const
    const history = recordChange(createEditHistory(), patch)
    const editedTodo: Todo = {
      ...baseTodo,
      items: [baseTodo.items[0]!, item, baseTodo.items[1]!]
    }

    const undoResult = undo(editedTodo, history)
    const redoResult = redo(undoResult.todo, undoResult.history)

    expect(undoResult.todo.items.map(({ id }) => id)).toEqual(['item-1', 'item-2'])
    expect(redoResult.todo.items.map(({ id }) => id)).toEqual([
      'item-1',
      'item-3',
      'item-2'
    ])
  })

  it('undoes and redoes removed todo items', () => {
    const removedItem = baseTodo.items[0]!
    const patch = {
      type: 'todo-item:remove',
      item: removedItem,
      index: 0
    } as const
    const history = recordChange(createEditHistory(), patch)
    const editedTodo: Todo = {
      ...baseTodo,
      items: [baseTodo.items[1]!]
    }

    const undoResult = undo(editedTodo, history)
    const redoResult = redo(undoResult.todo, undoResult.history)

    expect(undoResult.todo.items.map(({ id }) => id)).toEqual(['item-1', 'item-2'])
    expect(redoResult.todo.items.map(({ id }) => id)).toEqual(['item-2'])
  })

  it('clears redo stack after a new change', () => {
    const firstPatch = {
      type: 'title:update',
      before: 'Initial title',
      after: 'Changed once'
    } as const
    const secondPatch = {
      type: 'title:update',
      before: 'Initial title',
      after: 'Changed differently'
    } as const
    const history = recordChange(createEditHistory(), firstPatch)
    const undoResult = undo(
      {
        ...baseTodo,
        title: 'Changed once'
      },
      history
    )

    const nextHistory = recordChange(undoResult.history, secondPatch)

    expect(nextHistory.undoStack).toEqual([secondPatch])
    expect(nextHistory.redoStack).toHaveLength(0)
  })

  it('keeps only the latest 50 history patches', () => {
    const history = Array.from({ length: HISTORY_LIMIT + 5 }).reduce<EditHistory>(
      (currentHistory, _, index) =>
        recordChange(currentHistory, {
          type: 'title:update',
          before: `Title ${index}`,
          after: `Title ${index + 1}`
        }),
      createEditHistory()
    )

    expect(history.undoStack).toHaveLength(HISTORY_LIMIT)
    expect(history.undoStack[0]).toEqual({
      type: 'title:update',
      before: 'Title 5',
      after: 'Title 6'
    })
  })

  it('resets history for save or cancel flows', () => {
    const history = recordChange(createEditHistory(), {
      type: 'title:update',
      before: 'Initial title',
      after: 'Updated title'
    })

    expect(history.undoStack).toHaveLength(1)
    expect(resetHistory()).toEqual({
      undoStack: [],
      redoStack: [],
      limit: HISTORY_LIMIT
    })
  })
})
