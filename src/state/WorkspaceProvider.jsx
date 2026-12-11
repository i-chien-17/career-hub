import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { addDismissedTip } from '../config/tips.js'
import * as ops from '../data/workspaceOps.js'
import { createStorageService } from '../services/storageService.js'
import * as store from '../services/workspaceStore.js'
import { WorkspaceContext } from './WorkspaceContext.js'
import { useToast } from './useToast.js'
import { t } from '../i18n/index.js'

const notReady = () => ({ ok: false, errors: [], message: t('workspaceToast.notReady') })

/**
 * Owns the active workspace in memory and persists every change through the
 * storage service. Record actions return results so forms can show errors:
 *   createRecord / updateRecord → { ok: true, record } | { ok: false, errors, message? }
 *   createRecords (V0.4)        → { ok: true, records } | { ok: false, index?, errors, message? } (one write, all or nothing)
 *   deleteRecord                → { ok: true, cleared, deleted } | { ok: false, message }
 *   moveRecord (V0.3)           → { ok: true, changed } | { ok: false, notFound?, message? }
 *   setBuiltinQuestionFavorite  → { ok: true, changed } | { ok: false, errors, message? }
 * State only changes after a successful write, so the UI never shows unsaved data as saved.
 *
 * Context value:
 *   status: 'welcome' | 'ready' | 'error' | 'unavailable'
 *   active: 'personal' | 'demo' | null
 *   workspace, error, personalExists
 *   externalChangeCount — increments when another tab changes the active workspace
 *     (forms use it to show a notice without clearing their input, 02 §C3)
 *   meta — { activeWorkspace, lastExportAt, lastImportAt, dismissedTips } for Settings
 *   updateEvaluationWeights(weights) — saves the active workspace's evaluation weights
 *   dismissTip(id) / resetTips() — first-use tips (meta.dismissedTips); a failed
 *     write still hides the tip for this session so it never blocks the page
 */
