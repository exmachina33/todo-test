export type EditorHotkeyAction = 'undo' | 'redo'

export interface KeyboardShortcutLike {
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  key: string
  target: EventTarget | null
}

export const getEditorHotkeyAction = (
  event: KeyboardShortcutLike
): EditorHotkeyAction | null => {
  if (isTextEditingTarget(event.target)) {
    return null
  }

  const usesModifier = event.ctrlKey || event.metaKey

  if (!usesModifier || event.key.toLowerCase() !== 'z') {
    return null
  }

  return event.shiftKey ? 'redo' : 'undo'
}

export const isTextEditingTarget = (target: EventTarget | null): boolean => {
  if (!isElementLike(target)) {
    return false
  }

  return ['INPUT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable
}

interface ElementLike {
  tagName: string
  isContentEditable: boolean
}

const isElementLike = (target: EventTarget | null): target is EventTarget & ElementLike => {
  return (
    typeof target === 'object' &&
    target !== null &&
    'tagName' in target &&
    typeof target.tagName === 'string' &&
    'isContentEditable' in target &&
    typeof target.isContentEditable === 'boolean'
  )
}
