import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import { getLandlordVisits, getMyVisits, updateVisit } from '@/services/visitService'
import { useConfirm } from '@/shared/components/ConfirmProvider'
import { notifyError, notifySuccess } from '@/shared/utils/toast'
import { isOpenVisit } from '@/shared/utils/visitStatus'
import VisitCard from '../components/VisitCard'
import VisitTimeDialog from '../components/VisitTimeDialog'

const TABS = [['upcoming', 'Upcoming'], ['past', 'Past']]

export default function VisitsPage({ landlord = false }) {
  const confirm = useConfirm()
  const [visits, setVisits] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('upcoming')
  const [busyId, setBusyId] = useState(null)
  const [moving, setMoving] = useState(null)

  const load = useCallback(() => (landlord ? getLandlordVisits() : getMyVisits())
    .then(setVisits)
    .catch(err => notifyError(errorMessage(err, 'Could not load your visits')))
    .finally(() => setLoading(false)), [landlord])

  useEffect(() => { load() }, [load])

  const change = async (visit, status, message) => {
    setBusyId(visit.id)
    try {
      await updateVisit(visit.id, status)
      notifySuccess(message)
    } catch (err) {
      notifyError(errorMessage(err, 'Could not change this visit'))
    } finally {
      await load() // also after a failure: the other person may have changed it first
      setBusyId(null)
    }
  }

  const accept = (visit) => change(visit, 'ACCEPTED', 'Visit confirmed')

  const decline = async (visit) => {
    if (await confirm({ title: 'Decline this visit?', message: `${visit.studentName} will be told. You can also suggest another time.`, confirmLabel: 'Decline visit', variant: 'danger' })) {
      change(visit, 'DECLINED', 'Visit declined')
    }
  }

  const cancel = async (visit) => {
    const other = landlord ? visit.studentName : visit.landlordName
    if (await confirm({ title: 'Cancel this visit?', message: `${other} will be told.`, confirmLabel: 'Yes, cancel it', variant: 'danger' })) {
      change(visit, 'CANCELLED', 'Visit cancelled')
    }
  }

  const propose = async (visitAt, note) => {
    await updateVisit(moving.id, 'PROPOSED', { visitAt, note })
    notifySuccess(`${moving.studentName} has been asked about the new time`)
    load()
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  // The server sends the latest first; for what is still to come, the next one matters most
  const lists = { upcoming: visits.filter(isOpenVisit).reverse(), past: visits.filter(v => !isOpenVisit(v)) }
  const shown = lists[tab]

  return (
    <div className="container page" style={{ maxWidth: 980 }}>
      <header className="page-head">
        <div>
          <h1>Visits</h1>
          <p>{landlord ? 'Students who want to see your homes. All times are in Nepal time.' : 'Homes you are going to see. All times are in Nepal time.'}</p>
        </div>
      </header>

      <div className="tabs" role="group" aria-label="Which visits">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>{label} ({lists[key].length})</button>
        ))}
      </div>

      {shown.length === 0 && (
        <div className="panel empty">
          <i className="bi bi-calendar2-week" />
          <h3>{tab === 'past' ? 'No past visits' : 'No visits planned'}</h3>
          <p>{landlord ? 'When a student asks to see a home, you can answer here.' : 'Open a home and press Book a visit to see it before you rent.'}</p>
          {!landlord && <Link to="/search" className="btn-rh btn-rh-primary">Browse homes</Link>}
        </div>
      )}
      {shown.map(visit => (
        <VisitCard key={visit.id} visit={visit} landlord={landlord} busy={busyId === visit.id}
          onAccept={accept} onDecline={decline} onPropose={setMoving} onCancel={cancel} />
      ))}

      {moving && (
        <VisitTimeDialog title="Suggest another time" submitLabel="Send suggestion"
          intro={`${moving.studentName} can accept this time or cancel the visit.`}
          notePlaceholder="For example: I am at work until 5 pm" onSubmit={propose} onClose={() => setMoving(null)} />
      )}
    </div>
  )
}
