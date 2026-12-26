'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  ShieldCheck,
  KeyRound,
  UserPlus,
  Users,
  AlertCircle,
  CheckCircle2,
  Power,
  Edit3,
} from 'lucide-react'
import FieldEditor from '../components/FieldEditor'
import CustomSelect from '../components/CustomSelect'
import ActivityLogPanel from '../components/ActivityLogPanel'
import AdminModal from '../components/AdminModal'
import { useFeedback } from '../context/FeedbackContext'

export default function AccountSecurityEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const isSuperAdmin = currentUser?.role === 'superadmin'
  const [subTab, setSubTab] = useState('security')

  // Password modal state
  const [isPwModalOpen, setIsPwModalOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwStatus, setPwStatus] = useState({ type: '', message: '' })
  const [isUpdatingPw, setIsUpdatingPw] = useState(false)

  // Admin users list state (superadmin only)
  const [users, setUsers] = useState([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [usersError, setUsersError] = useState('')

  // Create admin user modal state
  const [isAddUserOpen, setIsAddUserOpen] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newName, setNewName] = useState('')
  const [newRole, setNewRole] = useState('editor')
  const [newScope, setNewScope] = useState('dlf-sahibabad')
  const [newUserPassword, setNewUserPassword] = useState('')
  const [createStatus, setCreateStatus] = useState({ type: '', message: '' })
  const [isCreatingUser, setIsCreatingUser] = useState(false)

  // Edit admin user modal state
  const [editingUser, setEditingUser] = useState(null)
  const [editDraft, setEditDraft] = useState({ name: '', role: 'editor', schoolScope: 'all', newPassword: '' })
  const [editError, setEditError] = useState('')
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  const fetchUsers = useCallback(async () => {
    if (!isSuperAdmin) return
    try {
      setIsLoadingUsers(true)
      setUsersError('')
      const res = await fetch('/api/admin/users', { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to load admin users')
      setUsers(json.users || [])
    } catch (err) {
      setUsersError(err.message)
    } finally {
      setIsLoadingUsers(false)
    }
  }, [isSuperAdmin])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const closePwModal = () => {
    setIsPwModalOpen(false)
    setPwStatus({ type: '', message: '' })
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
  }

  const closeAddUserModal = () => {
    setIsAddUserOpen(false)
    setCreateStatus({ type: '', message: '' })
    setNewEmail('')
    setNewName('')
    setNewRole('editor')
    setNewScope('dlf-sahibabad')
    setNewUserPassword('')
  }

  const handlePasswordSubmit = async (e) => {
    if (e) e.preventDefault()
    setPwStatus({ type: '', message: '' })

    if (newPassword.length < 8) {
      setPwStatus({ type: 'error', message: 'New password must be at least 8 characters long.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPwStatus({ type: 'error', message: 'New password and confirmation do not match.' })
      return
    }

    try {
      setIsUpdatingPw(true)
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to update password')
      toast.success('Password updated successfully.')
      closePwModal()
    } catch (err) {
      setPwStatus({ type: 'error', message: err.message })
    } finally {
      setIsUpdatingPw(false)
    }
  }

  const handleCreateUser = async (e) => {
    if (e) e.preventDefault()
    setCreateStatus({ type: '', message: '' })

    try {
      setIsCreatingUser(true)
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newEmail,
          name: newName,
          role: newRole,
          schoolScope: newScope,
          password: newUserPassword,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to create admin user')
      toast.success(`Created account for ${json.user.email}.`)
      closeAddUserModal()
      fetchUsers()
    } catch (err) {
      setCreateStatus({ type: 'error', message: err.message })
    } finally {
      setIsCreatingUser(false)
    }
  }

  const openEditUserModal = (targetUser) => {
    setEditingUser(targetUser)
    setEditError('')
    setEditDraft({
      name: targetUser.name || '',
      role: targetUser.role || 'editor',
      schoolScope: targetUser.schoolScope || 'all',
      newPassword: '',
    })
  }

  const handleSaveEditUser = async (e) => {
    if (e) e.preventDefault()
    if (!editingUser) return
    if (editDraft.newPassword && editDraft.newPassword.length < 8) {
      setEditError('New password must be at least 8 characters long.')
      return
    }
    try {
      setIsSavingEdit(true)
      setEditError('')
      const payload = {
        id: editingUser.id,
        name: editDraft.name,
        role: editDraft.role,
        schoolScope: editDraft.schoolScope,
      }
      if (editDraft.newPassword) payload.newPassword = editDraft.newPassword
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to update admin user.')
      toast.success(`Updated ${editingUser.email}.`)
      setEditingUser(null)
      fetchUsers()
    } catch (err) {
      setEditError(err.message)
    } finally {
      setIsSavingEdit(false)
    }
  }

  const handleToggleActive = async (targetUser) => {
    const nextActive = !targetUser.isActive
    const ok = await confirm({
      title: nextActive ? 'Enable Admin Account?' : 'Disable Admin Account?',
      message: nextActive
        ? `Allow "${targetUser.email}" to sign in again?`
        : `Do you want to disable "${targetUser.email}" and revoke admin access?`,
      confirmLabel: nextActive ? 'Enable Account' : 'Disable Account',
      cancelLabel: 'Cancel',
      tone: nextActive ? 'default' : 'danger',
    })
    if (!ok) return

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: targetUser.id, isActive: nextActive }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to update user status')
      toast.success(`${targetUser.email} ${nextActive ? 'enabled' : 'disabled'}.`)
      fetchUsers()
    } catch (err) {
      setUsersError(err.message)
      toast.error(err.message)
    }
  }

  const roleOptions = [
    { value: 'editor', label: 'Branch Editor' },
    { value: 'superadmin', label: 'Superadmin (Full Access)' },
  ]

  const scopeOptions = [
    { value: 'all', label: 'All Sites (Master + Both Schools)' },
    { value: 'master', label: 'Master Group Only' },
    { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
    { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
  ]

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-greenDeep/8 rounded-xl border border-brand-greenDeep/15">
            <ShieldCheck className="h-5 w-5 text-brand-greenDeep" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-brand-charcoal tracking-wide">
              Account &amp; Security
            </h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Manage credentials, role-based branch permissions, and audit history.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isSuperAdmin && (
            <div className="inline-flex gap-1.5 bg-brand-bg p-1 rounded-xl border border-gray-200">
              <button
                type="button"
                onClick={() => setSubTab('security')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  subTab === 'security'
                    ? 'bg-brand-greenDeep text-white shadow-sm'
                    : 'text-brand-muted hover:text-brand-charcoal'
                }`}
              >
                Security &amp; Users
              </button>
              <button
                type="button"
                onClick={() => setSubTab('activity')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  subTab === 'activity'
                    ? 'bg-brand-greenDeep text-white shadow-sm'
                    : 'text-brand-muted hover:text-brand-charcoal'
                }`}
              >
                Activity Log
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsPwModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-brand-greenDeep/40 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep cursor-pointer transition-colors"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Change Password
          </button>
        </div>
      </div>

      {isSuperAdmin && subTab === 'activity' ? (
        <ActivityLogPanel />
      ) : (
        <div className="space-y-6">
          {/* Current Session Card */}
          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <span className="text-[10px] uppercase tracking-widest text-brand-muted font-bold">
                Signed In Email
              </span>
              <p className="text-sm font-semibold text-brand-charcoal mt-1 truncate">
                {currentUser?.email || '-'}
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-widest text-brand-muted font-bold">
                Role
              </span>
              <p className="text-sm font-semibold text-brand-greenDeep mt-1 uppercase tracking-wider">
                {currentUser?.role || 'superadmin'}
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-widest text-brand-muted font-bold">
                Access Scope
              </span>
              <p className="text-sm font-semibold text-emerald-700 mt-1">
                {currentUser?.schoolScope || 'all'}
              </p>
            </div>
          </div>

          {/* Authorized Admin Accounts List (Superadmin) */}
          {isSuperAdmin && (
            <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-brand-greenDeep" />
                  <h3 className="text-sm font-bold text-brand-charcoal uppercase tracking-wider">
                    Authorized Admin Accounts ({users.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  <UserPlus className="h-3.5 w-3.5 text-brand-goldlight" />
                  Add Admin User
                </button>
              </div>

              {usersError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{usersError}</span>
                </div>
              )}

              {isLoadingUsers ? (
                <p className="text-xs text-brand-muted py-4">Loading authorized accounts...</p>
              ) : users.length === 0 ? (
                <p className="text-xs text-brand-muted py-4">No accounts found in MongoDB yet.</p>
              ) : (
                <div className="divide-y divide-gray-200">
                  {users.map((u) => (
                    <div
                      key={u.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-brand-charcoal">{u.name}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-brand-greenDeep/10 text-brand-greenDeep border border-brand-greenDeep/20 uppercase font-bold">
                            {u.role}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-brand-charcoal/80 border border-gray-200 uppercase font-semibold">
                            scope: {u.schoolScope}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded uppercase font-semibold border ${
                              u.isActive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </div>
                        <p className="text-xs text-brand-muted">{u.email}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditUserModal(u)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 bg-white text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 transition-colors cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        {u.id !== currentUser?.userId && (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                              u.isActive
                                ? 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" />
                            {u.isActive ? 'Disable' : 'Enable'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Change Password Modal */}
      <AdminModal
        isOpen={isPwModalOpen}
        onClose={closePwModal}
        title="Rotate Admin Password"
        subtitle="Update your current signed-in account password."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={closePwModal}
              disabled={isUpdatingPw}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePasswordSubmit}
              disabled={isUpdatingPw}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {isUpdatingPw ? 'Updating...' : 'Update Password'}
            </button>
          </>
        }
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {pwStatus.message && (
            <div className="p-3 rounded-xl border text-xs flex items-center gap-2 bg-red-50 border-red-200 text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{pwStatus.message}</span>
            </div>
          )}
          <FieldEditor
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={setCurrentPassword}
            placeholder="Enter current password"
          />
          <FieldEditor
            label="New Password"
            type="password"
            value={newPassword}
            onChange={setNewPassword}
            placeholder="Minimum 8 characters"
          />
          <FieldEditor
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Re-enter new password"
          />
        </form>
      </AdminModal>

      {/* Edit Admin User Modal */}
      <AdminModal
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        isDirty={
          Boolean(editingUser) &&
          (editDraft.name !== (editingUser.name || '') ||
            editDraft.role !== (editingUser.role || 'editor') ||
            editDraft.schoolScope !== (editingUser.schoolScope || 'all') ||
            Boolean(editDraft.newPassword))
        }
        title={editingUser ? `Edit User — ${editingUser.email}` : 'Edit Admin User'}
        subtitle="Update display name, role permissions, branch isolation scope, or optionally reset password."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              disabled={isSavingEdit}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEditUser}
              disabled={isSavingEdit}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {isSavingEdit ? 'Saving...' : 'Update Account'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveEditUser} className="space-y-4">
          {editError && (
            <div className="p-3 rounded-xl border text-xs flex items-center gap-2 bg-red-50 border-red-200 text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{editError}</span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldEditor
              label="Display Name"
              value={editDraft.name}
              onChange={(v) => setEditDraft((p) => ({ ...p, name: v }))}
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-brand-charcoal tracking-wider uppercase">
                Role
              </label>
              <CustomSelect
                value={editDraft.role}
                disabled={editingUser?.id === currentUser?.userId}
                onChange={(v) => setEditDraft((p) => ({ ...p, role: v }))}
                options={roleOptions}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-brand-charcoal tracking-wider uppercase">
                Site Isolation Scope
              </label>
              <CustomSelect
                value={editDraft.schoolScope}
                onChange={(v) => setEditDraft((p) => ({ ...p, schoolScope: v }))}
                options={scopeOptions}
              />
            </div>
            <FieldEditor
              label="Reset Password (optional)"
              type="password"
              value={editDraft.newPassword}
              onChange={(v) => setEditDraft((p) => ({ ...p, newPassword: v }))}
              placeholder="Leave blank to keep current"
            />
          </div>
        </form>
      </AdminModal>

      {/* Add Admin User Modal */}
      <AdminModal
        isOpen={isAddUserOpen}
        onClose={closeAddUserModal}
        title="Provision Admin or Branch Editor"
        subtitle="Create a new JWT-authenticated account scoped to Master, DLPS, DLWS, or All Sites."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeAddUserModal}
              disabled={isCreatingUser}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateUser}
              disabled={isCreatingUser}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {isCreatingUser ? 'Creating Account...' : 'Create Admin Account'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          {createStatus.message && (
            <div className="p-3 rounded-xl border text-xs flex items-center gap-2 bg-red-50 border-red-200 text-red-800">
              {createStatus.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{createStatus.message}</span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldEditor
              label="Admin Email"
              type="email"
              value={newEmail}
              onChange={setNewEmail}
              placeholder="editor@dlps.co.in"
            />
            <FieldEditor
              label="Display Name"
              value={newName}
              onChange={setNewName}
              placeholder="DLPS Content Editor"
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-brand-charcoal tracking-wider uppercase">
                Role
              </label>
              <CustomSelect value={newRole} onChange={setNewRole} options={roleOptions} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-brand-charcoal tracking-wider uppercase">
                Site Isolation Scope
              </label>
              <CustomSelect value={newScope} onChange={setNewScope} options={scopeOptions} />
            </div>
            <FieldEditor
              label="Initial Password"
              type="password"
              value={newUserPassword}
              onChange={setNewUserPassword}
              placeholder="Minimum 8 characters"
              className="md:col-span-2"
            />
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
