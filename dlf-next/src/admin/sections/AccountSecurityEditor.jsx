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
} from 'lucide-react'
import FieldEditor from '../components/FieldEditor'
import CustomSelect from '../components/CustomSelect'

export default function AccountSecurityEditor({ currentUser }) {
  const isSuperAdmin = currentUser?.role === 'superadmin'

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwStatus, setPwStatus] = useState({ type: '', message: '' })
  const [isUpdatingPw, setIsUpdatingPw] = useState(false)

  // Admin users list state (superadmin only)
  const [users, setUsers] = useState([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [usersError, setUsersError] = useState('')

  // Create new admin user state
  const [newEmail, setNewEmail] = useState('')
  const [newName, setNewName] = useState('')
  const [newRole, setNewRole] = useState('editor')
  const [newScope, setNewScope] = useState('dlf-sahibabad')
  const [newUserPassword, setNewUserPassword] = useState('')
  const [createStatus, setCreateStatus] = useState({ type: '', message: '' })
  const [isCreatingUser, setIsCreatingUser] = useState(false)

  const fetchUsers = useCallback(async () => {
    if (!isSuperAdmin) return
    try {
      setIsLoadingUsers(true)
      setUsersError('')
      const res = await fetch('/api/admin/users', { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load admin users')
      }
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

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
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
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update password')
      }
      setPwStatus({ type: 'success', message: 'Password updated successfully.' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPwStatus({ type: 'error', message: err.message })
    } finally {
      setIsUpdatingPw(false)
    }
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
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
      if (!res.ok) {
        throw new Error(json.error || 'Failed to create admin user')
      }
      setCreateStatus({ type: 'success', message: `Created account for ${json.user.email}.` })
      setNewEmail('')
      setNewName('')
      setNewUserPassword('')
      fetchUsers()
    } catch (err) {
      setCreateStatus({ type: 'error', message: err.message })
    } finally {
      setIsCreatingUser(false)
    }
  }

  const handleToggleActive = async (targetUser) => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: targetUser.id, isActive: !targetUser.isActive }),
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update user status')
      }
      fetchUsers()
    } catch (err) {
      setUsersError(err.message)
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
    <div className="space-y-8 pb-12">
      <div className="flex items-center gap-3 border-b border-gray-800 pb-4">
        <div className="p-2.5 bg-brand-gold/10 rounded-xl border border-brand-gold/20">
          <ShieldCheck className="h-5 w-5 text-brand-gold" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white tracking-wide">Account &amp; Security</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Manage credentials, JWT-protected sessions, and role-based branch permissions.
          </p>
        </div>
      </div>

      {/* Current Session Card */}
      <div className="bg-[#0a0a10] border border-gray-800/80 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">Signed In Email</span>
          <p className="text-sm font-semibold text-white mt-1 truncate">{currentUser?.email || '-'}</p>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">Role</span>
          <p className="text-sm font-semibold text-brand-gold mt-1 uppercase tracking-wider">
            {currentUser?.role || 'superadmin'}
          </p>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">Access Scope</span>
          <p className="text-sm font-semibold text-emerald-400 mt-1">
            {currentUser?.schoolScope || 'all'}
          </p>
        </div>
      </div>

      {/* Change Password Card */}
      <form
        onSubmit={handlePasswordSubmit}
        className="bg-[#0a0a10] border border-gray-800/80 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5 border-b border-gray-800/80 pb-3">
          <KeyRound className="h-4 w-4 text-brand-gold" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Rotate Admin Password</h3>
        </div>

        {pwStatus.message && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
              pwStatus.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
          >
            {pwStatus.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{pwStatus.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isUpdatingPw}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-gold to-yellow-600 text-black text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all disabled:opacity-50"
          >
            {isUpdatingPw ? 'Updating Password...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Superadmin: Admin Users & Branch Scope Management */}
      {isSuperAdmin && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateUser}
            className="bg-[#0a0a10] border border-gray-800/80 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-center gap-2.5 border-b border-gray-800/80 pb-3">
              <UserPlus className="h-4 w-4 text-brand-gold" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Provision Admin or Branch Editor
              </h3>
            </div>

            {createStatus.message && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
                  createStatus.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-red-500/10 border-red-500/30 text-red-300'
                }`}
              >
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
                <label className="text-xs font-semibold text-gray-300 tracking-wider uppercase">
                  Role
                </label>
                <CustomSelect value={newRole} onChange={setNewRole} options={roleOptions} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300 tracking-wider uppercase">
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

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isCreatingUser}
                className="px-5 py-2.5 rounded-xl bg-brand-gold/15 border border-brand-gold/40 text-brand-gold hover:bg-brand-gold/25 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50"
              >
                {isCreatingUser ? 'Creating Account...' : 'Create Admin Account'}
              </button>
            </div>
          </form>

          {/* Existing Admin Accounts Table */}
          <div className="bg-[#0a0a10] border border-gray-800/80 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-brand-gold" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Authorized Admin Accounts ({users.length})
                </h3>
              </div>
            </div>

            {usersError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{usersError}</span>
              </div>
            )}

            {isLoadingUsers ? (
              <p className="text-xs text-gray-500 py-4">Loading authorized accounts...</p>
            ) : users.length === 0 ? (
              <p className="text-xs text-gray-500 py-4">No accounts found in MongoDB yet.</p>
            ) : (
              <div className="divide-y divide-gray-800/70">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white">{u.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-brand-gold/15 text-brand-gold border border-brand-gold/30 uppercase font-bold">
                          {u.role}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-gray-800 text-gray-300 uppercase font-semibold">
                          scope: {u.schoolScope}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded uppercase font-semibold ${
                            u.isActive
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-red-500/15 text-red-300 border border-red-500/30'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">{u.email}</p>
                    </div>

                    {u.id !== currentUser?.userId && (
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          u.isActive
                            ? 'bg-red-500/10 border-red-500/30 text-red-300 hover:bg-red-500/20'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                        {u.isActive ? 'Disable' : 'Enable'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
