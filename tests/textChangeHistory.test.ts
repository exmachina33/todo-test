import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { HistoryPatch } from '../app/types/todo'
import { createTextChangeCommitter } from '../app/utils/textChangeHistory'

describe('textChangeHistory', () => {
  const committedPatches: HistoryPatch[] = []

  beforeEach(() => {
    vi.useFakeTimers()
    committedPatches.length = 0
  })

  it('commits continuous title typing as one history patch on blur', () => {
    const committer = createTextChangeCommitter({
      delayMs: 700,
      onCommit: (patch) => {
        committedPatches.push(patch)
      }
    })

    committer.start({ type: 'title' }, '')
    committer.update('T')
    committer.update('To')
    committer.update('Todo')
    committer.blur()

    expect(committedPatches).toEqual([
      {
        type: 'title:update',
        before: '',
        after: 'Todo'
      }
    ])
  })

  it('commits todo item text changes after an input pause', () => {
    const committer = createTextChangeCommitter({
      delayMs: 700,
      onCommit: (patch) => {
        committedPatches.push(patch)
      }
    })

    committer.start({ type: 'todo-item', itemId: 'item-1' }, 'Buy')
    committer.update('Buy m')
    committer.update('Buy milk')
    vi.advanceTimersByTime(699)

    expect(committedPatches).toEqual([])

    vi.advanceTimersByTime(1)

    expect(committedPatches).toEqual([
      {
        type: 'todo-item:text:update',
        itemId: 'item-1',
        before: 'Buy',
        after: 'Buy milk'
      }
    ])
  })

  it('does not commit unchanged text', () => {
    const committer = createTextChangeCommitter({
      onCommit: (patch) => {
        committedPatches.push(patch)
      }
    })

    committer.start({ type: 'title' }, 'Todo')
    committer.update('Todo')
    committer.blur()

    expect(committedPatches).toEqual([])
  })

  it('starts the next text session after a debounce commit', () => {
    const committer = createTextChangeCommitter({
      delayMs: 700,
      onCommit: (patch) => {
        committedPatches.push(patch)
      }
    })

    committer.start({ type: 'title' }, '')
    committer.update('First')
    vi.advanceTimersByTime(700)
    committer.update('Second')
    committer.blur()

    expect(committedPatches).toEqual([
      {
        type: 'title:update',
        before: '',
        after: 'First'
      },
      {
        type: 'title:update',
        before: 'First',
        after: 'Second'
      }
    ])
  })

  it('commits a pending field before starting another field', () => {
    const committer = createTextChangeCommitter({
      onCommit: (patch) => {
        committedPatches.push(patch)
      }
    })

    committer.start({ type: 'title' }, 'Old title')
    committer.update('New title')
    committer.start({ type: 'todo-item', itemId: 'item-1' }, 'Old item')
    committer.update('New item')
    committer.blur()

    expect(committedPatches).toEqual([
      {
        type: 'title:update',
        before: 'Old title',
        after: 'New title'
      },
      {
        type: 'todo-item:text:update',
        itemId: 'item-1',
        before: 'Old item',
        after: 'New item'
      }
    ])
  })

  it('can cancel a pending text change without writing history', () => {
    const committer = createTextChangeCommitter({
      onCommit: (patch) => {
        committedPatches.push(patch)
      }
    })

    committer.start({ type: 'title' }, 'Old title')
    committer.update('New title')
    committer.cancel()
    committer.blur()

    expect(committedPatches).toEqual([])
  })
})
