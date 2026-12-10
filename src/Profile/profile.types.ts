export type LastLoginMeta = {
  ip: string
  device: string
  browser: string
  location: string
}

export type UserProfile = {
  userName: string
  email: string
  profileImage: string | null
  typeOfUser: string
  isEmailVerified: boolean
  isActive: boolean
  createdAt: string
  lastLoginAt: string
  lastLoginMeta: LastLoginMeta
}
