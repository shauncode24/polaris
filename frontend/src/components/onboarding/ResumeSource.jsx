import { useRef, useState } from 'react'
import { uploadResume } from '../../api/profile'
import { useAuth } from '../../contexts/AuthContext'
import { useProfileData } from '../../contexts/ProfileDataContext'
import Button from '../common/Button'
import ErrorMessage from '../common/ErrorMessage'
import Working from '../common/Working'
import ConfirmFirst from './ConfirmFirst'
import { count } from './count'
import SourceCard from './SourceCard'

const shown = (items = []) => items.filter((item) => !item.is_hidden).length

// What is on the profile now, from all sources.
function summary(evidence) {
  if (!evidence || evidence.error) return null
  return [
    count(shown(evidence.experiences), 'experience'),
    count(shown(evidence.projects), 'project'),
    count(shown(evidence.education), 'education entry', 'education entries'),
    count(shown(evidence.skills), 'skill'),
  ].join(' · ')
}

function ResumeSource({ resume, evidence, reload, onBusy }) {
  const { token, user } = useAuth()
  const { setResult } = useProfileData()
  const inputRef = useRef(null)
  const [fileName, setFileName] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [over, setOver] = useState(false)
  const blocked = Boolean(user?.needs_email_confirmation)
  const uploaded = resume.has_resume
  const found = summary(evidence)

  async function upload(file) {
    if (!file || uploading || blocked) return
    setFileName(file.name)
    setUploading(true)
    onBusy(true)
    setError('')
    try {
      const data = await uploadResume(file, token)
      setResult('resume', { ...data, filename: file.name })
      await reload()
    } catch (err) {
      setError(err.message || "Couldn't process this resume. Use a text-based PDF or a .docx file.")
    } finally {
      setUploading(false)
      onBusy(false)
    }
  }

  const choose = () => inputRef.current?.click()

  return (
    <SourceCard title="Resume" required connected={uploaded && 'Uploaded'} aside="PDF or DOCX, up to 10 MB">
      <ConfirmFirst action="upload your resume" />
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx"
        hidden
        onChange={(event) => {
          upload(event.target.files?.[0])
          event.target.value = '' // so the same file can be chosen again
        }}
      />

      {uploading ? (
        <>
          <p className="onb-file__name">{fileName}</p>
          <Working title="Reading your resume" />
        </>
      ) : uploaded ? (
        <div className="onb-file">
          <div>
            <p className="onb-file__name">{resume.current_resume.filename}</p>
            {found && <p className="onb-hint">On your profile: {found}</p>}
          </div>
          <Button type="button" variant="outline" size="sm" onClick={choose} disabled={blocked}>Re-upload</Button>
        </div>
      ) : (
        <div
          className={`onb-drop ${over ? 'onb-drop--over' : ''}`}
          onDragOver={(event) => { event.preventDefault(); setOver(!blocked) }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault()
            setOver(false)
            upload(event.dataTransfer.files?.[0])
          }}
        >
          <strong>Drop your resume here</strong>
          <span>or choose a file from your computer</span>
          <Button type="button" variant="outline" size="sm" onClick={choose} disabled={blocked}>Choose file</Button>
        </div>
      )}

      <ErrorMessage>{error}</ErrorMessage>
      {!uploaded && <p className="onb-hint">A successful upload is needed before you can continue.</p>}
    </SourceCard>
  )
}

export default ResumeSource
