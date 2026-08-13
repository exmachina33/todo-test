<template>
  <main class="editor-page">
    <empty-state
      v-if="isMissing"
      label="Заметка не найдена"
      title="Заметка не найдена"
      text="Она могла быть удалена или ссылка устарела."
    >
      <ui-app-button title="На главную" to="/" />
    </empty-state>

    <template v-else>
      <section
        v-if="isDeletedExternally"
        class="status-banner"
        aria-label="Заметка удалена в другой вкладке"
      >
        <p class="status-banner__text">
          Эта заметка была удалена в другой вкладке. Текущую редакцию можно сохранить как новую.
        </p>
        <ui-app-button variant="secondary" title="Сохранить как новую" @click="saveAsNewTodo" />
      </section>

      <header class="editor-page__header">
        <div>
          <p class="editor-page__eyebrow">
            Todo notes
          </p>
          <h1 class="editor-page__title">
            {{ pageTitle }}
          </h1>
        </div>

        <div class="editor-page__actions">
          <ui-app-button
            variant="secondary"
            title="Отменить"
            :disabled="!canUndo"
            @click="undoChange"
          />
          <ui-app-button
            variant="secondary"
            title="Повторить"
            :disabled="!canRedo"
            @click="redoChange"
          />
        </div>
      </header>

      <section class="editor-panel" aria-label="Редактор заметки">
        <label class="field">
          <span class="field__label">Название</span>
          <input
            v-model="titleValue"
            class="field__input field__input--title"
            type="text"
            placeholder="Без названия"
            @focus="handleTitleFocus"
            @input="handleTitleInput"
            @blur="handleTextBlur"
          >
        </label>

        <div class="todo-editor">
          <div class="todo-editor__header">
            <div>
              <h2 class="todo-editor__title">
                Пункты Todo
              </h2>
              <p class="todo-editor__summary">
                {{ completedItemCount }} из {{ editableTodo.items.length }} выполнено
              </p>
            </div>
            <span class="todo-editor__count" aria-label="Количество пунктов">
              {{ editableTodo.items.length }}
            </span>
          </div>

          <form class="todo-editor__add" @submit.prevent="addItem">
            <input
              v-model="newItemText"
              class="field__input"
              type="text"
              placeholder="Новый пункт"
            >
            <ui-app-button type="submit" title="Добавить" :disabled="newItemText.trim().length === 0" />
          </form>

          <ul v-if="editableTodo.items.length > 0" class="todo-editor__list">
            <todo-item-editor
              v-for="item in editableTodo.items"
              :key="item.id"
              :item="item"
              @toggle="toggleItem"
              @focus-text="focusItemText"
              @update-text="updateItemText"
              @blur-text="handleTextBlur"
              @delete="deleteItem"
            />
          </ul>

          <p v-else class="todo-editor__empty">
            Добавьте первый пункт.
          </p>
        </div>
      </section>

      <footer class="editor-footer">
        <ui-app-button variant="secondary" title="Отменить редактирование" @click="requestCancel" />
        <ui-app-button
          v-if="!isNewTodo"
          variant="danger"
          title="Удалить"
          @click="requestDelete"
        />
        <ui-app-button title="Сохранить" @click="saveTodo" />
      </footer>
    </template>

    <confirm-modal
      :open="showCancelModal"
      title="Отменить редактирование"
      message="Несохранённые изменения будут потеряны."
      confirm-label="Отменить"
      cancel-label="Вернуться"
      danger
      @cancel="showCancelModal = false"
      @confirm="confirmCancel"
    />

    <confirm-modal
      :open="showDeleteModal"
      title="Удалить заметку"
      :message="`Заметка «${editableTodo.title || 'Без названия'}» будет удалена.`"
      confirm-label="Удалить"
      cancel-label="Оставить"
      danger
      @cancel="showDeleteModal = false"
      @confirm="confirmDelete"
    />

    <confirm-modal
      :open="showRestoreDraftModal"
      title="Восстановить черновик"
      message="Найдено незасохранённое редактирование этой заметки."
      confirm-label="Восстановить"
      cancel-label="Сбросить"
      @cancel="discardDraft"
      @confirm="restoreDraft"
    />
  </main>
</template>

