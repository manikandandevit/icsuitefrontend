import type { UserProfile } from './profile.types'

// Placeholder data until login is connected to the backend
export const sampleProfile: UserProfile = {
  userName: 'Username',
  email: 'user@example.com',
  profileImage: null,
  typeOfUser: 'Student',
  isEmailVerified: true,
  isActive: true,
  createdAt: '2026-11-02T09:15:00Z',
  lastLoginAt: '2026-12-09T04:10:00Z',
  lastLoginMeta: {
    ip: '192.168.1.24',
    device: 'Windows PC',
    browser: 'Chrome',
    location: 'Chennai, India',
  },
}
