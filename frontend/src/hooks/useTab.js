import { useSearchParams } from 'react-router-dom'

// Tabs kept in the address (`?tab=`), so a tab can be linked to and Back works.
// `tabs` is [[value, label], …]; the first is shown when the address names none.
export function useTab(tabs) {
  const [params] = useSearchParams()
  const named = params.get('tab')
  return tabs.some(([value]) => value === named) ? named : tabs[0][0]
}