<script setup lang="ts">
import type { EditHistory, HistoryPatch, Todo, TodoItem } from '~/types/todo'
import { getEditorHotkeyAction } from '~/utils/editorHotkeys'
import { NEW_TODO_DRAFT_ID } from '~/types/todo'
import { createTextChangeCommitter } from '~/utils/textChangeHistory'
import { areTodosEqual, normalizeTodo } from '~/utils/todoRules'
import {
  applyPatchForward,
  createEditHistory,
  recordChange,
  redo,
  resetHistory,
  undo
} from '~/utils/todoHistory'

const route = useRoute()
const router = useRouter()
const todosStore = useTodosStore()

const routeId = computed(() => String(route.params.id))
const isNewTodo = computed(() => routeId.value === 'new')

const editableTodo = ref<Todo>(createEmptyTodo())
const editHistory = ref<EditHistory>(createEditHistory())
const isReady = ref(false)
const isMissing = ref(false)
const isDeletedExternally = ref(false)
const showCancelModal = ref(false)
const showDeleteModal = ref(false)
const showRestoreDraftModal = ref(false)
const draftCandidate = ref<Todo | null>(null)
const newItemText = ref('')
const baselineTodo = ref<Todo>(editableTodo.value)
const isExplicitlyLeaving = ref(false)

let draftSaveTimer: ReturnType<typeof setTimeout> | null = null

const canUndo = computed(() => editHistory.value.undoStack.length > 0)
const canRedo = computed(() => editHistory.value.redoStack.length > 0)
const pageTitle = computed(() => (isNewTodo.value ? 'Новая заметка' : 'Редактирование'))
const completedItemCount = computed(() => {
  return editableTodo.value.items.filter((item) => item.completed).length
})

const textCommitter = createTextChangeCommitter({
  onCommit: (patch) => {
    commitPatch(patch)
  }
})

const titleValue = computed({
  get: () => editableTodo.value.title,
  set: (value: string) => {
    editableTodo.value = {
      ...editableTodo.value,
      title: value
    }
    scheduleDraftSave()
  }
})

onMounted(() => {
  todosStore.load()
  todosStore.startStorageSync()
  loadEditableTodo()
  window.addEventListener('keydown', handleGlobalKeydown)
  window.addEventListener('beforeunload', handleBeforeUnload)
  window.addEventListener('pagehide', handlePageHide)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  if (!isExplicitlyLeaving.value) {
    flushDraftSave()
  }

  textCommitter.cancel()
  clearDraftSaveTimer()
  todosStore.stopStorageSync()

  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleGlobalKeydown)
    window.removeEventListener('beforeunload', handleBeforeUnload)
    window.removeEventListener('pagehide', handlePageHide)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
})

const loadEditableTodo = (): void => {
  editHistory.value = createEditHistory()
  isMissing.value = false

  if (isNewTodo.value) {
    const emptyTodo = createEmptyTodo()
    editableTodo.value = emptyTodo
    baselineTodo.value = emptyTodo
    isReady.value = true
    loadDraftCandidate(NEW_TODO_DRAFT_ID, emptyTodo)
    return
  }

  const storedTodo = todosStore.getById(routeId.value)

  if (storedTodo === null) {
    isMissing.value = true
    isReady.value = true
    return
  }

  editableTodo.value = storedTodo
  baselineTodo.value = storedTodo
  isReady.value = true
  loadDraftCandidate(storedTodo.id, storedTodo)
}

const loadDraftCandidate = (draftId: string, baseline: Todo): void => {
  const draft = todosStore.getDraft(draftId)

  if (draft !== null && !areTodosEqual(draft.todo, baseline)) {
    draftCandidate.value = draft.todo
    showRestoreDraftModal.value = true
    return
  }

  if (draft !== null) {
    todosStore.clearDraft(draftId)
  }
}

const restoreDraft = (): void => {
  if (draftCandidate.value !== null) {
    editableTodo.value = draftCandidate.value
  }

  draftCandidate.value = null
  showRestoreDraftModal.value = false
}

const discardDraft = (): void => {
  todosStore.clearDraft(getDraftId())
  draftCandidate.value = null
  showRestoreDraftModal.value = false
}

const commitPatch = (patch: HistoryPatch): void => {
  editableTodo.value = applyPatchForward(editableTodo.value, patch)
  editHistory.value = recordChange(editHistory.value, patch)
  scheduleDraftSave()
}

const handleTitleFocus = (): void => {
  textCommitter.start({ type: 'title' }, editableTodo.value.title)
}

const handleTitleInput = (): void => {
  textCommitter.update(editableTodo.value.title)
}

