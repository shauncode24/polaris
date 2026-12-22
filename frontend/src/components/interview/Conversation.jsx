import { useEffect, useRef, useState } from 'react'
import Button from '../common/Button'
import ErrorMessage from '../common/ErrorMessage'
import Working from '../common/Working'
import Answer from './Answer'
import { STARTERS } from './coachText'

function Turn({ turn, busy, onAsk, onCorrect, onRetry }) {
  return (
    <li>
      {(turn.correction || !turn.answer?.correction_of) && (
        <p className="coach-question">
          {turn.correction && <strong>Correction: </strong>}
          {turn.correction ?? turn.question}
        </p>
      )}
      {turn.answer && (
        <Answer answer={turn.answer} busy={busy} onAsk={onAsk} onCorrect={(text) => onCorrect(turn.answer, text)} />
      )}
      {turn.running && <Working title="Coaching your answer" />}
      {turn.error && <ErrorMessage onRetry={() => onRetry(turn)}>{turn.error}</ErrorMessage>}
    </li>
  )
}

// Questions and answers in order, with the box for the next question below.
function Conversation({ turns, busy, onAsk, onCorrect, onRetry }) {
  const [text, setText] = useState('')
  const endRef = useRef(null)
  const count = turns.length
  useEffect(() => {
    // The newest question goes to the top, so that its answer is read from the start.
    if (count > 0) endRef.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [count])

  function submit(event) {
    event.preventDefault()
    if (busy || !text.trim()) return
    onAsk(text.trim())
    setText('')
  }

  return (
    <section className="coach-conversation" aria-label="Conversation">
      {count === 0 ? (
        <div className="coach-start">
          <h2>What would you like to practise?</h2>
          <p>Ask any interview question. You get an answer built from your own work, and notes on how to say it.</p>
          <div className="choices">
            {STARTERS.map((question) => <button key={question} type="button" onClick={() => onAsk(question)}>{question}</button>)}
          </div>
        </div>
      ) : (
        <ol className="coach-turns" ref={endRef} aria-live="polite">
          {turns.map((turn) => (
            <Turn key={turn.id} turn={turn} busy={busy} onAsk={onAsk} onCorrect={onCorrect} onRetry={onRetry} />
          ))}
        </ol>
      )}
      <form className="coach-ask" onSubmit={submit}>
        <textarea
          rows={2}
          maxLength={4000}
          aria-label="Interview question"
          placeholder="Ask an interview question…"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event)
          }}
        />
        <Button type="submit" disabled={busy || !text.trim()}>Send</Button>
      </form>
    </section>
  )
}

export default Conversation
