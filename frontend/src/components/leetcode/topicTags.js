// The LeetCode tag to practise for each topic: the first of its tags in the
// backend's leetcode_taxonomy.CANONICAL_TOPICS. Others are the name in lower case.
const TAGS = {
  'Arrays & Hashing': 'array', Strings: 'string', Trees: 'tree', Graphs: 'graph',
  Heap: 'heap-priority-queue', Intervals: 'interval',
}

export const practiceUrl = (topic) => `https://leetcode.com/tag/${TAGS[topic] ?? topic.toLowerCase().replace(/\s+/g, '-')}/`
