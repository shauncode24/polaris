import { EDUCATION_FIELDS, EXPERIENCE_FIELDS, PROJECT_FIELDS } from './evidence/fields'

const join = (...parts) => parts.filter(Boolean).join(' · ')

// As the source wrote them; a year only where there is no wording.
function roleDates(role) {
  return [role.start_date_text || role.start_year, role.end_date_text || role.end_year]
    .filter(Boolean).join(' – ')
}

// How each kind of entry reads on My profile, and what its edit form starts with.
export const SECTIONS = [
  {
    kind: 'experiences', title: 'Experience', fields: EXPERIENCE_FIELDS, noun: ['role', 'roles'],
    empty: 'No experience yet. Upload a resume or import LinkedIn.',
    name: (e) => join(e.title, e.company) || 'Role',
    line: roleDates,
    bullets: (e) => e.bullets,
    initial: (e) => ({ role: e.title, company: e.company, stack: e.skills_used, bullets: e.bullets }),
  },
  {
    kind: 'projects', title: 'Projects', fields: PROJECT_FIELDS, noun: ['project', 'projects'],
    empty: 'No projects yet. Upload a resume or connect GitHub.',
    name: (p) => p.name || 'Project',
    line: (p) => (p.repo ? `Repository: ${p.repo.name}` : ''),
    description: (p) => p.description,
    initial: (p) => ({ name: p.name, description: p.description, stack: p.skills_used }),
  },
  {
    kind: 'education', title: 'Education', fields: EDUCATION_FIELDS, noun: ['entry', 'entries'],
    empty: 'No education yet. Upload a resume or import LinkedIn.',
    name: (e) => join(e.degree, e.field_of_study) || e.institution || 'Education',
    line: (e) => join(e.degree || e.field_of_study ? e.institution : '', e.graduation_year),
    // Every field of the form: one left out would be saved as empty.
    initial: (e) => ({
      institution: e.institution, degree: e.degree, field_of_study: e.field_of_study,
      graduation_year: e.graduation_year,
    }),
  },
]

// The text a search looks through.
export function searchable(item) {
  return [
    item.title, item.company, item.name, item.description, item.institution, item.degree,
    item.field_of_study, item.repo?.name, ...(item.skills_used || []), ...(item.bullets || []),
  ].filter(Boolean).join(' ').toLowerCase()
}
