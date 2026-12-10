import { apiFetch, type ModulePermission, type PermissionAction } from './authApi'

export type PermissionModule = {
  key: string
  label: string
  actions?: PermissionAction[]
}

export type RolePermissionsResponse = {
  roleId: string
  roleName: string
  modules: PermissionModule[]
  permissions: Record<string, ModulePermission>
}

export const permissionsApi = {
  getByRoleId(roleId: string) {
    return apiFetch<RolePermissionsResponse>(`/api/permissions/${roleId}`)
  },

  updateByRoleId(roleId: string, permissions: Record<string, ModulePermission>) {
    return apiFetch<RolePermissionsResponse>(`/api/permissions/${roleId}`, {
      method: 'PUT',
      body: JSON.stringify({ permissions }),
    })
  },
}
