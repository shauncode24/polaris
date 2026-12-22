import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../../contexts/ToastContext'
import Button from '../common/Button'
import Card from '../common/Card'
import Chip from '../common/Chip'
import Field from '../common/Field'
import ItemList from '../common/ItemList'
import { NOT_ENOUGH } from './coachText'

const JOB_SOURCES = {
  primary: 'Written for your primary target job.',
  goal: "Written for your active goal's job.",
}

function Warning({ title, items, children }) {
  return (
    <details className="coach-warning" open>
      <summary><Chip tone="warning">{title}</Chip></summary>
      <p>{children}</p>
      <ItemList items={items} />
    </details>
  )
}

// What to check before saying this aloud.
function Warnings({ answer }) {
  const {
    possible_fabricated_entities: names = [],
    unverifiable_claims: claims = [],
    uses_flagged_project: flagged = false,
  } = answer.grounding ?? {}
  const thin = answer.claims_needing_verification ?? []
  const profile = <Link className="sec-link" to="/profile">your profile</Link>
  return (
    <>
      {names.length > 0 && (
        <Warning title="Names that may be made up" items={names}>These are not in {profile}. Take out any that are wrong.</Warning>
      )}
      {claims.length > 0 && (
        <Warning title="Check these before you say them" items={claims}>Nothing in {profile} says this.</Warning>
      )}
      {thin.length > 0 && (
        <Warning title="Needs more evidence" items={thin}>The coach found little to support these. Add numbers or details to {profile}.</Warning>
      )}
      {flagged && (
        <p className="sec-actions">
          <Chip tone="warning">Uses a project with claims to check</Chip>
          <Link className="sec-link" to="/projects">Open Projects</Link>
        </p>
      )}
    </>
  )
}

function CorrectionForm({ onSubmit, onClose }) {
  const [text, setText] = useState('')
  function submit(event) {
    event.preventDefault()
    onSubmit(text.trim())
    onClose()
  }
  return (
    <form className="sec-group" onSubmit={submit}>
      <Field label="What was wrong?" hint="For example: I wasn't the lead, I was one of three developers.">
        <textarea rows={2} maxLength={4000} value={text} onChange={(event) => setText(event.target.value)} autoFocus required />
      </Field>
      <div className="sec-actions">
        <Button type="submit" size="sm" disabled={!text.trim()}>Submit correction</Button>
        <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}

function NotEnough({ answer }) {
  const [title, detail] = NOT_ENOUGH[answer.insufficient_context_reason] ?? NOT_ENOUGH.model_declined
  return (
    <div className="sec-group">
      <h3>{title}</h3>
      <p>{(answer.insufficient_context_reason !== 'grounding_rejected' && answer.context_note) || detail}</p>
      <Link className="sec-link" to="/profile">Open My profile</Link>
    </div>
  )
}

function Answer({ answer, busy, onAsk, onCorrect }) {
  const toast = useToast()
  const [short, setShort] = useState(false)
  const [correcting, setCorrecting] = useState(false)
  const text = short ? answer.answer_short : answer.answer

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      toast({ title: 'Answer copied.' })
    } catch {
      toast({ title: "Couldn't copy.", detail: 'Select the text and copy it instead.', tone: 'error' })
    }
  }

  return (
    <Card as="article" className="sec coach-answer">
      <div className="sec__head">
        <h3>{answer.insufficient_context ? 'Polaris coach' : 'Model answer and coaching'}</h3>
        {answer.correction_of && <Chip tone="success">Revised</Chip>}
      </div>
      {JOB_SOURCES[answer.job_context_source] && <p className="sec-note">{JOB_SOURCES[answer.job_context_source]}</p>}
      {answer.insufficient_context && <NotEnough answer={answer} />}
      {text && (
        <>
          <p className="coach-answer__text">{text}</p>
          <div className="sec-actions">
            <Button type="button" variant="outline" size="sm" onClick={copy}>Copy</Button>
            {answer.answer_short && (
              <Button type="button" variant="outline" size="sm" onClick={() => setShort(!short)}>
                {short ? 'Show the full answer' : 'Show a short version'}
              </Button>
            )}
          </div>
        </>
      )}
      <Warnings answer={answer} />
      <ItemList title="From your own work" items={answer.stories_used} tags />
      <ItemList title="What it shows" items={answer.competencies?.map((name) => name.replace(/_/g, ' '))} tags />
      <ItemList title="Coaching" items={answer.coaching?.map((item) => <><strong>{item.focus}:</strong> {item.note}</>)} />
      {answer.suggested_action && (
        <div className="sec-group">
          <h3>Worth knowing</h3>
          <p>{answer.suggested_action}</p>
          <Link className="sec-link" to="/profile">Open My profile</Link>
        </div>
      )}
      {answer.follow_up_questions?.length > 0 && (
        <div className="sec-group">
          <h3>They may ask next</h3>
          <div className="choices">
            {answer.follow_up_questions.map((question) => (
              <button key={question} type="button" disabled={busy} onClick={() => onAsk(question)}>{question}</button>
            ))}
          </div>
        </div>
      )}
      {!answer.insufficient_context && answer.response_id && (correcting
        ? <CorrectionForm onSubmit={onCorrect} onClose={() => setCorrecting(false)} />
        : (
          <div>
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setCorrecting(true)}>That&apos;s not quite right</Button>
          </div>
        ))}
    </Card>
  )
}

export default Answer
