import { useAppStore as store } from '@/store/app-store'
import { toast } from 'sonner'
export async function startSync() {
  let revision = 0,
    dirty = false,
    busy = false,
    applying = false,
    failed = false
  const poll = async () => {
    if (busy || failed) return
    busy = true
    try {
      if (dirty) {
        dirty = false
        const data = JSON.parse(localStorage.getItem('stockpilot-demo-v1')!)
        const r = await fetch('/api/demo', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ revision, data }),
        })
        if (!r.ok) throw Error()
        revision = (await r.json()).revision
      } else {
        const r = await fetch('/api/demo', { headers: { 'x-revision': String(revision) }, cache: 'no-store' })
        if (!r.ok) throw Error()
        if (r.status !== 204) {
          const result = await r.json()
          if (!dirty) {
            applying = true
            revision = result.revision
            localStorage.setItem('stockpilot-demo-v1', JSON.stringify(result.data))
            await store.persist.rehydrate()
            store.getState().init()
            applying = false
          }
        }
      }
    } catch {
      failed = true
      toast.error(
        'Sync failed or another device edited first. Changes may be unsaved. Reload and check before retrying.',
        { duration: Infinity },
      )
    } finally {
      busy = false
    }
  }
  await poll()
  const off = store.subscribe(() => {
    if (!applying) {
      dirty = true
      queueMicrotask(poll)
    }
  })
  const timer = setInterval(poll, 1800)
  return () => {
    off()
    clearInterval(timer)
  }
}
