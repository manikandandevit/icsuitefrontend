import type { ReactNode } from 'react'
import { CustomApiIcon, GoogleDriveIcon, GoogleSlidesIcon, InternalDocsIcon, WeatherIcon } from '../brandIcons'

export type Source = { label: string; short: string; icon: (size: number) => ReactNode }

export const sources: Source[] = [
  { label: 'Internal Documents', short: 'Internal Docs', icon: (s) => <InternalDocsIcon size={s} /> },
  { label: 'Google Drive', short: 'Google Drive', icon: (s) => <GoogleDriveIcon size={s} /> },
  { label: 'Google Slides', short: 'Slides', icon: (s) => <GoogleSlidesIcon size={s} /> },
  { label: 'Weather API', short: 'Weather', icon: (s) => <WeatherIcon size={s} /> },
  { label: 'Custom API', short: 'Custom API', icon: (s) => <CustomApiIcon size={s} /> },
]

export const BANNER_TITLE = 'Connect multiple knowledge sources in one place'
export const BANNER_TEXT =
  'Bring your internal documents, Google Drive, Google Slides, the Weather API and your own custom APIs together, so everything your team knows is searchable from a single place.'
