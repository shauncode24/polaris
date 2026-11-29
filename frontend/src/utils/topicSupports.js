// frontend/src/utils/topicSupports.js
// A small hand-written table of the interview or career signal each DSA topic
// supports, like the backend's TECH_CATEGORIES. A lookup only, nothing derived.

export const TOPIC_SUPPORTS = {
  'Arrays & Hashing': ['Problem Solving', 'Backend'],
  'Strings': ['Problem Solving'],
  'Sliding Window': ['Problem Solving'],
  'Stack': ['Problem Solving'],
  'Queue': ['Problem Solving', 'Systems'],
  'Linked List': ['Problem Solving'],
  'Trees': ['Problem Solving', 'Backend'],
  'Graphs': ['Backend', 'Distributed Systems'],
  'Heap': ['Backend', 'Systems'],
  'Trie': ['Problem Solving'],
  'Dynamic Programming': ['Backend', 'AI/ML'],
  'Greedy': ['Problem Solving'],
  'Backtracking': ['Problem Solving', 'AI/ML'],
  'Bit Manipulation': ['Systems'],
  'Binary Search': ['Problem Solving'],
  'Intervals': ['Problem Solving'],
  'Sorting': ['Problem Solving', 'Backend'],
  'Math': ['AI/ML'],
  'Recursion': ['Problem Solving', 'AI/ML'],
  'Design': ['Systems', 'Backend'],
}

export function supportsFor(topic) {
  return TOPIC_SUPPORTS[topic] || []
}