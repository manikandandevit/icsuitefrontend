// Brand icons for the knowledge source banner.
// Google Drive and OneDrive paths come from the CC0 "logos" set (gilbarbara/logos).
// SharePoint is drawn in its official colours.

type IconProps = { size?: number }

export function GoogleDriveIcon({ size = 32 }: IconProps) {
  return (
    <svg viewBox="0 0 256 229" width={size} height={size} aria-hidden="true">
      <path fill="#0066da" d="m19.354 196.034l11.29 19.5c2.346 4.106 5.718 7.332 9.677 9.678q17.009-21.591 23.68-33.137q6.77-11.717 16.641-36.655q-26.604-3.502-40.32-3.502q-13.165 0-40.322 3.502c0 4.545 1.173 9.09 3.519 13.196z" />
      <path fill="#ea4335" d="M215.681 225.212c3.96-2.346 7.332-5.572 9.677-9.677l4.692-8.064l22.434-38.855a26.57 26.57 0 0 0 3.518-13.196q-27.315-3.502-40.247-3.502q-13.899 0-40.248 3.502q9.754 25.075 16.422 36.655q6.724 11.683 23.752 33.137" />
      <path fill="#00832d" d="M128.001 73.311q19.68-23.768 27.125-36.655q5.996-10.377 13.196-33.137C164.363 1.173 159.818 0 155.126 0h-54.25C96.184 0 91.64 1.32 87.68 3.519q9.16 26.103 15.544 37.154q7.056 12.213 24.777 32.638" />
      <path fill="#2684fc" d="M175.36 155.42H80.642l-40.32 69.792c3.958 2.346 8.503 3.519 13.195 3.519h148.968c4.692 0 9.238-1.32 13.196-3.52z" />
      <path fill="#00ac47" d="M128.001 73.311L87.681 3.52c-3.96 2.346-7.332 5.571-9.678 9.677L3.519 142.224A26.57 26.57 0 0 0 0 155.42h80.642z" />
      <path fill="#ffba00" d="m215.242 77.71l-37.243-64.514c-2.345-4.106-5.718-7.331-9.677-9.677l-40.32 69.792l47.358 82.109h80.496c0-4.546-1.173-9.09-3.519-13.196z" />
    </svg>
  )
}

export function OneDriveIcon({ size = 32 }: IconProps) {
  return (
    <svg viewBox="0 0 256 165" width={size} height={size} aria-hidden="true">
      <path fill="#0364b8" d="m154.66 110.682l52.842-50.534c-10.976-42.8-54.57-68.597-97.37-57.62a80 80 0 0 0-46.952 33.51c.817-.02 91.48 74.644 91.48 74.644" />
      <path fill="#0078d4" d="m97.618 45.552l-.002.009a63.7 63.7 0 0 0-33.619-9.543c-.274 0-.544.017-.818.02C27.852 36.476-.432 65.47.005 100.798a63.97 63.97 0 0 0 11.493 35.798l79.165-9.915l60.694-48.94z" />
      <path fill="#1490df" d="M207.502 60.148a53 53 0 0 0-3.51-.131a51.8 51.8 0 0 0-20.61 4.254l-.002-.005l-32.022 13.475l35.302 43.607l63.11 15.341c13.62-25.283 4.164-56.82-21.12-70.44a52 52 0 0 0-21.148-6.1" />
      <path fill="#28a8ea" d="M11.498 136.596a63.91 63.91 0 0 0 52.5 27.417h139.994a51.99 51.99 0 0 0 45.778-27.323l-98.413-58.95z" />
    </svg>
  )
}

export function SharePointIcon({ size = 32 }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <circle cx="28" cy="15" r="12" fill="#036C70" />
      <circle cx="36.5" cy="26" r="9.5" fill="#1A9BA1" />
      <circle cx="28.5" cy="36" r="8.5" fill="#37C6D0" />
      <rect x="3" y="13" width="22" height="22" rx="3" fill="#03787C" />
      <text
        x="14"
        y="30.5"
        textAnchor="middle"
        fontFamily="Segoe UI, Arial, sans-serif"
        fontWeight="700"
        fontSize="17"
        fill="#FFFFFF"
      >
        S
      </text>
    </svg>
  )
}

export function InternalDocsIcon({ size = 32 }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path fill="#0047FF" d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2Z" />
      <path fill="#0B1F4D" d="M8 11h8v1.5H8V11Zm0 3h6v1.5H8V14Z" />
    </svg>
  )
}

export function CustomApiIcon({ size = 32 }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none">
      <rect x="1.5" y="3" width="21" height="18" rx="3" fill="#FF6B00" />
      <path
        d="M9 9l-3 3 3 3M15 9l3 3-3 3M13 8l-2 8"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function GoogleSlidesIcon({ size = 32 }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <path fill="#FBBC04" d="M37 44H11c-1.65 0-3-1.35-3-3V7c0-1.65 1.35-3 3-3h18l11 11v26c0 1.65-1.35 3-3 3Z" />
      <path fill="#F29900" d="M29 4v11h11L29 4Z" />
      <path fill="#FFFFFF" d="M15 22h18v13H15V22Zm2.5 2.5v8h13v-8h-13Z" />
    </svg>
  )
}

export function WeatherIcon({ size = 32 }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      {/* Sun */}
      <g stroke="#FBBC04" strokeWidth="2.5" strokeLinecap="round">
        <path d="M18 5v4M18 27v4M5 18h4M27 18h4M8.8 8.8l2.8 2.8M24.4 24.4l2.8 2.8M8.8 27.2l2.8-2.8M24.4 11.6l2.8-2.8" />
      </g>
      <circle cx="18" cy="18" r="7" fill="#FBBC04" />
      {/* Cloud */}
      <path
        fill="#4285F4"
        d="M37.5 42H17a8 8 0 0 1-1.1-15.93A10.5 10.5 0 0 1 36.2 25a8.5 8.5 0 0 1 1.3 17Z"
      />
      <path fill="#8AB4F8" d="M17 42a8 8 0 0 1-1.1-15.93c.5 4.4 3.9 7.9 8.1 8.8V42h-7Z" opacity="0.6" />
    </svg>
  )
}
