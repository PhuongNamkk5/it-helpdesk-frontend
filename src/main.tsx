import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

function App() {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')

  async function check() {
    setStatus('loading')
    try {
      const response = await fetch('/api/v1/health', { signal: AbortSignal.timeout(5000) })
      const data = await response.json()
      setStatus(response.ok && data.service === 'it-helpdesk' && data.status === 'ok' ? 'ok' : 'error')
    } catch {
      setStatus('error')
    }
  }

  useEffect(() => { void check() }, [])

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:py-24">
      <header className="flex items-center gap-3 font-bold">
        <span className="rounded-xl bg-teal-700 p-3 text-white">IT</span>
        Helpdesk
        <span className="ml-auto font-mono text-xs text-slate-500">SPRINT 01</span>
      </header>
      <h1 className="mt-16 text-3xl font-bold tracking-tight sm:text-4xl">Trạng thái hệ thống</h1>
      <p className="mt-3 text-slate-600">Kiểm tra kết nối giữa giao diện React và máy chủ Express.</p>
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-semibold">Máy chủ API</h2>
          <span role="status" className={'rounded-full px-4 py-2 text-sm font-medium ' +
            (status === 'ok' ? 'bg-teal-50 text-teal-800' : status === 'error' ? 'bg-red-50 text-red-800' : 'bg-slate-100')}>
            {status === 'ok' ? 'Đã kết nối' : status === 'error' ? 'Không thể kết nối' : 'Đang kiểm tra…'}
          </span>
        </div>
        <a href="/api/v1/health" className="mt-4 block font-mono text-sm text-teal-800 underline">GET /api/v1/health</a>
        {status === 'error' && <p className="mt-4">Kiểm tra tiến trình Express ở cổng 3000 rồi thử lại.</p>}
        <button onClick={check} disabled={status === 'loading'} className="mt-8 cursor-pointer rounded-lg bg-slate-900 px-5 py-3 font-medium text-white hover:bg-teal-800 disabled:opacity-50">Kiểm tra lại</button>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
