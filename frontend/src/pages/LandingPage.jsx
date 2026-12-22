import { Link } from 'react-router-dom'
import Button from '../components/common/Button'
import Chip from '../components/common/Chip'
import { IconChat, IconDocument, IconTarget, IconUser } from '../components/icons/Icons'
import Logo from '../components/layout/Logo'
import { useAuth } from '../contexts/AuthContext'
import './LandingPage.css'

const FEATURES = [
  [IconUser, 'Evidence profile', 'Your skills, each with the job, project or repository that shows it.'],
  [IconTarget, 'Job match', 'What a job asks for, what you can already show, and what is missing.'],
  [IconDocument, 'Tailored resume', 'A resume for one job, chosen from your own work and ready to download.'],
  [IconChat, 'Interview practice', 'Likely questions for the job, with feedback on your answers.'],
]

const STEPS = [
  ['Connect your sources', 'Upload your resume. Add GitHub, LeetCode and LinkedIn if you use them.'],
  ['Review your profile', 'Check what was found, and correct or hide anything.'],
  ['Add a job', 'Paste a posting to see how well you match.'],
  ['Get ready', 'Download your resume, then practise with your interview kit.'],
]

const TRUST = [
  ['Nothing is added for you', 'A rewrite that adds a figure you never gave is thrown away. Other changes are marked for you to check.'],
  ['Every line has a source', 'Each line of a tailored resume points to the entry it came from.'],
  ['You decide', 'AI wording is used only once you accept it. Download or delete your data at any time.'],
]

const EXAMPLE = [
  ['Python', 'success', 'You can show this', 'Internship, and 2 repositories'],
  ['PostgreSQL', 'success', 'You can show this', 'Internship, and 1 repository'],
  ['Kubernetes', 'warning', 'Missing', 'Nothing in your profile shows it yet'],
]

function Example() {
  return (
    <figure className="landing-example">
      <figcaption>An example match</figcaption>
      <strong>Backend Engineer</strong>
      <ul>
        {EXAMPLE.map(([skill, tone, verdict, source]) => (
          <li key={skill}>
            <div>{skill}<Chip tone={tone}>{verdict}</Chip></div>
            <p>{source}</p>
          </li>
        ))}
      </ul>
    </figure>
  )
}

function List({ items, className }) {
  return (
    <ol className={`landing-grid ${className}`}>
      {items.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
    </ol>
  )
}

function LandingPage() {
  const { user } = useAuth()
  const start = user
    ? <Button as={Link} to="/home">Open Polaris</Button>
    : <Button as={Link} to="/signup">Create account</Button>

  return (
    <div className="landing">
      <header className="landing-bar">
        <div className="container">
          <Link className="landing-bar__brand" to="/"><Logo />Polaris</Link>
          <nav aria-label="Account">
            {!user && <Button as={Link} to="/login" variant="outline">Log in</Button>}
            {start}
          </nav>
        </div>
      </header>
      <main>
        <section className="landing-hero">
          <div className="container">
            <div className="landing-hero__text">
              <h1>Apply with what you can prove</h1>
              <p className="landing__lead">
                Polaris turns your resume, GitHub and LeetCode into one checked profile. For each job, it shows how you match,
                writes a tailored resume and prepares you for the interview.
              </p>
              {start}
            </div>
            <Example />
          </div>
        </section>
        <section className="landing-alt">
          <div className="container">
            <h2>What you get</h2>
            <ul className="landing-grid landing-grid--cards">
              {FEATURES.map(([Icon, title, text]) => (
                <li key={title}><span className="landing-grid__icon"><Icon size={24} /></span><h3>{title}</h3><p>{text}</p></li>
              ))}
            </ul>
          </div>
        </section>
        <section>
          <div className="container"><h2>How it works</h2><List items={STEPS} className="landing-steps" /></div>
        </section>
        <section className="landing-alt">
          <div className="container"><h2>You can stand behind every word</h2><List items={TRUST} className="landing-grid--cards" /></div>
        </section>
        <section className="landing-close">
          <div className="container">
            <h2>Start with the resume you have</h2>
            <p className="landing__lead">Upload it, and see what your work already shows.</p>
            {start}
          </div>
        </section>
      </main>
      <footer className="landing-foot"><div className="container">© {new Date().getFullYear()} Polaris</div></footer>
    </div>
  )
}

export default LandingPage
