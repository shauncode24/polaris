import { expect, test } from 'vitest'
import { skillName } from './skillName'

test.each([
  ['ci_cd', 'CI/CD'], ['CI/CD', 'CI/CD'], ['Rest Api', 'REST APIs'], ['data_structures', 'Data structures'],
  ['constructor', 'Constructor'], // a word every object has
])('%s reads as %s', (name, shown) => {
  expect(skillName(name)).toBe(shown)
})
