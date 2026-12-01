import { useState } from 'react'
import { Link } from 'react-router-dom'
import EmptyState from '../common/EmptyState'
import { skillName } from '../common/skillName'
import Panel from './Panel'
import SkillDrawer from './SkillDrawer'

const GROUPS = [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']]
const SHOWN = 6

function SkillsCard({ skills }) {
  const [selected, setSelected] = useState(null)
  const visible = skills.filter((skill) => !skill.is_hidden)

  return (
    <Panel title="Skills by confidence" to="/profile" linkLabel="All skills">
      {visible.length === 0 ? (
        <EmptyState compact message="No skills yet. Upload a resume to find them." ctaLabel="Upload resume" ctaTo="/build-profile?step=sources" />
      ) : (
        GROUPS.map(([level, title]) => {
          const group = visible.filter((skill) => skill.label === level)
          return (
            <div key={level} className={`home-level home-level--${level}`}>
              <div className="home-line">
                <h3>{title}</h3>
                <span className="home-note">{group.length} {group.length === 1 ? 'skill' : 'skills'}</span>
              </div>
              <div className="home-bar" aria-hidden="true">
                <i style={{ width: `${(group.length / visible.length) * 100}%` }} />
              </div>
              {group.length > 0 && (
                <ul className="home-skills">
                  {group.slice(0, SHOWN).map((skill) => (
                    <li key={skill.skill}>
                      <button type="button" aria-haspopup="dialog" onClick={() => setSelected(skill)}>
                        {skillName(skill.skill)}
                      </button>
                    </li>
                  ))}
                  {group.length > SHOWN && (
                    <li><Link className="home-link" to="/profile">{group.length - SHOWN} more</Link></li>
                  )}
                </ul>
              )}
            </div>
          )
        })
      )}
      {selected && <SkillDrawer skill={selected} onClose={() => setSelected(null)} />}
    </Panel>
  )
}

export default SkillsCard
