import { useState, useEffect, type FormEvent } from 'react'
const labels = {
  departments: 'Phòng ban',
  categories: 'Loại sự cố',
  priorities: 'Mức ưu tiên',
}
type Kind = keyof typeof labels
type Row = {
  id: number
  name: string
  code?: string
  slaHours?: number
  usage: number
  isActive: boolean
}
type Props = {
  api: (path: string, method?: string, data?: object) => Promise<Row[]>
}
export function Catalogs({ api }: Props) {
  const [kind, setKind] = useState<Kind>('departments')
  return (
    <section className="catalog">
      <h2>Quản lý danh mục</h2>
      <nav>
        {(Object.keys(labels) as Kind[]).map((k) => (
          <button
            key={k}
            className={k === kind ? '' : 'light'}
            aria-pressed={k === kind}
            onClick={() => setKind(k)}
          >
            {labels[k]}
          </button>
        ))}
      </nav>
      <List key={kind} kind={kind} api={api} />
    </section>
  )
}
function List({ kind, api }: Props & { kind: Kind }) {
  const path = '/catalogs/' + kind
  const priority = kind === 'priorities'
  const [rows, setRows] = useState<Row[]>()
  const [edit, setEdit] = useState<Row | null>()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    api(path)
      .then((data) => {
        if (active) setRows(data)
      })
      .catch((e) => {
        if (active) setNote(e.message)
      })
    return () => {
      active = false
    }
  }, [api, path])
  async function save(method: string, id?: number, data?: object) {
    setBusy(true)
    setNote('')
    try {
      await api(path + (id ? '/' + id : ''), method, data)
      setEdit(undefined)
      setRows(await api(path))
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Không thể cập nhật danh mục.')
    } finally {
      setBusy(false)
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    void save(edit ? 'PATCH' : 'POST', edit?.id, {
      name: data.get('name'),
      ...(priority
        ? {
            slaHours: Number(data.get('slaHours')),
            ...(!edit ? { code: data.get('code') } : {}),
          }
        : {}),
    })
  }
  const title = labels[kind].toLowerCase()
  return (
    <>
      {note && (
        <p className="notice" role="alert">
          {note}
        </p>
      )}
      {edit !== undefined ? (
        <form onSubmit={submit}>
          <h3>
            {edit ? 'Sửa' : 'Thêm'} {title}
          </h3>
          <label>
            Tên {title}
            <input
              name="name"
              required
              maxLength={100}
              defaultValue={edit?.name}
            />
          </label>
          {priority && (
            <>
              <label>
                Mã ưu tiên
                <input
                  name="code"
                  required
                  disabled={!!edit}
                  defaultValue={edit?.code}
                  pattern="[A-Za-z][A-Za-z0-9_]*"
                  maxLength={30}
                />
              </label>
              <label>
                Thời hạn xử lý (giờ)
                <input
                  name="slaHours"
                  type="number"
                  required
                  min={1}
                  max={8760}
                  defaultValue={edit?.slaHours}
                />
              </label>
            </>
          )}
          <div className="tools">
            <button disabled={busy}>Lưu</button>
            <button
              className="light"
              type="button"
              disabled={busy}
              onClick={() => {
                setEdit(undefined)
                setNote('')
              }}
            >
              Hủy
            </button>
          </div>
        </form>
      ) : (
        rows && (
          <>
            <div className="tools">
              <p>
                Danh mục đang dùng chỉ có thể ngừng sử dụng. Dữ liệu cũ vẫn được
                giữ lại.
              </p>
              <button
                disabled={busy}
                onClick={() => {
                  setEdit(null)
                  setNote('')
                }}
              >
                + Thêm {title}
              </button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>{labels[kind]}</th>
                    {priority && <th>SLA</th>}
                    <th>{kind === 'departments' ? 'Tài khoản' : 'Ticket'}</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.name}</strong>
                        <small>{r.code}</small>
                      </td>
                      {priority && <td>{r.slaHours} giờ</td>}
                      <td>{r.usage}</td>
                      <td>
                        <span className={r.isActive ? 'active' : 'locked'}>
                          {r.isActive ? 'Hoạt động' : 'Đã ngừng'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="light"
                          disabled={busy}
                          onClick={() => {
                            setEdit(r)
                            setNote('')
                          }}
                        >
                          Sửa
                        </button>
                        <button
                          disabled={busy}
                          onClick={() =>
                            save('PATCH', r.id, { isActive: !r.isActive })
                          }
                        >
                          {r.isActive ? 'Ngừng sử dụng' : 'Kích hoạt'}
                        </button>
                        {!r.usage && (
                          <button
                            className="light"
                            disabled={busy}
                            onClick={() => {
                              if (confirm('Xóa vĩnh viễn “' + r.name + '”?'))
                                void save('DELETE', r.id)
                            }}
                          >
                            Xóa
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!rows.length && <p>Chưa có {title}.</p>}
          </>
        )
      )}
    </>
  )
}
