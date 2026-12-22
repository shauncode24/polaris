import Chip from './Chip'

// Marks text a model wrote, or the plainer text used when it didn't answer.
function AiChip({ degraded }) {
  return degraded
    ? <Chip tone="warning">Simplified: the AI didn&apos;t answer</Chip>
    : <Chip tone="ai">Written by AI</Chip>
}

export default AiChip