const handleTextBlur = (): void => {
  textCommitter.blur()
}

const updateItemText = (itemId: string, text: string): void => {
  editableTodo.value = {
    ...editableTodo.value,
    items: editableTodo.value.items.map((item) =>
      item.id === itemId
        ? {
            ...item,
            text
          }
        : item
    )
  }
  scheduleDraftSave()
  textCommitter.update(text)
}

const focusItemText = (itemId: string, text: string): void => {
  textCommitter.start({ type: 'todo-item', itemId }, text)
}

const toggleItem = (itemId: string, completed: boolean): void => {
  const item = editableTodo.value.items.find((currentItem) => currentItem.id === itemId)

  if (item === undefined || item.completed === completed) {
    return
  }

  commitPatch({
    type: 'todo-item:completed:update',
    itemId,
    before: item.completed,
    after: completed
  })
}

const addItem = (): void => {
  const text = newItemText.value.trim()

  if (text.length === 0) {
    newItemText.value = ''
    return
  }

  const item: TodoItem = {
    id: createId(),
    text,
    completed: false
  }

  newItemText.value = ''
  commitPatch({
    type: 'todo-item:add',
    item,
    index: editableTodo.value.items.length
  })
}

const deleteItem = (item: TodoItem): void => {
  const index = editableTodo.value.items.findIndex((currentItem) => currentItem.id === item.id)

  if (index === -1) {
    return
  }

  commitPatch({
    type: 'todo-item:remove',
    item,
    index
  })
}

const undoChange = (): void => {
  textCommitter.blur()

  const result = undo(editableTodo.value, editHistory.value)
  editableTodo.value = result.todo
  editHistory.value = result.history
  scheduleDraftSave()
}

const redoChange = (): void => {
  textCommitter.blur()

  const result = redo(editableTodo.value, editHistory.value)
  editableTodo.value = result.todo
  editHistory.value = result.history
  scheduleDraftSave()
}

const saveTodo = async (): Promise<void> => {
  textCommitter.blur()

  const todoToSave = normalizeTodo(editableTodo.value)

  if (isNewTodo.value) {
    todosStore.createTodo(todoToSave.title, undefined, todoToSave.id)
    todosStore.updateTodo(todoToSave)
  } else {
    const updatedTodo = todosStore.updateTodo(todoToSave)

    if (updatedTodo === null) {
      isDeletedExternally.value = true
      todosStore.saveDraft(todoToSave)
      return
    }
  }

  editableTodo.value = todoToSave
  baselineTodo.value = todoToSave
  editHistory.value = resetHistory()
  todosStore.clearDraft(getDraftId())
  isExplicitlyLeaving.value = true
  await router.push('/')
}

const saveAsNewTodo = async (): Promise<void> => {
  textCommitter.blur()

  const todoToSave = normalizeTodo({
    ...editableTodo.value,
    id: createId()
  })

  todosStore.createTodo(todoToSave.title, undefined, todoToSave.id)
  todosStore.updateTodo(todoToSave)
  todosStore.clearDraft(editableTodo.value.id)

  editableTodo.value = todoToSave
  baselineTodo.value = todoToSave
  editHistory.value = resetHistory()
  isDeletedExternally.value = false
  isExplicitlyLeaving.value = true
  await router.push('/')
}

const requestCancel = (): void => {
  showCancelModal.value = true
}

const confirmCancel = async (): Promise<void> => {
  textCommitter.cancel()
  todosStore.clearDraft(getDraftId())
  editHistory.value = resetHistory()
  showCancelModal.value = false
  isExplicitlyLeaving.value = true
  await router.push('/')
}

const requestDelete = (): void => {
  showDeleteModal.value = true
}

const confirmDelete = async (): Promise<void> => {
  todosStore.deleteTodo(editableTodo.value.id)
  todosStore.clearDraft(getDraftId())
  showDeleteModal.value = false
  isExplicitlyLeaving.value = true
  await router.push('/')
}

const scheduleDraftSave = (): void => {
  if (!isReady.value || isMissing.value) {
    return
  }

  clearDraftSaveTimer()
  draftSaveTimer = setTimeout(() => {
    saveDraftIfChanged()
  }, 700)
}

const clearDraftSaveTimer = (): void => {
  if (draftSaveTimer === null) {
    return
  }

  clearTimeout(draftSaveTimer)
  draftSaveTimer = null
}

