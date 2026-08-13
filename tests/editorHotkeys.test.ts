import { describe, expect, it } from 'vitest'
import { getEditorHotkeyAction } from '../app/utils/editorHotkeys'

const createEvent = (
  overrides: Partial<Parameters<typeof getEditorHotkeyAction>[0]>
): Parameters<typeof getEditorHotkeyAction>[0] => ({
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  key: '',
  target: null,
  ...overrides
})

describe('editorHotkeys', () => {
  const inputTarget = {
    tagName: 'INPUT',
    isContentEditable: false
  } as EventTarget

  const textareaTarget = {
    tagName: 'TEXTAREA',
    isContentEditable: false
  } as EventTarget

  it('maps Ctrl+Z to undo outside text fields', () => {
    expect(getEditorHotkeyAction(createEvent({ ctrlKey: true, key: 'z' }))).toBe(
      'undo'
    )
  })

  it('maps Meta+Z to undo outside text fields', () => {
    expect(getEditorHotkeyAction(createEvent({ metaKey: true, key: 'Z' }))).toBe(
      'undo'
    )
  })

  it('maps Ctrl+Shift+Z to redo outside text fields', () => {
    expect(
      getEditorHotkeyAction(
        createEvent({
          ctrlKey: true,
          shiftKey: true,
          key: 'z'
        })
      )
    ).toBe('redo')
  })

  it('does not handle Ctrl+Z inside inputs', () => {
    expect(
      getEditorHotkeyAction(
        createEvent({
          ctrlKey: true,
          key: 'z',
          target: inputTarget
        })
      )
    ).toBeNull()
  })

  it('does not handle Ctrl+Shift+Z inside textareas', () => {
    expect(
      getEditorHotkeyAction(
        createEvent({
          ctrlKey: true,
          shiftKey: true,
          key: 'z',
          target: textareaTarget
        })
      )
    ).toBeNull()
  })

  it('ignores unrelated shortcuts', () => {
    expect(getEditorHotkeyAction(createEvent({ ctrlKey: true, key: 's' }))).toBeNull()
    expect(getEditorHotkeyAction(createEvent({ key: 'z' }))).toBeNull()
  })
})
