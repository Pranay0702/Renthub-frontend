import React, { useState } from 'react'
import { errorMessage } from '@/api/axios'
import Dialog from '@/shared/components/Dialog'
import { nepalDay, nepalMoment } from '@/shared/utils/nepalTime'

const LAST_DAY = 60
// Every half hour from 7 am to 7 pm, the hours the server accepts
const TIMES = Array.from({ length: 25 }, (_, i) => `${String(7 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
const timeLabel = (time) => {
  const hour = Number(time.slice(0, 2))
  return `${hour % 12 || 12}:${time.slice(3)} ${hour < 12 ? 'am' : 'pm'}`
}

/** Asks for a day, a time and a note. Stays open with the reason when `onSubmit` fails. */
export default function VisitTimeDialog({ title, intro, notePlaceholder, submitLabel, onSubmit, onClose }) {
  const [day, setDay] = useState(nepalDay(1))
  const [time, setTime] = useState('11:00')
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!day) return setError('Choose a day')
    setSending(true)
    try {
      await onSubmit(nepalMoment(day, time), note.trim() || undefined)
      onClose()
    } catch (err) {
      setError(errorMessage(err, 'This did not work. Please try again.'))
      setSending(false)
    }
  }

  return (
    <Dialog title={title} onClose={onClose} busy={sending}>
      <form onSubmit={handleSubmit} noValidate>
        <p className="muted">{intro}</p>
        <div className="row g-2">
          <div className="col-7">
            <label className="form-label" htmlFor="visit-day">Day</label>
            <input id="visit-day" type="date" className="form-control" min={nepalDay()} max={nepalDay(LAST_DAY)} value={day}
              onChange={e => { setDay(e.target.value); setError('') }} />
          </div>
          <div className="col-5">
            <label className="form-label" htmlFor="visit-time">Time</label>
            <select id="visit-time" className="form-select" value={time} onChange={e => { setTime(e.target.value); setError('') }}>
              {TIMES.map(t => <option key={t} value={t}>{timeLabel(t)}</option>)}
            </select>
          </div>
        </div>
        <label className="form-label mt-3" htmlFor="visit-note">Note (optional)</label>
        <textarea id="visit-note" className="form-control" rows={2} maxLength={500} value={note} placeholder={notePlaceholder} onChange={e => setNote(e.target.value)} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="d-flex gap-2 justify-content-end mt-4">
          <button type="button" className="btn-rh btn-rh-ghost" onClick={onClose} disabled={sending}>Cancel</button>
          <button type="submit" className="btn-rh btn-rh-primary" disabled={sending}>{sending ? 'Sending...' : submitLabel}</button>
        </div>
      </form>
    </Dialog>
  )
}
