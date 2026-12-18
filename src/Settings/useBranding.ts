import { useState } from 'react'
import { settingsApi } from '../api/settingsApi'
import { toast } from '../components/Toast'
import { getBranding, setBranding } from '../theme/branding'

// The saved logo and colors, and saving changes to them for every user
export function useBranding() {
  const [saved, setSaved] = useState(getBranding)
  const [saving, setSaving] = useState(false)

  /** Returns true when the change was saved */
  const save = async (changes: Parameters<typeof settingsApi.updateBranding>[0]) => {
    setSaving(true)
    try {
      const next = await settingsApi.updateBranding(changes)
      setBranding(next)
      setSaved(next)
      toast.success('Saved for all users')
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save')
      return false
    } finally {
      setSaving(false)
    }
  }

  return { saved, saving, save }
}