const flushDraftSave = (): void => {
  clearDraftSaveTimer()

  saveDraftIfChanged()
}

const saveDraftIfChanged = (): void => {
  if (!isReady.value || isMissing.value) {
    return
  }

  const draftId = getDraftId()

  if (areTodosEqual(editableTodo.value, baselineTodo.value)) {
    todosStore.clearDraft(draftId)
    return
  }

  todosStore.saveDraft(editableTodo.value, undefined, draftId)
}

const handleBeforeUnload = (): void => {
  flushDraftSave()
}

const handlePageHide = (): void => {
  flushDraftSave()
}

const handleVisibilityChange = (): void => {
  if (document.visibilityState === 'hidden') {
    flushDraftSave()
  }
}

const handleGlobalKeydown = (event: KeyboardEvent): void => {
  const action = getEditorHotkeyAction(event)

  if (action === null) {
    return
  }

  event.preventDefault()

  if (action === 'redo') {
    redoChange()
    return
  }

  undoChange()
}

function createEmptyTodo(): Todo {
  return {
    id: createId(),
    title: '',
    items: []
  }
}

const getDraftId = (): string => {
  return isNewTodo.value ? NEW_TODO_DRAFT_ID : editableTodo.value.id
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}
</script>

<style scoped lang="scss">
.editor-page {
  width: min(920px, calc(100% - 32px));
  margin: 0 auto;
  padding: 48px 0;
}

.editor-page__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 24px;
}

.editor-page__eyebrow {
  margin: 0 0 6px;
  color: #667085;
  font-size: 0.82rem;
  font-weight: 800;
  letter-spacing: 0;
  text-transform: uppercase;
}

.editor-page__title {
  margin: 0;
  color: #101828;
  font-size: clamp(1.8rem, 4vw, 2.75rem);
  line-height: 1.08;
  letter-spacing: 0;
}

.editor-page__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
}

.editor-panel {
  display: grid;
  gap: 26px;
  border: 1px solid #dde4ee;
  border-radius: 8px;
  padding: 22px;
  background: #ffffff;
  box-shadow: 0 10px 28px rgb(16 24 40 / 8%);
}

.status-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border: 1px solid #fedf89;
  border-radius: 8px;
  margin-bottom: 18px;
  padding: 14px;
  background: #fffaeb;
}

.status-banner__text {
  margin: 0;
  color: #7a2e0e;
}

.field {
  display: grid;
  gap: 8px;
}

.field__label {
  color: #344054;
  font-size: 0.92rem;
  font-weight: 800;
}

.field__input {
  width: 100%;
  min-height: 42px;
  border: 1px solid #c8d1df;
  border-radius: 8px;
  padding: 10px 12px;
  color: #101828;
  background: #ffffff;

  &::placeholder {
    color: #98a2b3;
  }

  &:focus {
    border-color: #2f80ed;
    outline: 3px solid rgb(47 128 237 / 18%);
  }
}

.field__input--title {
  min-height: 54px;
  font-size: 1.35rem;
  font-weight: 800;
}

.todo-editor {
  display: grid;
  gap: 14px;
}

.todo-editor__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.todo-editor__title {
  margin: 0;
  color: #101828;
  font-size: 1.15rem;
}

.todo-editor__summary {
  margin: 4px 0 0;
  color: #667085;
  font-size: 0.92rem;
}

.todo-editor__count {
  min-width: 34px;
  border-radius: 999px;
  padding: 3px 10px;
  color: #175cd3;
  font-size: 0.88rem;
  font-weight: 800;
  text-align: center;
  background: #eff8ff;
}

.todo-editor__add {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
}

.todo-editor__list {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.todo-editor__empty {
  margin: 0;
  border: 1px dashed #c8d1df;
  border-radius: 8px;
  padding: 20px;
  color: #667085;
  text-align: center;
  background: #f8fafc;
}

.editor-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 18px;
}

@media (max-width: 640px) {
  .editor-page {
    width: min(100% - 24px, 920px);
    padding: 28px 0;
  }

  .editor-page__header {
    align-items: stretch;
    flex-direction: column;
  }

  .editor-page__actions,
  .editor-footer,
  .status-banner {
    display: grid;
    grid-template-columns: 1fr;
  }

  .todo-editor__add {
    grid-template-columns: 1fr;
  }

  .editor-panel {
    padding: 18px;
  }

  .field__input--title {
    font-size: 1.15rem;
  }
}
</style>
