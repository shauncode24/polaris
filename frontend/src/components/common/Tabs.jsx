import { useSearchParams } from 'react-router-dom'
import { useTab } from '../../hooks/useTab'
import TabRow from './TabRow'

// The row of tabs for `useTab`: `tabs` is [[value, label], …].
function Tabs({ label, tabs }) {
  const [params] = useSearchParams()
  const current = useTab(tabs)
  const searchFor = (value) => {
    const next = new URLSearchParams(params)
    next.set('tab', value)
    return `?${next}`
  }
  return (
    <TabRow
      label={label}
      current={current}
      tabs={tabs.map(([value, text]) => ({ value, label: text, to: { search: searchFor(value) } }))}
    />
  )
}

export default Tabs
