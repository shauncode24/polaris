import EmptyState from '../common/EmptyState'
import ScoreRing from '../common/ScoreRing'
import Panel from './Panel'

// The AI review's first fix, or the most urgent of the analysis's suggestions.
function topFix({ latest_review: review, latest_analysis: analysis }) {
  const suggestions = analysis?.suggestions || []
  return review?.top_priority_fixes?.[0]
    || (suggestions.find((item) => item.priority === 'high') || suggestions[0])?.title
}

function Score({ resume }) {
  const analysis = resume.latest_analysis
  const version = resume.versions?.find((item) => item.is_current)?.version
  const fix = topFix(resume)
  return (
    <>
      <div className="home-score">
        <ScoreRing value={analysis.overall_score} label="ATS score" />
        <div className="home-score__detail">
          <h3>ATS score</h3>
          <p>{[analysis.grade && `Grade ${analysis.grade}`, analysis.label].filter(Boolean).join(' · ')}</p>
          <p className="home-note">{[resume.current_resume.filename, version].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      {fix && (
        <div>
          <h3 className="home-subheading">Top fix</h3>
          <p>{fix}</p>
        </div>
      )}
    </>
  )
}

function ResumeHealthCard({ resume }) {
  return (
    <Panel title="Resume health" to="/resume" linkLabel="Open resume">
      {!resume.has_resume ? (
        <EmptyState compact message="No resume yet." ctaLabel="Upload resume" ctaTo="/build-profile?step=sources" />
      ) : resume.latest_analysis?.overall_score == null ? (
        <EmptyState compact message="Your resume hasn't been scored yet. Run an analysis on the Resume page." ctaLabel="Score my resume" ctaTo="/resume" />
      ) : (
        <Score resume={resume} />
      )}
    </Panel>
  )
}

export default ResumeHealthCard