export default function WorkspaceProvider({ children, service: injectedService }) {
  const service = useMemo(() => injectedService ?? createStorageService(), [injectedService])
  const { showToast } = useToast()

  const [state, setState] = useState(() => store.loadInitialState(service))
  const [externalChangeCount, setExternalChangeCount] = useState(0)
  const [meta, setMeta] = useState(() => service.readMeta())
  const refreshMeta = useCallback(() => setMeta(service.readMeta()), [service])

  // Latest state for actions called before React re-renders (e.g. two quick saves).
  const stateRef = useRef(state)
  const apply = useCallback((next) => {
    stateRef.current = next
    setState(next)
  }, [])

  const rememberActive = useCallback(
    (kind) => {
      // Meta is a convenience; a failed write must not block switching.
      service.writeMeta({ ...service.readMeta(), activeWorkspace: kind })
      refreshMeta()
    },
    [service, refreshMeta],
  )

  /* ---------------- workspace-level actions ---------------- */

  const open = useCallback(
    (kind) => {
      rememberActive(kind)
      const next = store.openWorkspace(service, kind)
      apply(next)
      if (next.status === 'unavailable') showToast({ type: 'error', message: next.error.message })
      return next
    },
    [service, apply, rememberActive, showToast],
  )

  const createPersonal = useCallback(() => {
    const result = store.createPersonalWorkspace(service)
    if (!result.ok) {
      showToast({ type: 'error', message: t('workspaceToast.createFailed', { detail: result.message }) })
      return result
    }
    open('personal')
    if (result.created) showToast({ message: t('workspaceToast.created') })
    return result
  }, [service, open, showToast])

  const enterDemo = useCallback(() => open('demo'), [open])

  /** Returns { needsPersonal: true } when Personal does not exist yet (UI offers to create it). */
  const switchWorkspace = useCallback(
    (kind) => {
      if (kind === stateRef.current.active) return { ok: true }
      if (kind === 'personal' && !service.hasWorkspace('personal')) return { ok: false, needsPersonal: true }
      open(kind)
      return { ok: true }
    },
    [service, open],
  )

  const resetDemo = useCallback(() => {
    const result = store.resetDemo(service)
    if (!result.ok) {
      showToast({ type: 'error', message: t('workspaceToast.resetDemoFailed', { detail: result.message }) })
      return result
    }
    if (stateRef.current.active === 'demo') apply(store.openWorkspace(service, 'demo'))
    showToast({ message: t('workspaceToast.demoReset') })
    return result
  }, [service, apply, showToast])

  /** Data error screen: explicit reset after a second confirmation (02 §C2). */
  const resetActiveWorkspace = useCallback(() => {
    const kind = stateRef.current.active
    if (!kind) return { ok: false }
    const result = store.resetWorkspace(service, kind)
    if (!result.ok) {
      showToast({ type: 'error', message: t('workspaceToast.resetFailed', { detail: result.message }) })
      return result
    }
    apply(store.openWorkspace(service, kind))
    showToast({ message: t(kind === 'demo' ? 'workspaceToast.demoWorkspaceReset' : 'workspaceToast.personalReset') })
    return result
  }, [service, apply, showToast])

  /** Stored string exactly as found, for "Download Raw Data". */
  const getRawData = useCallback(() => {
    const kind = stateRef.current.active
    return kind ? service.readRaw(kind) : null
  }, [service])

  /* ---------------- backup (02 §A7): always Personal ---------------- */

  /** Returns { ok, filename, text } for the caller to download. */
  const exportPersonal = useCallback(() => {
    const result = store.exportPersonal(service)
    refreshMeta()
    return result
  }, [service, refreshMeta])

  /** Current Personal record counts (whichever workspace is active). */
  const getPersonalSummary = useCallback(() => store.readPersonalSummary(service), [service])

  /** Replaces Personal with an already validated workspace, then switches to it. */
  const importPersonal = useCallback(
    (workspace) => {
      const result = store.importPersonal(service, workspace)
      if (!result.ok) {
        showToast({ type: 'error', message: t('workspaceToast.importFailed', { detail: result.message }) })
        return result
      }
      apply(store.openWorkspace(service, 'personal'))
      refreshMeta()
      showToast({ message: t('workspaceToast.imported') })
      return result
    },
    [service, apply, refreshMeta, showToast],
  )

  /* ---------------- record actions ---------------- */

  const commit = useCallback(
    (nextWorkspace) => {
      const current = stateRef.current
      const stamped = ops.stampWorkspace(nextWorkspace)
      const written = service.writeWorkspace(current.active, stamped)
      if (!written.ok) {
        showToast({ type: 'error', message: t('workspaceToast.saveFailed', { detail: written.message }) })
        return { ok: false, message: written.message }
      }
      apply({ ...current, workspace: stamped })
      return { ok: true }
    },
    [service, apply, showToast],
  )

  const createRecord = useCallback(
    (collection, input) => {
      const current = stateRef.current
      if (current.status !== 'ready') return notReady()
      const result = ops.createRecord(current.workspace, collection, input)
      if (!result.ok) return result
      const saved = commit(result.workspace)
      return saved.ok ? { ok: true, record: result.record } : { ok: false, errors: [], message: saved.message }
    },
    [commit],
  )

  /**
   * Several records in one write (V0.4 AI Roadmap Planning): prepared and
   * validated in memory, then saved with a single storage write. On any
   * failure nothing is saved and the screen keeps its state.
   */
  const createRecords = useCallback(
    (items) => {
      const current = stateRef.current
      if (current.status !== 'ready') return notReady()
      const result = ops.createRecords(current.workspace, items)
      if (!result.ok) return result
      const saved = commit(result.workspace)
      return saved.ok ? { ok: true, records: result.records } : { ok: false, errors: [], message: saved.message }
    },
    [commit],
  )

  const updateRecord = useCallback(
    (collection, id, changes) => {
      const current = stateRef.current
      if (current.status !== 'ready') return notReady()
      const result = ops.updateRecord(current.workspace, collection, id, changes)
      if (!result.ok) return result
      if (!result.changed) return { ok: true, record: result.record, changed: false }
      const saved = commit(result.workspace)
      return saved.ok
        ? { ok: true, record: result.record, changed: true }
        : { ok: false, errors: [], message: saved.message }
    },
    [commit],
  )

  const deleteRecord = useCallback(
    (collection, id) => {
      const current = stateRef.current
      if (current.status !== 'ready') return notReady()
      const result = ops.deleteRecord(current.workspace, collection, id)
      if (!result.ok) return { ok: false, notFound: true, message: t('workspaceToast.recordGone') }
      const saved = commit(result.workspace)
      return saved.ok ? { ok: true, cleared: result.cleared, deleted: result.deleted } : { ok: false, message: saved.message }
    },
    [commit],
  )

  /** Reorders a Roadmap milestone/action among its siblings (V0.3, D16); updatedAt is not changed. */
  const moveRecord = useCallback(
    (collection, id, direction) => {
      const current = stateRef.current
      if (current.status !== 'ready') return notReady()
      const result = ops.moveRecord(current.workspace, collection, id, direction)
      if (!result.ok) return { ok: false, notFound: true, message: t('workspaceToast.recordGone') }
      if (!result.changed) return { ok: true, changed: false }
      const saved = commit(result.workspace)
      return saved.ok ? { ok: true, changed: true } : { ok: false, message: saved.message }
    },
    [commit],
  )

  /** Favourite / unfavourite a built-in Coffee Chat question (V0.3, D15). */
  const setBuiltinQuestionFavorite = useCallback(
    (key, favorite) => {
      const current = stateRef.current
      if (current.status !== 'ready') return notReady()
      const result = ops.setBuiltinQuestionFavorite(current.workspace, key, favorite)
      if (!result.ok || !result.changed) return result
      const saved = commit(result.workspace)
      return saved.ok ? { ok: true, changed: true } : { ok: false, errors: [], message: saved.message }
    },
    [commit],
  )

  /** Workspace evaluation weights (V0.2): { ok, changed } | { ok: false, errors, message? } */
  const updateEvaluationWeights = useCallback(
    (weights) => {
      const current = stateRef.current
      if (current.status !== 'ready') return notReady()
      const result = ops.updateEvaluationWeights(current.workspace, weights)
      if (!result.ok || !result.changed) return result
      const saved = commit(result.workspace)
      return saved.ok ? { ok: true, changed: true } : { ok: false, errors: [], message: saved.message }
    },
    [commit],
  )

  const countReferences = useCallback((collection, id) => {
    const current = stateRef.current
    return current.workspace ? ops.countReferences(current.workspace, collection, id) : []
  }, [])

  const countCascade = useCallback((collection, id) => {
    const current = stateRef.current
    return current.workspace ? ops.countCascade(current.workspace, collection, id) : []
  }, [])

  /* ---------------- first-use tips (04 §3.6) ---------------- */

  const writeDismissedTips = useCallback(
    (update) => {
      const stored = service.readMeta()
      service.writeMeta({ ...stored, dismissedTips: update(stored.dismissedTips) })
      setMeta((previous) => ({ ...previous, dismissedTips: update(previous.dismissedTips) }))
    },
    [service],
  )

  const dismissTip = useCallback((id) => writeDismissedTips((list) => addDismissedTip(list, id)), [writeDismissedTips])
  const resetTips = useCallback(() => writeDismissedTips(() => []), [writeDismissedTips])

  /* ---------------- changes from other tabs (02 §C3) ---------------- */

  useEffect(
    () =>
      service.subscribe(({ name }) => {
        const current = stateRef.current
        if (name === 'meta') {
          // Another tab switched workspace or exported/imported; this tab stays where it is.
          setMeta(service.readMeta())
          return
        }
        if (name === 'all') setMeta(service.readMeta())

        const affectsActive = name === 'all' || name === current.active
        if (!affectsActive || !current.active) {
          // e.g. Personal created in another tab while this tab shows Demo or Welcome
          apply({ ...current, personalExists: service.hasWorkspace('personal') })
          return
        }

        const next = store.openWorkspace(service, current.active)
        apply(next)
        setExternalChangeCount((count) => count + 1)
        showToast({
          type: next.status === 'ready' ? 'info' : 'error',
          message:
            next.status === 'ready'
              ? t('workspaceToast.updatedElsewhere')
              : t('workspaceToast.unreadableElsewhere'),
        })
      }),
    [service, apply, showToast],
  )

  const value = useMemo(
    () => ({
      ...state,
      externalChangeCount,
      meta,
      exportPersonal,
      importPersonal,
      getPersonalSummary,
      createPersonal,
      enterDemo,
      switchWorkspace,
      resetDemo,
      resetActiveWorkspace,
      getRawData,
      createRecord,
      createRecords,
      updateRecord,
      deleteRecord,
      moveRecord,
      countReferences,
      countCascade,
      updateEvaluationWeights,
      setBuiltinQuestionFavorite,
      dismissTip,
      resetTips,
    }),
    [
      state,
      externalChangeCount,
      meta,
      exportPersonal,
      importPersonal,
      getPersonalSummary,
      createPersonal,
      enterDemo,
      switchWorkspace,
      resetDemo,
      resetActiveWorkspace,
      getRawData,
      createRecord,
      createRecords,
      updateRecord,
      deleteRecord,
      moveRecord,
      countReferences,
      countCascade,
      updateEvaluationWeights,
      setBuiltinQuestionFavorite,
      dismissTip,
      resetTips,
    ],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}
