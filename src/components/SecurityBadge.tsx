import { getBranding, useLogos } from '../theme/branding'

// Round badge with the small logo, shown at the bottom of the login card
export default function SecurityBadge() {
  const { icon } = useLogos()
  const { logo, icon: ownIcon } = getBranding()
  const custom = Boolean(logo || ownIcon)
  return (
    <span className={`flex h-[28px] w-[28px] shrink-0 items-center justify-center overflow-hidden rounded-full ${custom ? 'bg-white' : 'bg-[color:var(--c-dark)]'}`}>
      <img src={icon} alt="" aria-hidden="true" className={custom ? 'h-[24px] w-[24px] object-contain' : 'h-[38px] w-[38px] max-w-none object-cover'} />
    </span>
  )
}
