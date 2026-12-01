import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useProfileData } from '../contexts/ProfileDataContext'
import { uploadResume, getProfileData, reviewEvidenceItem, setSkillVisibility } from '../api/profile'
import { confirmProjectLink, unlinkProject } from '../api/projects'
import ProfileCompletenessBar from '../components/profile/ProfileCompletenessBar'
import BasicInfoCard from '../components/profile/BasicInfoCard'
import SkillsEvidenceCard from '../components/profile/SkillsEvidenceCard'
import ResumeCard from '../components/profile/ResumeCard'
import ExperiencesCard from '../components/profile/ExperiencesCard'
import ProjectsCard from '../components/profile/ProjectsCard'
import EducationCard from '../components/profile/EducationCard'
import CertificatesCard from '../components/profile/CertificatesCard'
import GitHubSyncCard from '../components/profile/GitHubSyncCard'
import LeetCodeSyncCard from '../components/profile/LeetCodeSyncCard'
import LinkedInImportPanel from '../components/profile/LinkedInImportPanel'
import NotesCard from '../components/profile/NotesCard'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import ErrorMessage from '../components/common/ErrorMessage'
import LoadError from '../components/common/LoadError'
import Working from '../components/common/Working'
import './ProfilePage.css'

function ProfilePage() {
  const { user, token } = useAuth()
  const { results, setResult } = useProfileData()
  const reuploadRef = useRef(null)

  // The evidence record as the server holds it: what Polaris knows about
  // the user and where each item came from. Every card below reads this, not
  // browser-local state, so it is the same on every device and after every sync.
  const [evidence, setEvidence] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  const refreshEvidence = useCallback(async () => {
    try {
      setEvidence(await getProfileData(token))
      setLoadError('')
    } catch (err) {
      setLoadError(err.message || 'Could not load your profile.')
    }
  }, [token])

  const loadEvidence = useCallback(() => {
    setProfileLoading(true)
    setLoadError('')
    refreshEvidence().finally(() => setProfileLoading(false))
  }, [refreshEvidence])

  useEffect(() => { loadEvidence() }, [loadEvidence])

  // Confirm / edit / hide one item, then swap the server's version into the page.
  async function handleReview(kind, id, action, fields) {
    const updated = await reviewEvidenceItem(token, kind, id, action, fields)
    setEvidence((current) => ({
      ...current,
      [kind]: current[kind].map((item) => (item.id === id ? updated : item)),
    }))
  }

  async function handleSkillVisibility(skill, hidden) {
    await setSkillVisibility(token, skill, hidden)
    await refreshEvidence()  // hiding or restoring changes confidence readings, so reload them
  }

  async function handleLinkProject(projectId, repoName) {
    await confirmProjectLink(token, projectId, repoName)
    await refreshEvidence()
  }

  async function handleDismissLink(projectId) {
    await unlinkProject(token, projectId)
    await refreshEvidence()
  }

  async function handleReuploadResume(file) {
    if (!file) return
    setUploading(true)
    setUploadError('')
    try {
      const data = await uploadResume(file, token)
      setResult('resume', { ...data, filename: file.name })
      await refreshEvidence()
    } catch (err) {
      setUploadError(err.message || "Couldn't process this resume. Use a text-based PDF or a .docx file.")
    } finally {
      setUploading(false)
    }
  }

  // Nothing to show: say so, rather than four cards that look empty.
  const unavailable = !profileLoading && !evidence && Boolean(loadError)

  return (
    <div className="page">
      <PageHeader
        title="My profile"
        crumbs={[{ label: 'Profile' }]}
        description="Everything Polaris knows about you."
        primary={
          <>
            <input
              ref={reuploadRef}
              type="file"
              accept=".pdf,.docx"
              hidden
              onChange={(e) => {
                handleReuploadResume(e.target.files?.[0])
                e.target.value = '' // so the same file can be chosen again
              }}
            />
            <Button onClick={() => reuploadRef.current?.click()} disabled={uploading}>
              {uploading ? 'Uploading…' : 'Re-upload resume'}
            </Button>
          </>
        }
      />

      {uploading && <Working title="Processing your resume" />}
      <ErrorMessage onRetry={() => reuploadRef.current?.click()} retryLabel="Choose a file">{uploadError}</ErrorMessage>

      {/* Completeness bar */}
      <ProfileCompletenessBar results={results} />

      {/* Two-column layout */}
      <div className="profile-columns">
        {/* Left column */}
        <div className="profile-col profile-col--left">
          <BasicInfoCard user={user} results={results} />
          <ResumeCard
            result={results.resume}
            onSuccess={(data) => {
              setResult('resume', data)
              refreshEvidence()
            }}
          />
          {unavailable ? (
            <LoadError what="your profile" reason={loadError} onRetry={loadEvidence} />
          ) : (
            <>
              <ErrorMessage onRetry={loadEvidence}>{loadError && `Couldn't refresh your profile. ${loadError}`}</ErrorMessage>
              <ExperiencesCard
                experiences={evidence?.experiences}
                loading={profileLoading}
                onReview={handleReview}
              />
              <ProjectsCard
                projects={evidence?.projects}
                pendingLinks={evidence?.pending_repo_links}
                loading={profileLoading}
                onReview={handleReview}
                onLink={handleLinkProject}
                onDismissLink={handleDismissLink}
              />
              <EducationCard
                education={evidence?.education}
                loading={profileLoading}
                onReview={handleReview}
              />
            </>
          )}
        </div>

        {/* Right column */}
        <div className="profile-col profile-col--right">
          {!unavailable && (
            <SkillsEvidenceCard
              skills={evidence?.skills}
              loading={profileLoading}
              onSetVisibility={handleSkillVisibility}
            />
          )}
          <CertificatesCard
            certificates={results.certificates || []}
            onChange={(certs) => setResult('certificates', certs)}
          />
          <GitHubSyncCard
            result={results.github}
            onSuccess={(data) => {
              setResult('github', data)
              refreshEvidence()  // the sync adds GitHub-only projects
            }}
          />
          <LeetCodeSyncCard
            result={results.leetcode}
            onSuccess={(data) => setResult('leetcode', data)}
          />
          <LinkedInImportPanel onImported={refreshEvidence} />
          <NotesCard />
        </div>
      </div>
    </div>
  )
}

export default ProfilePage
