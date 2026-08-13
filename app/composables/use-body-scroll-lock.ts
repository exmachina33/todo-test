const activeLocks = ref(0)
let previousOverflow = ''

export const useBodyScrollLock = (isLocked: Readonly<Ref<boolean>>): void => {
  const applyLock = (): void => {
    if (typeof document === 'undefined') {
      return
    }

    if (activeLocks.value === 0) {
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }

    activeLocks.value += 1
  }

  const releaseLock = (): void => {
    if (typeof document === 'undefined' || activeLocks.value === 0) {
      return
    }

    activeLocks.value -= 1

    if (activeLocks.value === 0) {
      document.body.style.overflow = previousOverflow
      previousOverflow = ''
    }
  }

  watch(
    isLocked,
    (shouldLock, wasLocked) => {
      if (shouldLock === wasLocked) {
        return
      }

      if (shouldLock) {
        applyLock()
        return
      }

      releaseLock()
    },
    {
      immediate: true
    }
  )

  onBeforeUnmount(() => {
    if (isLocked.value) {
      releaseLock()
    }
  })
}
