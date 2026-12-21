import { useState, type ReactNode } from 'react'
import { CustomApiIcon, GoogleDriveIcon, GoogleSlidesIcon, InternalDocsIcon, WeatherIcon } from '../KnowledgeSource/brandIcons'

// Generic pin icon for Google Maps style APIs that have no brand icon here
const MapApiIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#EA4335" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Z" />
    <circle cx="12" cy="9" r="2.6" fill="#FFFFFF" />
  </svg>
)

const AcraIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <rect x="7" y="14" width="20" height="27" rx="2" fill="var(--c-text)" />
    <path d="M12 9h10l3 5H9l3-5Z" fill="#DC2626" />
    <rect x="11" y="19" width="4" height="4" rx="0.8" fill="#FFFFFF" />
    <rect x="19" y="19" width="4" height="4" rx="0.8" fill="#FFFFFF" />
    <rect x="11" y="26" width="4" height="4" rx="0.8" fill="#FFFFFF" />
    <rect x="19" y="26" width="4" height="4" rx="0.8" fill="#FFFFFF" />
    <rect x="14.5" y="33" width="5" height="8" rx="1" fill="#F59E0B" />
    <rect x="29" y="22" width="12" height="19" rx="2" fill="#EEF2FF" stroke="var(--c-text)" strokeWidth="1.6" />
    <path d="M32 35v-4M35 35v-7M38 35v-9" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
)

// Workday's own logo, from public/workday-icon.png. Until that file is added, a generic HR icon shows.
export function WorkdayIcon({ size }: { size: number }) {
  const [missing, setMissing] = useState(false)
  if (!missing) {
    return <img src="/workday-icon.png" alt="" width={size} height={size} onError={() => setMissing(true)} style={{ objectFit: 'contain' }} />
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="18" cy="17" r="6" fill="#F59E0B" />
      <path d="M7 37c0-6.6 4.9-11 11-11s11 4.4 11 11v2H7v-2Z" fill="#F59E0B" />
      <rect x="27" y="22" width="15" height="15" rx="2.5" fill="var(--c-card)" stroke="var(--c-main)" strokeWidth="2" />
      <path d="M27 27h15" stroke="var(--c-main)" strokeWidth="2" />
      <path d="M31 20v4M38 20v4" stroke="var(--c-main)" strokeWidth="2" strokeLinecap="round" />
      <path d="m31 32 2.5 2.5L38 30" fill="none" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const CrifIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M10 30a14 14 0 1 1 28 0" fill="none" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
    <path d="M10 30a14 14 0 0 1 21-12.1" fill="none" stroke="#10B981" strokeWidth="5" strokeLinecap="round" />
    <path d="M31 17.9A14 14 0 0 1 38 30" fill="none" stroke="var(--c-main)" strokeWidth="5" strokeLinecap="round" />
    <circle cx="24" cy="30" r="3" fill="var(--c-text)" />
    <path d="M24 30l8-7" stroke="var(--c-text)" strokeWidth="2.4" strokeLinecap="round" />
    <rect x="11" y="36" width="26" height="5" rx="2.5" fill="var(--c-text)" opacity="0.12" />
    <rect x="11" y="36" width="18" height="5" rx="2.5" fill="#10B981" />
  </svg>
)

// Same connector names as the Knowledge Source page
export const CONNECTOR_META: Record<string, { label: string; icon: (size: number) => ReactNode }> = {
  google_drive: { label: 'Google Drive', icon: (s) => <GoogleDriveIcon size={s} /> },
  google_slides: { label: 'Google Slides', icon: (s) => <GoogleSlidesIcon size={s} /> },
  google_weather: { label: 'Weather API', icon: (s) => <WeatherIcon size={s} /> },
  google_solar: { label: 'Solar API', icon: (s) => <MapApiIcon size={s} /> },
  google_elevation: { label: 'Elevation API', icon: (s) => <MapApiIcon size={s} /> },
  google_air_quality: { label: 'Air Quality API', icon: (s) => <MapApiIcon size={s} /> },
  google_pollen: { label: 'Pollen API', icon: (s) => <MapApiIcon size={s} /> },
  google_earth_engine: { label: 'Google Earth Engine', icon: (s) => <MapApiIcon size={s} /> },
  acra: { label: 'ACRA', icon: (s) => <AcraIcon size={s} /> },
  crif_bizinsights: { label: 'CRIF BizInsights', icon: (s) => <CrifIcon size={s} /> },
  workday: { label: 'Workday', icon: (s) => <WorkdayIcon size={s} /> },
}

export const connectorLabel = (id: string) => CONNECTOR_META[id]?.label ?? id
export const connectorIcon = (id: string, size: number) =>
  CONNECTOR_META[id]?.icon(size) ?? <MapApiIcon size={size} />

export const docIcon = (size: number) => <InternalDocsIcon size={size} />
export const apiIcon = (size: number) => <CustomApiIcon size={size} />
