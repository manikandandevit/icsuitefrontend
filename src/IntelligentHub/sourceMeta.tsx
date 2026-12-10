import type { ReactNode } from 'react'
import { CustomApiIcon, GoogleDriveIcon, GoogleSlidesIcon, InternalDocsIcon, WeatherIcon } from '../KnowledgeSource/brandIcons'

// Generic pin icon for Google Maps style APIs that have no brand icon here
const MapApiIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#EA4335" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Z" />
    <circle cx="12" cy="9" r="2.6" fill="#FFFFFF" />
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
}

export const connectorLabel = (id: string) => CONNECTOR_META[id]?.label ?? id
export const connectorIcon = (id: string, size: number) =>
  CONNECTOR_META[id]?.icon(size) ?? <MapApiIcon size={size} />

export const docIcon = (size: number) => <InternalDocsIcon size={size} />
export const apiIcon = (size: number) => <CustomApiIcon size={size} />
