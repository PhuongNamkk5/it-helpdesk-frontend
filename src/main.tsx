import { Tickets } from './Tickets'
import { Catalogs } from './Catalogs'
import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const roles = {
  ADMIN: 'Quản trị viên',
  IT_SUPPORT: 'Hỗ trợ IT',
  EMPLOYEE: 'Nhân viên',
}
type User = {
  id: number
  fullName: string
  email: string
  role: keyof typeof roles
  isActive: boolean
  departmentId: number
  department: { name: string }
}
type Directory = { users: User[]; departments: { id: number; name: string }[] }
const url = '/api/v1'
async function api(
  path: string,
  method = 'GET',
  body?: object,
  retry = true,
): Promise<any> {
  const response = await fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Helpdesk': '1' },
    body: JSON.stringify(body),
  })
  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    await api('/auth/refresh', 'POST', {}, false)
    return api(path, method, body, false)
  }
  if (response.status === 204) return
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login')
      window.dispatchEvent(new Event('expired'))
    throw new Error(data?.error || 'Không thể kết nối với máy chủ.')
  }
  return data
}

function App() {
  const [me, setMe] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [page, setPage] = useState('profile')
  const [directory, setDirectory] = useState<Directory>({
    users: [],
    departments: [],
  })
  const [edit, setEdit] = useState<User | null | undefined>()
  const [query, setQuery] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  function reset(message: string) {
    setMe(null)
    setEdit(undefined)
    setPage('profile')
    setDirectory({ users: [], departments: [] })
    setQuery('')
    setNote(message)
  }
  useEffect(() => {
    const expired = () => reset('Phiên đã kết thúc. Vui lòng đăng nhập lại.')
    window.addEventListener('expired', expired)
    api('/me')
      .then(setMe)
      .catch(() => setNote(''))
      .finally(() => setReady(true))
    return () => window.removeEventListener('expired', expired)
  }, [])
  useEffect(() => {
    if (!me) return
    const check = () => api('/me').catch(() => {})
    const timer = setInterval(check, 5000)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [me])
  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setNote('')
    try {
      await action()
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }
  const load = async () => setDirectory(await api('/users'))
  const navigate = (next: string) =>
    run(async () => {
      if (next === 'users') await load()
      setEdit(undefined)
      setPage(next)
    })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    void run(async () => {
      if (!me) {
        await api('/auth/login', 'POST', values)
        const user: User = await api('/me')
        setMe(user)
        if (user.role === 'ADMIN') {
          await load()
          setPage('users')
        }
      } else if (page === 'profile') {
        setMe(await api('/me', 'PATCH', values))
        setNote('Đã lưu hồ sơ.')
      } else if (page === 'password') {
        if (values.newPassword !== values.confirm)
          throw new Error('Mật khẩu xác nhận không khớp.')
        await api('/me/change-password', 'POST', {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        })
        reset('Đã đổi mật khẩu. Vui lòng đăng nhập lại.')
      } else {
        const body: Record<string, unknown> = {
          ...values,
          departmentId: Number(values.departmentId),
        }
        if (edit && edit.departmentId === body.departmentId)
          delete body.departmentId
        if (edit && edit.role === body.role) delete body.role
        if (!edit) body.isActive = true
        const user = await api(
          edit ? '/users/' + edit.id : '/users',
          edit ? 'PATCH' : 'POST',
          body,
        )
        if (user.id === me.id) setMe(user)
        setEdit(undefined)
        await load()
        setNote('Đã lưu tài khoản.')
      }
    })
  }
  const brand = (
    <div className="brand">
      <b>IT</b> Helpdesk
    </div>
  )
  const notice = note && (
    <p className="notice" role="status">
      {note}
    </p>
  )
  if (!ready) return <main>Đang tải…</main>
  if (!me)
    return (
      <main className="login">
        <div>
          {brand}
          <h1>
            Hỗ trợ kỹ thuật
            <br />
            nội bộ
          </h1>
          <p>Đăng nhập bằng tài khoản do quản trị viên cấp.</p>
        </div>
        <form onSubmit={submit}>
          <h2>Đăng nhập</h2>
          <label>
            Email công việc
            <input
              name="email"
              type="email"
              autoComplete="username"
              placeholder="ban@congty.vn"
              required
            />
          </label>
          <label>
            Mật khẩu
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          {notice}
          <button disabled={busy}>Đăng nhập →</button>
        </form>
      </main>
    )
  const visible = directory.users.filter((u) =>
    (u.fullName + ' ' + u.email)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  return (
    <main>
      <header>
        {brand}
        <span>
          {me.fullName} · {roles[me.role]}
        </span>
        <button
          className="light"
          onClick={() =>
            run(async () => {
              await api('/auth/logout', 'POST', {})
              reset('Đã đăng xuất.')
            })
          }
        >
          Đăng xuất
        </button>
      </header>
      <nav>
        {Object.entries({
          tickets: 'Yêu cầu của tôi',
          profile: 'Hồ sơ',
          password: 'Đổi mật khẩu',
          ...(me.role === 'ADMIN'
            ? { users: 'Tài khoản', catalogs: 'Danh mục' }
            : {}),
        }).map(([id, label]) => (
          <button
            key={id}
            className={page === id ? '' : 'light'}
            onClick={() => navigate(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      {page === 'tickets' && <Tickets api={api} me={me} />}
      {page === 'catalogs' && me.role === 'ADMIN' && <Catalogs api={api} />}
      {notice}
      {page === 'profile' && (
        <form onSubmit={submit}>
          <h2>Hồ sơ cá nhân</h2>
          <p>
            {me.email} · {me.department.name}
          </p>
          <label>
            Họ tên
            <input
              name="fullName"
              required
              minLength={2}
              maxLength={100}
              defaultValue={me.fullName}
            />
          </label>
          <button disabled={busy}>Lưu thay đổi</button>
        </form>
      )}
      {page === 'password' && (
        <form onSubmit={submit}>
          <h2>Đổi mật khẩu</h2>
          <p>
            Dùng ít nhất 10 ký tự, tối đa 72 byte. Sau khi đổi, mọi thiết bị sẽ
            đăng xuất.
          </p>
          <label>
            Mật khẩu hiện tại
            <input
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          <label>
            Mật khẩu mới
            <input
              name="newPassword"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
            />
          </label>
          <label>
            Nhập lại mật khẩu mới
            <input
              name="confirm"
              type="password"
              required
              autoComplete="new-password"
            />
          </label>
          <button disabled={busy}>Đổi mật khẩu</button>
        </form>
      )}
      {page === 'users' && edit === undefined && (
        <section>
          <div className="tools">
            <h2>Quản lý tài khoản</h2>
            <input
              aria-label="Tìm kiếm"
              placeholder="Tìm tên hoặc email"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              onClick={() => {
                setNote('')
                setEdit(null)
              }}
            >
              + Tạo tài khoản
            </button>
          </div>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  {[
                    'Nhân viên',
                    'Phòng ban',
                    'Vai trò',
                    'Trạng thái',
                    'Thao tác',
                  ].map((s) => (
                    <th key={s}>{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.fullName}</strong>
                      <small>{u.email}</small>
                    </td>
                    <td>{u.department.name}</td>
                    <td>{roles[u.role]}</td>
                    <td>
                      <span className={u.isActive ? 'active' : 'locked'}>
                        {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="light"
                        onClick={() => {
                          setNote('')
                          setEdit(u)
                        }}
                      >
                        Sửa
                      </button>
                      {me.id !== u.id && (
                        <button
                          disabled={busy}
                          className="light"
                          onClick={() =>
                            run(async () => {
                              if (
                                !confirm(
                                  (u.isActive
                                    ? 'Khóa và đăng xuất mọi phiên của '
                                    : 'Mở khóa cho ') +
                                    u.email +
                                    '?',
                                )
                              )
                                return
                              await api('/users/' + u.id, 'PATCH', {
                                isActive: !u.isActive,
                              })
                              await load()
                            })
                          }
                        >
                          {u.isActive ? 'Khóa' : 'Mở khóa'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!visible.length && <p>Không tìm thấy tài khoản.</p>}
        </section>
      )}
      {page === 'users' && edit !== undefined && (
        <form onSubmit={submit}>
          <h2>{edit ? 'Chỉnh sửa tài khoản' : 'Tạo tài khoản'}</h2>
          <label>
            Họ tên
            <input
              name="fullName"
              defaultValue={edit?.fullName}
              required
              minLength={2}
              maxLength={100}
            />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              defaultValue={edit?.email}
              required
              disabled={!!edit}
            />
          </label>
          {!edit && (
            <label>
              Mật khẩu ban đầu (ít nhất 10 ký tự)
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                required
                minLength={10}
              />
            </label>
          )}
          <label>
            Phòng ban
            <select
              name="departmentId"
              defaultValue={edit?.departmentId}
              required
            >
              {edit &&
                !directory.departments.some(
                  (d) => d.id === edit.departmentId,
                ) && (
                  <option value={edit.departmentId}>
                    {edit.department.name} (đã ngừng)
                  </option>
                )}
              {directory.departments.map((d) => (
                <option value={d.id} key={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Vai trò
            <select
              name="role"
              defaultValue={edit?.role || 'EMPLOYEE'}
              disabled={edit?.id === me.id}
            >
              {Object.entries(roles).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <div>
            <button disabled={busy}>Lưu tài khoản</button>{' '}
            <button
              type="button"
              className="light"
              onClick={() => setEdit(undefined)}
            >
              Hủy
            </button>
          </div>
        </form>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
