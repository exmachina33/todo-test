<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="open"
        class="modal-backdrop"
        role="presentation"
        @click.self="emit('cancel')"
      >
        <section
          ref="modalRef"
          class="confirm-modal"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          :aria-labelledby="titleId"
          :aria-describedby="descriptionId"
        >
          <div>
            <h2 :id="titleId" class="confirm-modal__title">
              {{ title }}
            </h2>
            <p :id="descriptionId" class="confirm-modal__message">
              {{ message }}
            </p>
          </div>

          <div class="confirm-modal__actions">
            <ui-app-button
              ref="cancelButtonRef"
              variant="secondary"
              :title="cancelLabel ?? 'Отмена'"
              @click="emit('cancel')"
            />
            <ui-app-button
              :variant="danger ? 'danger' : 'primary'"
              :title="confirmLabel ?? 'Подтвердить'"
              @click="emit('confirm')"
            />
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
}>()

const emit = defineEmits<{
  cancel: []
  confirm: []
}>()

const modalRef = ref<HTMLElement | null>(null)
const cancelButtonRef = ref<{ focus: () => void } | null>(null)
const titleId = useId()
const descriptionId = useId()
const isScrollLocked = computed(() => props.open)
let previouslyFocusedElement: HTMLElement | null = null

useBodyScrollLock(isScrollLocked)

const focusableSelector = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

const focusFirstElement = async (): Promise<void> => {
  await nextTick()

  const firstFocusableElement = cancelButtonRef.value ?? getFocusableElements()[0]

  if (firstFocusableElement !== undefined) {
    firstFocusableElement.focus()
    return
  }

  modalRef.value?.focus()
}

const getFocusableElements = (): HTMLElement[] => {
  const elements = Array.from(
    modalRef.value?.querySelectorAll<HTMLElement>(focusableSelector) ?? []
  )

  return elements.filter((element) => {
    return element.offsetParent !== null || element === document.activeElement
  })
}

const handleKeydown = (event: KeyboardEvent): void => {
  if (!props.open) {
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    emit('cancel')
    return
  }

  if (event.key !== 'Tab') {
    return
  }

  const focusableElements = getFocusableElements()

  if (focusableElements.length === 0) {
    event.preventDefault()
    modalRef.value?.focus()
    return
  }

  const firstElement = focusableElements[0]
  const lastElement = focusableElements.at(-1)

  if (firstElement === undefined || lastElement === undefined) {
    return
  }

  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault()
    lastElement.focus()
  }

  if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault()
    firstElement.focus()
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (typeof document === 'undefined') {
      return
    }

    if (isOpen) {
      previouslyFocusedElement = document.activeElement as HTMLElement | null
      document.addEventListener('keydown', handleKeydown)
      void focusFirstElement()
      return
    }

    document.removeEventListener('keydown', handleKeydown)
    previouslyFocusedElement?.focus()
    previouslyFocusedElement = null
  }
)

onBeforeUnmount(() => {
  if (typeof document === 'undefined') {
    return
  }

  document.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped lang="scss">
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgb(16 24 40 / 56%);
}

.confirm-modal {
  width: min(100%, 420px);
  max-height: calc(100vh - 32px);
  overflow: auto;
  border-radius: 8px;
  padding: 22px;
  background: #ffffff;
  box-shadow: 0 24px 60px rgb(16 24 40 / 26%);
}

.confirm-modal__title {
  margin: 0;
  color: #101828;
  font-size: 1.25rem;
  line-height: 1.25;
}

.confirm-modal__message {
  margin: 10px 0 0;
  color: #475467;
  overflow-wrap: anywhere;
}

.confirm-modal__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 160ms ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .confirm-modal__actions {
    flex-direction: column-reverse;
  }

  .confirm-modal__actions .button {
    width: 100%;
  }
}
</style>
