import type { HistoryPatch } from '~/types/todo'

export const TEXT_CHANGE_COMMIT_DELAY_MS = 700

export type TextChangeTarget =
  | {
      type: 'title'
    }
  | {
      type: 'todo-item'
      itemId: string
    }

interface PendingTextChange {
  target: TextChangeTarget
  before: string
  current: string
}

interface TextChangeCommitterOptions {
  delayMs?: number
  onCommit: (patch: HistoryPatch) => void
  setTimeoutFn?: typeof setTimeout
  clearTimeoutFn?: typeof clearTimeout
}

export interface TextChangeCommitter {
  start: (target: TextChangeTarget, initialValue: string) => void
  update: (nextValue: string) => void
  blur: () => void
  cancel: () => void
}

export const createTextChangeCommitter = ({
  delayMs = TEXT_CHANGE_COMMIT_DELAY_MS,
  onCommit,
  setTimeoutFn = setTimeout,
  clearTimeoutFn = clearTimeout
}: TextChangeCommitterOptions): TextChangeCommitter => {
  let pendingChange: PendingTextChange | null = null
  let commitTimer: ReturnType<typeof setTimeout> | null = null

  const clearCommitTimer = (): void => {
    if (commitTimer === null) {
      return
    }

    clearTimeoutFn(commitTimer)
    commitTimer = null
  }

  const commit = (keepSession = false): void => {
    clearCommitTimer()

    if (pendingChange === null || pendingChange.before === pendingChange.current) {
      if (!keepSession) {
        pendingChange = null
      }
      return
    }

    onCommit(createTextPatch(pendingChange))
    pendingChange = keepSession
      ? {
          ...pendingChange,
          before: pendingChange.current
        }
      : null
  }

  const scheduleCommit = (): void => {
    clearCommitTimer()
    commitTimer = setTimeoutFn(() => {
      commit(true)
    }, delayMs)
  }

  return {
    start: (target, initialValue) => {
      commit()
      pendingChange = {
        target,
        before: initialValue,
        current: initialValue
      }
    },

    update: (nextValue) => {
      if (pendingChange === null) {
        return
      }

      pendingChange = {
        ...pendingChange,
        current: nextValue
      }
      scheduleCommit()
    },

    blur: () => {
      commit()
    },

    cancel: () => {
      clearCommitTimer()
      pendingChange = null
    }
  }
}

const createTextPatch = (change: PendingTextChange): HistoryPatch => {
  if (change.target.type === 'title') {
    return {
      type: 'title:update',
      before: change.before,
      after: change.current
    }
  }

  return {
    type: 'todo-item:text:update',
    itemId: change.target.itemId,
    before: change.before,
    after: change.current
  }
}
