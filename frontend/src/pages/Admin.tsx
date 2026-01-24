import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { request } from '../shared/api/http'

type AdminUser = {
  id: number
  email: string
  role: 'ADMIN' | 'USER'
  createdAt: string
  updatedAt: string
}

type AdminPageProps = {
  csrfToken: string | null
  csrfHeaderName: string
}

type UserEdits = Record<number, { role: 'ADMIN' | 'USER'; password: string }>

const csrfHeaders = (csrfToken: string | null, headerName: string) =>
  csrfToken ? { [headerName]: csrfToken } : undefined

export const AdminPage = ({ csrfToken, csrfHeaderName }: AdminPageProps) => {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newRole, setNewRole] = useState<'ADMIN' | 'USER'>('USER')
  const [edits, setEdits] = useState<UserEdits>({})

  const refresh = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await request<{ users: AdminUser[] }>('/admin/users')
      setUsers(data.users)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  const handleCreate = async () => {
    if (!csrfToken) {
      setError('Missing CSRF token. Please refresh the page and try again.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await request<{ user: AdminUser }>('/admin/users', {
        method: 'POST',
        headers: csrfHeaders(csrfToken, csrfHeaderName),
        json: {
          email: newEmail,
          password: newPassword,
          role: newRole,
        },
      })
      setNewEmail('')
      setNewPassword('')
      setNewRole('USER')
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create user')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (userId: number) => {
    const edit = edits[userId]
    if (!edit) {
      return
    }
    if (!csrfToken) {
      setError('Missing CSRF token. Please refresh the page and try again.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await request<{ user: AdminUser }>(`/admin/users/${userId}`, {
        method: 'PATCH',
        headers: csrfHeaders(csrfToken, csrfHeaderName),
        json: {
          role: edit.role,
          password: edit.password || undefined,
        },
      })
      setEdits((prev) => ({ ...prev, [userId]: { role: edit.role, password: '' } }))
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (userId: number) => {
    if (!csrfToken) {
      setError('Missing CSRF token. Please refresh the page and try again.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await request<{ ok: boolean }>(`/admin/users/${userId}`, {
        method: 'DELETE',
        headers: csrfHeaders(csrfToken, csrfHeaderName),
      })
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete user')
    } finally {
      setSaving(false)
    }
  }

  const rows = useMemo(
    () =>
      users.map((user) => ({
        ...user,
        edit: edits[user.id] ?? { role: user.role, password: '' },
      })),
    [users, edits],
  )

  if (loading) {
    return (
      <section className="layout layout-wide">
        <div className="card">
          <h1>Admin panel</h1>
          <p>Loading users...</p>
        </div>
      </section>
    )
  }

  return (
    <section className="layout layout-wide">
      <div className="card">
        <div className="card-header">
          <h1>Admin panel</h1>
          <p>Manage users and their roles.</p>
        </div>
        <div className="actions">
          <Link className="button button-secondary" to="/dashboard">
            Back
          </Link>
        </div>
        {error ? <div className="error">{error}</div> : null}

        <div className="card-section">
          <h2>Add user</h2>
          <div className="form-grid">
            <input
              className="input"
              type="email"
              placeholder="Email"
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              disabled={saving}
            />
            <input
              className="input"
              type="password"
              placeholder="Password (min. 8 characters)"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              disabled={saving}
            />
            <select
              className="input"
              value={newRole}
              onChange={(event) => setNewRole(event.target.value as 'ADMIN' | 'USER')}
              disabled={saving}
            >
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
            <button
              className="button"
              onClick={handleCreate}
              disabled={saving || !newEmail || newPassword.length < 8 || !csrfToken}
            >
              Create
            </button>
          </div>
        </div>

        <div className="card-section">
          <h2>Users</h2>
          <div className="table">
            <div className="table-row table-header">
              <div>Email</div>
              <div>Role</div>
              <div>Password reset</div>
              <div>Actions</div>
            </div>
            {rows.map((user) => (
              <div className="table-row" key={user.id}>
                <div>{user.email}</div>
                <div>
                  <select
                    className="input"
                    value={user.edit.role}
                    onChange={(event) =>
                      setEdits((prev) => ({
                        ...prev,
                        [user.id]: {
                          role: event.target.value as 'ADMIN' | 'USER',
                          password: user.edit.password,
                        },
                      }))
                    }
                    disabled={saving}
                  >
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div>
                  <input
                    className="input"
                    type="password"
                    placeholder="New password"
                    value={user.edit.password}
                    onChange={(event) =>
                      setEdits((prev) => ({
                        ...prev,
                        [user.id]: {
                          role: user.edit.role,
                          password: event.target.value,
                        },
                      }))
                    }
                    disabled={saving}
                  />
                </div>
                <div className="actions">
                  <button
                    className="button"
                    onClick={() => handleUpdate(user.id)}
                    disabled={saving || !csrfToken}
                  >
                    Save
                  </button>
                  <button
                    className="button button-secondary"
                    onClick={() => handleDelete(user.id)}
                    disabled={saving || !csrfToken}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
