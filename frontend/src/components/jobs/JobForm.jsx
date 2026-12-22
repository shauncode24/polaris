import { useRef, useState } from 'react'
import Button from '../common/Button'
import ErrorMessage from '../common/ErrorMessage'
import Field from '../common/Field'
import '../common/Section.css'
import { IconCloudUpload } from '../icons/OnboardingIcons'
import './JobForm.css'

const MAX_CHARACTERS = 50_000
const MAX_BYTES = 10 * 1024 * 1024

// Takes a job description as text or a PDF. `extra` goes above the button.
function JobForm({ onSubmit, loading, disabled, note, extra, submitLabel = 'Extract', workingLabel = 'Extracting…' }) {
  const [fromPdf, setFromPdf] = useState(false)
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [problem, setProblem] = useState('')
  const inputRef = useRef(null)

  function choose(chosen) {
    if (!chosen) return
    if (chosen.type !== 'application/pdf') setProblem('Please choose a PDF file.')
    else if (chosen.size > MAX_BYTES) setProblem('File exceeds the maximum allowed size of 10MB.')
    else { setProblem(''); setFile(chosen) }
  }

  function submit(event) {
    event.preventDefault()
    if (fromPdf ? !file : !text.trim()) {
      setProblem(fromPdf ? 'Choose a PDF to upload.' : 'Paste a job description first.')
      return
    }
    setProblem('')
    onSubmit({ mode: fromPdf ? 'pdf' : 'text', text, file, company: company.trim(), role: role.trim() })
  }

  return (
    <form className="job-form" onSubmit={submit}>
      <div className="choices" role="group" aria-label="How to add the description">
        <button type="button" aria-pressed={!fromPdf} onClick={() => setFromPdf(false)}>Paste text</button>
        <button type="button" aria-pressed={fromPdf} onClick={() => setFromPdf(true)}>Upload PDF</button>
      </div>

      {fromPdf ? (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            hidden
            onChange={(event) => { choose(event.target.files?.[0]); event.target.value = '' }}
          />
          <button
            type="button"
            className="job-form__drop"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); choose(event.dataTransfer.files?.[0]) }}
            onClick={() => inputRef.current.click()}
          >
            <IconCloudUpload size={22} />
            <strong>{file ? file.name : 'Drop a PDF here, or click to browse'}</strong>
            <span>{file ? 'Click to choose a different file' : 'Up to 10 MB'}</span>
          </button>
        </>
      ) : (
        <Field
          label="Job description"
          hint={`${text.length.toLocaleString('en-GB')} of ${MAX_CHARACTERS.toLocaleString('en-GB')} characters`}
        >
          <textarea
            rows={12}
            maxLength={MAX_CHARACTERS}
            placeholder="Paste the full job description here…"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </Field>
      )}

      <div className="field-row">
        <Field label="Company" optional hint="Filled in if left blank">
          <input value={company} maxLength={200} onChange={(event) => setCompany(event.target.value)} />
        </Field>
        <Field label="Role" optional hint="Filled in if left blank">
          <input value={role} maxLength={200} onChange={(event) => setRole(event.target.value)} />
        </Field>
      </div>

      {extra}
      {note && <p className="sec-note">{note}</p>}
      <ErrorMessage>{problem}</ErrorMessage>
      <Button type="submit" disabled={loading || disabled}>{loading ? workingLabel : submitLabel}</Button>
    </form>
  )
}

export default JobForm
