import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { uploadResume } from '../api/profile'
import Button from '../components/common/Button'
import ErrorMessage from '../components/common/ErrorMessage'
import Loading from '../components/common/Loading'
import LoadError from '../components/common/LoadError'
import PageHeader from '../components/common/PageHeader'
import Working from '../components/common/Working'
import EvidenceTab from '../components/profile/EvidenceTab'
import ProfileCompleteness from '../components/profile/ProfileCompleteness'
import SourcesTab from '../components/profile/SourcesTab'
import { useAuth } from '../contexts/AuthContext'
import { useProfileData } from '../contexts/ProfileDataContext'
import { useEvidence } from '../hooks/useEvidence'
import { useSetup } from '../hooks/useSetup'
import './ProfilePage.css'

const TABS = [['evidence', 'Evidence'], ['sources', 'Sources']]

const day = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

function ProfilePage() {
  const { user, token } = useAuth()
  const { setResult } = useProfileData()
  const [searchParams] = useSearchParams()
  const tab = searchParams.get('tab') === 'sources' ? 'sources' : 'evidence'
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  // The record itself, and how far each source has got.
  const actions = useEvidence()
  const { evidence, loading, loadError, load, refresh } = actions
  const { setup, error: setupError, reload: reloadSetup } = useSetup()

  // After a source is read: its card, and what it added to the record.
  const reload = () => Promise.all([reloadSetup(), refresh()])

  async function upload(file) {
    if (!file) return
    setUploading(true)
    setUploadError('')
    try {
      const data = await uploadResume(file, token)
      setResult('resume', { ...data, filename: file.name })
      await reload()
    } catch (err) {
      setUploadError(err.message || "Couldn't process this resume. Use a text-based PDF or a .docx file.")
    } finally {
      setUploading(false)
    }
  }

  const updated = evidence?.evidence_updated_at
  const hasResume = setup?.resume.has_resume

  return (
    <div className="page">
      <PageHeader
        title="My profile"
        crumbs={[{ label: 'Profile' }]}
        description={[
          'Everything Polaris knows about you, with the source behind each item.',
          updated && `Last updated ${day(updated)}.`,
        ].filter(Boolean).join(' ')}
        primary={
          <>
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
            <Button
              onClick={() => inputRef.current?.click()}
              disabled={uploading || Boolean(user?.needs_email_confirmation)}
            >
              {uploading ? 'Uploading…' : hasResume === false ? 'Upload resume' : 'Re-upload resume'}
            </Button>
          </>
        }
      />

      {uploading && <Working title="Processing your resume" />}
      <ErrorMessage onRetry={() => inputRef.current?.click()} retryLabel="Choose a file">{uploadError}</ErrorMessage>

      {setup
        ? <ProfileCompleteness setup={setup} />
        : setupError
          ? <LoadError what="your sources" reason={setupError} onRetry={reloadSetup} />
          : <Loading compact what="your sources" />}

      <nav className="prof-tabs" aria-label="Profile sections">
        {TABS.map(([value, label]) => (
          <Link key={value} to={{ search: `?tab=${value}` }} aria-current={tab === value ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </nav>

      {tab === 'sources' ? (
        setup && (
          <>
            <ErrorMessage onRetry={reloadSetup}>{setupError && `Couldn't refresh your sources. ${setupError}`}</ErrorMessage>
            <SourcesTab setup={setup} evidence={evidence} reload={reload} />
          </>
        )
      ) : !evidence ? (
        loading || !loadError
          ? <Loading what="your profile" />
          : <LoadError what="your profile" reason={loadError} onRetry={load} />
      ) : (
        <>
          <ErrorMessage onRetry={load}>{loadError && `Couldn't refresh your profile. ${loadError}`}</ErrorMessage>
          <EvidenceTab evidence={evidence} actions={actions} />
        </>
      )}
    </div>
  )
}

export default ProfilePage
