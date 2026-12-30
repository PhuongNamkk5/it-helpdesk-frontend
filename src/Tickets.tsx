import './tickets.css'
import { useEffect, useState, type FormEvent } from 'react'
type Choice = { id: number; name: string; code?: string; isActive: boolean }
type Tech = { id: number; fullName: string; email: string }
type Ticket = {
  assignedToId: number | null
  assignedName: string | null
  id: number
  code: string
  title: string
  description: string
  status: string
  version: number
  category: Choice
  priority: Choice
  createdById: number
  creatorName: string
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
const defaults = {
  scope: 'mine',
  q: '',
  categoryId: '',
  priorityId: '',
  status: '',
  sort: 'newest',
  size: '10',
}
type Filters = typeof defaults
type Results = {
  items: Ticket[]
  page: number
  pages: number
  total: number
  size: number
}
export function Tickets({
  api,
  me,
}: {
  api: Api
  me: { id: number; role: string }
}) {
  const [panel, setPanel] = useState<{ ticket: Ticket; techs: Tech[] }>()
  const staff = me.role !== 'EMPLOYEE'
  const [result, setResult] = useState<Results>()
  const rows = result?.items
  const [filters, setFilters] = useState(defaults)
  const [draft, setDraft] = useState(defaults)
  const [choices, setChoices] = useState<Choice[][]>([[], []])
  function field(key: keyof Filters) {
    return {
      value: draft[key],
      onChange: (e: { target: { value: string } }) =>
        setDraft({ ...draft, [key]: e.target.value }),
    }
  }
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
  async function load(next = filters, page = result?.page ?? 1) {
    const params = new URLSearchParams({ page: String(page) })
    for (const [key, value] of Object.entries(next))
      if (value) params.set(key, value)
    const data = await api('/tickets?' + params)
    setPanel(undefined)
    setResult(data)
    setFilters(next)
    setDraft(next)
  }
  function search(next: Filters, page = 1) {
    void run(() => load(next, page))
  }

  useEffect(() => {
    void run(async () => {
      await load()
      setChoices(
        await Promise.all([
          api('/catalogs/categories'),
          api('/catalogs/priorities'),
        ]),
      )
    })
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
      setEdit(undefined)
      await load(edit ? filters : defaults, edit ? result?.page : 1)
      setNote((edit ? 'Đã cập nhật ' : 'Đã gửi ') + saved.code)
    })
  }
  function choose(ticket: Ticket) {
    void run(async () => {
      const techs: Tech[] = await api('/tickets/technicians')
      setPanel({
        ticket,
        techs: techs.filter((t) => t.id !== ticket.assignedToId),
      })
    })
  }
  function allocate(t: Ticket, tech?: Tech) {
    if (
      tech &&
      !confirm(
        t.code +
          ' · ' +
          (t.assignedName ?? 'Chưa phân công') +
          ' → ' +
          tech.fullName +
          ' (' +
          tech.email +
          ')?',
      )
    )
      return
    void run(async () => {
      try {
        await api('/tickets/' + t.id + (tech ? '/assign' : '/claim'), 'POST', {
          version: t.version,
          assignedToId: tech?.id,
        })
      } finally {
        setPanel(undefined)
        await load()
      }
      setNote(
        tech
          ? 'Đã giao ' + t.code + ' cho ' + tech.fullName
          : 'Bạn đã nhận ' + t.code,
      )
    })
  }
  function cancel(t: Ticket) {
    if (!confirm('Hủy yêu cầu ' + t.code + '? Bạn không thể hoàn tác.')) return
    void run(async () => {
      const saved = await api('/tickets/' + t.id + '/cancel', 'POST', {
        version: t.version,
      })
      await load()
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
            <h2>
              {filters.scope === 'mine' ? 'Yêu cầu của tôi' : 'Hàng đợi hỗ trợ'}
            </h2>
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
          <form
            className="lookup"
            onSubmit={(e) => {
              e.preventDefault()
              search(draft)
            }}
          >
            <fieldset disabled={busy}>
              <label className="keyword">
                Từ khóa
                <input
                  type="search"
                  maxLength={150}
                  placeholder="Mã, tiêu đề hoặc mô tả"
                  {...field('q')}
                />
              </label>
              {staff && (
                <label>
                  Phạm vi
                  <select {...field('scope')}>
                    <option value="mine">Của tôi</option>
                    <option value="all">Toàn bộ hàng đợi</option>
                    {me.role === 'IT_SUPPORT' && (
                      <option value="assigned">Tôi phụ trách</option>
                    )}
                  </select>
                </label>
              )}
              <label>
                Trạng thái
                <select {...field('status')}>
                  <option value="">Tất cả</option>
                  {Object.entries(labels).map(([k, v]) => (
                    <option value={k} key={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              {(['categoryId', 'priorityId'] as const).map((k, i) => (
                <label key={k}>
                  {i ? 'Mức ưu tiên' : 'Loại sự cố'}
                  <select {...field(k)}>
                    <option value="">Tất cả</option>
                    {choices[i].map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                Sắp xếp
                <select {...field('sort')}>
                  <option value="newest">Mới nhất</option>
                  <option value="oldest">Cũ nhất</option>
                  <option value="updated">Vừa cập nhật</option>
                  <option value="priority">Ưu tiên cao trước</option>
                </select>
              </label>
              <label>
                Số dòng
                <select {...field('size')}>
                  {[5, 10, 20, 50].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <div className="tools">
                <button>Tìm kiếm</button>
                <button
                  type="button"
                  className="light"
                  onClick={() => search(defaults)}
                >
                  Đặt lại
                </button>
              </div>
            </fieldset>
          </form>
          {result && (
            <div className="tools pager">
              <strong>
                {result.total
                  ? (result.page - 1) * result.size +
                    1 +
                    '–' +
                    Math.min(result.page * result.size, result.total) +
                    ' / '
                  : ''}
                {result.total} yêu cầu
              </strong>
              <button
                className="light"
                disabled={busy || result.page <= 1}
                onClick={() => search(filters, result.page - 1)}
              >
                Trước
              </button>
              <span>
                Trang {result.page} / {result.pages}
              </span>
              <button
                className="light"
                disabled={busy || result.page >= result.pages}
                onClick={() => search(filters, result.page + 1)}
              >
                Sau
              </button>
            </div>
          )}
          {rows?.length === 0 && (
            <p className="empty">Không tìm thấy yêu cầu phù hợp.</p>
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
                {filters.scope !== 'mine' && t.creatorName + ' · '}
                {t.category.name} · Ưu tiên {t.priority.name}
              </small>
              <p>{t.description}</p>
              <div className="assignment">
                <span>
                  Phụ trách ·{' '}
                  <strong>{t.assignedName ?? 'Chưa phân công'}</strong>
                </span>
                {me.role === 'IT_SUPPORT' &&
                  t.status === 'OPEN' &&
                  !t.assignedToId && (
                    <button disabled={busy} onClick={() => allocate(t)}>
                      Tự nhận
                    </button>
                  )}
                {me.role === 'ADMIN' &&
                  !['CLOSED', 'CANCELLED'].includes(t.status) &&
                  (panel?.ticket === t ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        const id = Number(
                          new FormData(e.currentTarget).get('tech'),
                        )
                        const tech = panel.techs.find((x) => x.id === id)
                        if (tech) allocate(t, tech)
                      }}
                    >
                      {panel.techs.length ? (
                        <>
                          <select
                            aria-label="Kỹ thuật viên"
                            name="tech"
                            required
                            defaultValue=""
                          >
                            <option value="" disabled>
                              Chọn kỹ thuật viên
                            </option>
                            {panel.techs.map((x) => (
                              <option key={x.id} value={x.id}>
                                {x.fullName} · {x.email}
                              </option>
                            ))}
                          </select>
                          <button disabled={busy}>Xác nhận</button>
                        </>
                      ) : (
                        <span>Không có kỹ thuật viên khác đang hoạt động.</span>
                      )}
                      <button
                        type="button"
                        className="light"
                        onClick={() => setPanel(undefined)}
                      >
                        Đóng
                      </button>
                    </form>
                  ) : (
                    <button disabled={busy} onClick={() => choose(t)}>
                      {t.assignedToId ? 'Giao lại' : 'Phân công'}
                    </button>
                  ))}
              </div>
              {t.createdById === me.id && t.status === 'OPEN' && (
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
