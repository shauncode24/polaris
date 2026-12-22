import { useCallback, useState } from 'react'
import { getProjectIntelligence, getProjectInterviewQuestions } from '../../api/projects'
import { useAuth } from '../../contexts/AuthContext'
import { useReport } from '../../hooks/useReport'
import AiChip from '../common/AiChip'
import Button from '../common/Button'
import Chip from '../common/Chip'
import ErrorMessage from '../common/ErrorMessage'
import ExpandRow from '../common/ExpandRow'
import Field from '../common/Field'
import ReportState from '../common/ReportState'
import Section from '../common/Section'
import Working from '../common/Working'

// [label, what the model is asked]
const STYLES = [
  ['Explain simply', "Explain this project in plain terms, like you're describing it to a non-technical person."],
  ['Technical deep dive', 'Give me a technical deep dive, including the hardest engineering decision made.'],
  ['Architecture review', "Walk me through the architecture — strengths, weaknesses, and what you'd improve given more time."],
  ['Behavioural story', 'What behavioural stories (ownership, conflict, failure) does this project let me tell?'],
  ['System design', 'Turn this into a system design interview question and answer it the way it was built.'],
  ['Recruiter view', 'What would a recruiter ask about this in a 20-second resume skim?'],
  ['Custom', ''],
]
const DIFFICULTY = { easy: ['success', 'Easy'], medium: ['neutral', 'Medium'], hard: ['warning', 'Hard'] }

function Answer({ report, onAgain, running }) {
  if (report.insufficient_context) return <p>{report.context_note || 'There is not enough on this project to answer that.'}</p>
  const parts = [
    ['Strongest decision', report.strongest_technical_decision], ['Weakest point', report.weakest_point],
    [`Compared with ${report.comparison_target}`, report.comparison_notes],
  ]
  return (
    <>
      <div><AiChip degraded={report.analysis_degraded} /></div>
      <p>{report.explanation}</p>
      {parts.filter(([, text]) => text).map(([title, text]) => <div key={title} className="sec-group"><h3>{title}</h3><p>{text}</p></div>)}
      <div><Button variant="outline" size="sm" onClick={onAgain} disabled={running}>Write another</Button></div>
    </>
  )
}

function Explain({ project }) {
  const { token } = useAuth()
  const [style, setStyle] = useState(0)
  const [custom, setCustom] = useState('')
  const [compare, setCompare] = useState('')
  const [report, setReport] = useState(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const isCustom = style === STYLES.length - 1
  const framing = isCustom ? custom.trim() : STYLES[style][1]

  async function run(regenerate) {
    setRunning(true)
    setError('')
    try {
      setReport(await getProjectIntelligence(token, project.id, { framing, comparisonTarget: compare.trim() || undefined, regenerate }))
    } catch (err) {
      setError(`Something went wrong writing the explanation. ${err.message}`)
    } finally {
      setRunning(false)
    }
  }

  return (
    <Section title="Practise explaining it">
      <form className="sec-stack" onSubmit={(event) => { event.preventDefault(); run(false) }}>
        <div className="choices" role="group" aria-label="Style">
          {STYLES.map(([label], i) => (
            <button key={label} type="button" aria-pressed={style === i} onClick={() => setStyle(i)}>{label}</button>
          ))}
        </div>
        {isCustom && (
          <Field label="What do you want to be able to explain?">
            <textarea rows={2} value={custom} onChange={(event) => setCustom(event.target.value)} />
          </Field>
        )}
        <div className="field-row" style={{ alignItems: 'end' }}>
          <Field label="Compare with" optional>
            <input placeholder="Another tool or product" value={compare} onChange={(event) => setCompare(event.target.value)} />
          </Field>
          <Button type="submit" disabled={running || !framing}>{running ? 'Writing…' : 'Generate'}</Button>
        </div>
      </form>
      {running && <Working title="Writing the explanation" />}
      <ErrorMessage onRetry={() => run(false)}>{error}</ErrorMessage>
      {report && <Answer report={report} running={running} onAgain={() => run(true)} />}
    </Section>
  )
}

function Questions({ project }) {
  const { token } = useAuth()
  const state = useReport(useCallback((regenerate) => getProjectInterviewQuestions(token, project.id, regenerate), [token, project.id]))
  const { report, running, run } = state
  return (
    <>
      <ReportState state={state} what="the questions" title="Writing interview questions" />
      {report && (
        <Section title="Questions you may be asked" side={<AiChip degraded={report.analysis_degraded} />}>
          <ul className="sec-rows">
            {report.questions.map((item) => {
              const [tone, label] = DIFFICULTY[item.difficulty] ?? ['neutral', item.difficulty]
              return (
                <ExpandRow
                  key={item.question}
                  title={item.question}
                  facts={item.grounded_in && `Based on ${item.grounded_in}`}
                  end={<Chip tone={tone}>{label}</Chip>}
                />
              )
            })}
          </ul>
          <div><Button variant="outline" size="sm" onClick={() => run(true)} disabled={running}>Write new questions</Button></div>
        </Section>
      )}
    </>
  )
}

function InterviewTab({ project }) {
  return (
    <>
      <Explain project={project} />
      <Questions project={project} />
    </>
  )
}

export default InterviewTab
