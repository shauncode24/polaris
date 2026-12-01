import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import Button from '../common/Button'
import { skillName } from '../common/skillName'

const LEVELS = { high: 'High confidence', medium: 'Medium confidence', low: 'Low confidence' }

// What is behind one skill. A modal dialog, so focus stays inside it and
// returns to the skill when it closes.
function SkillDrawer({ skill, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])
  const close = () => ref.current.close()

  return (
    // A click on the dialog itself, not on its contents, is a click outside.
    <dialog
      ref={ref}
      className="home-drawer"
      aria-labelledby="home-drawer-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) close() }}
    >
      <div className="home-drawer__body">
        <h2 id="home-drawer-title">{skillName(skill.skill)}</h2>
        <p className="home-note">{LEVELS[skill.label]}</p>
        <h3>Where it comes from</h3>
        <ul>
          {skill.sources.map((source) => <li key={source}>{source}</li>)}
        </ul>
        {skill.confidence_flags.length > 0 && (
          <>
            <h3>Warnings</h3>
            <ul className="home-drawer__warnings">
              {skill.confidence_flags.map((flag) => <li key={flag}>{flag}</li>)}
            </ul>
          </>
        )}
        <div className="home-actions">
          <Button as={Link} to="/profile">Open in profile</Button>
          <Button type="button" variant="outline" onClick={close}>Close</Button>
        </div>
      </div>
    </dialog>
  )
}

export default SkillDrawer
