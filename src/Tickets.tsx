import './tickets.css'
import { useEffect, useState, type FormEvent } from 'react'
type Choice = { id: number; name: string; code?: string; isActive: boolean }
type Ticket = {
  id: number
  code: string
  title: string
  description: string
  status: string
  version: number
  category: Choice
  priority: Choice
  createdAt: string
}
type Api = (path: string, method?: string, body?: object) => Promise<any>
const labels: Record<string, string> = {
  OPEN: 'Mới tạo',
  CANCELLED: 'Đã hủy',
  ASSIGNED: 'Đã phân công',
  IN_PROGRESS: 'Đang xử lý',
  PENDING: 'Đang chờ',
  REOPENED: 'Mở lại',
  RESOLVED: 'Đã xử lý',
  CLOSED: 'Đã đóng',
}
function picker(
  label: string,
  name: string,
  options: Choice[],
  current?: Choice,
) {
  return (
    <label>
      {label}
      <select
        name={name}
        required
        defaultValue={
          current?.id ?? options.find((o) => o.code === 'MEDIUM')?.id ?? ''
        }
      >
        <option value="" disabled>
          Chọn {label.toLowerCase()}
        </option>
        {current && !options.some((o) => o.id === current.id) && (
          <option value={current.id}>{current.name} (đã ngừng)</option>
        )}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Tickets({ api }: { api: Api }) {
  const [rows, setRows] = useState<Ticket[]>()
  const [categories, setCategories] = useState<Choice[]>([])
  const [priorities, setPriorities] = useState<Choice[]>([])
  const [edit, setEdit] = useState<Ticket | null>()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  async function run(fn: () => Promise<void>) {
    setNote('')
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Không thể kết nối.')
    } finally {
      setBusy(false)
    }
  }
  const load = async () => setRows(await api('/tickets/mine'))
  useEffect(() => {
    void run(load)
  }, [])
  function open(t: Ticket | null) {
    void run(async () => {
      const [cats, levels]: Choice[][] = await Promise.all([
        api('/catalogs/categories'),
        api('/catalogs/priorities'),
      ])
      setCategories(cats.filter((c) => c.isActive))
      setPriorities(levels.filter((p) => p.isActive))
      setEdit(t)
    })
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    void run(async () => {
      const saved: Ticket = await api(
        edit ? '/tickets/' + edit.id : '/tickets',
        edit ? 'PATCH' : 'POST',
        {
          title: f.get('title'),
          description: f.get('description'),
          categoryId: Number(f.get('categoryId')),
          priorityId: Number(f.get('priorityId')),
          version: edit?.version,
        },
      )
      setRows((old) =>
        edit
          ? old?.map((r) => (r.id === saved.id ? saved : r))
          : [saved, ...(old ?? [])],
      )
      setEdit(undefined)
      setNote((edit ? 'Đã cập nhật ' : 'Đã gửi ') + saved.code)
    })
  }
  function cancel(t: Ticket) {
    if (!confirm('Hủy yêu cầu ' + t.code + '? Bạn không thể hoàn tác.')) return
    void run(async () => {
      const saved = await api('/tickets/' + t.id + '/cancel', 'POST', {
        version: t.version,
      })
      setRows((old) => old?.map((r) => (r.id === saved.id ? saved : r)))
      setNote('Đã hủy ' + saved.code)
    })
  }
  const missing = !edit && (!categories.length || !priorities.length)
  return (
    <section className="requests">
      {note && (
        <p className="notice" role="status">
          {note}
        </p>
      )}
      {edit !== undefined ? (
        <form onSubmit={submit}>
          <h2>{edit ? 'Sửa ' + edit.code : 'Gửi yêu cầu hỗ trợ'}</h2>
          {missing && (
            <p className="notice">
              Cần quản trị viên kích hoạt loại sự cố và mức ưu tiên trước khi
              gửi.
            </p>
          )}
          <label>
            Tiêu đề
            <input
              name="title"
              required
              maxLength={180}
              defaultValue={edit?.title}
              placeholder="Ví dụ, không kết nối được Wi-Fi"
            />
          </label>
          <div className="choices">
            {picker('Loại sự cố', 'categoryId', categories, edit?.category)}
            {picker('Mức ưu tiên', 'priorityId', priorities, edit?.priority)}
          </div>
          <label>
            Mô tả
            <textarea
              name="description"
              required
              maxLength={5000}
              rows={5}
              defaultValue={edit?.description}
              placeholder="Nêu tình huống, thiết bị và thông báo lỗi. Không gửi mật khẩu."
            />
          </label>
          <div className="tools">
            <button disabled={busy || missing}>
              {edit ? 'Lưu thay đổi' : 'Gửi yêu cầu'}
            </button>
            <button
              type="button"
              className="light"
              disabled={busy}
              onClick={() => {
                setEdit(undefined)
                void run(load)
              }}
            >
              Quay lại
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="tools">
            <h2>Yêu cầu của tôi</h2>
            <button
              className="light"
              disabled={busy}
              onClick={() => void run(load)}
            >
              Tải lại
            </button>
            <button disabled={busy} onClick={() => open(null)}>
              + Tạo yêu cầu
            </button>
          </div>
          {rows?.length === 0 && (
            <p className="empty">Bạn chưa gửi yêu cầu hỗ trợ nào.</p>
          )}
          {rows?.map((t) => (
            <article key={t.id}>
              <div className="tools">
                <strong>{t.code}</strong>
                <span
                  className={t.status === 'CANCELLED' ? 'locked' : 'active'}
                >
                  {labels[t.status]}
                </span>
                <small>{new Date(t.createdAt).toLocaleString('vi-VN')}</small>
              </div>
              <h3>{t.title}</h3>
              <small>
                {t.category.name} · Ưu tiên {t.priority.name}
              </small>
              <p>{t.description}</p>
              {t.status === 'OPEN' && (
                <div className="tools">
                  <button disabled={busy} onClick={() => open(t)}>
                    Sửa
                  </button>
                  <button
                    disabled={busy}
                    className="light"
                    onClick={() => cancel(t)}
                  >
                    Hủy yêu cầu
                  </button>
                </div>
              )}
            </article>
          ))}
        </>
      )}
    </section>
  )
}
