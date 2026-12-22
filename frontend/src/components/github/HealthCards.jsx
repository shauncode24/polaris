import Card from '../common/Card'
import Meter from '../common/Meter'
import './HealthCards.css'

function HealthCard({ title, value, sentence, meter, how }) {
  return (
    <Card as="li" className="health">
      <h2>{title}</h2>
      <p className="health__value">{value}</p>
      <p className="sec-note">{sentence}</p>
      {meter != null && <Meter value={meter} label={title} />}
      <details className="sec-why"><summary>How is this calculated?</summary><p className="sec-note">{how}</p></details>
    </Card>
  )
}

function HealthCards({ repositories, commits, average, practices }) {
  const total = repositories.length
  const { documentation, testing, devops, commit_hygiene: messages } = practices
  const share = (count) => (total ? Math.round((100 * count) / total) : 0)
  const active = repositories.filter((repo) => repo.commits_last_30_days > 0).length
  return (
    <ul className="health-cards">
      <HealthCard
        title="Average repository score"
        value={`${average} of 100`}
        sentence={`Across ${total} ${total === 1 ? 'repository' : 'repositories'}.`}
        meter={average}
        how="The mean of every repository's score. Open a repository to see what its score is made of."
      />
      <HealthCard
        title="Activity"
        value={`${commits} commit${commits === 1 ? '' : 's'}`}
        sentence={`In the last 30 days, in ${active} of ${total} repositories.`}
        meter={share(active)}
        how="Commits on the repositories you synced. The bar is the share of repositories with at least one."
      />
      <HealthCard
        title="Documentation"
        value={`${documentation?.repos_with_readme ?? 0} of ${total}`}
        sentence="Repositories with a README."
        meter={documentation?.score}
        how="The share of repositories that have a README file."
      />
      <HealthCard
        title="Testing and delivery"
        value={`${testing?.repos_with_tests ?? 0} of ${total}`}
        sentence={`Repositories with tests. ${devops?.ci ?? 0} run automatic checks (CI).`}
        meter={testing?.score}
        how="The share of repositories where test files were found. CI is counted from workflow files."
      />
      <HealthCard
        title="Commit messages"
        value={messages?.average_score == null ? 'Not enough data' : `${Math.round(messages.average_score)} of 100`}
        sentence={messages?.average_score == null ? 'Too few commits to judge.' : 'How clear and steady your commits are.'}
        meter={messages?.average_score}
        how="Message length, generic messages such as “fix”, conventional prefixes, and whether commits arrive in one burst, averaged over your repositories."
      />
    </ul>
  )
}

export default HealthCards
