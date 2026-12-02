// What can be edited on each kind of evidence item (see EditForm).
export const EXPERIENCE_FIELDS = [
  { name: 'role', label: 'Role', kind: 'text' },
  { name: 'company', label: 'Company', kind: 'text' },
  { name: 'stack', label: 'Technologies (comma separated)', kind: 'comma' },
  { name: 'bullets', label: 'Highlights (one per line)', kind: 'lines' },
]

export const PROJECT_FIELDS = [
  { name: 'name', label: 'Name', kind: 'text' },
  { name: 'description', label: 'Description', kind: 'textarea' },
  { name: 'stack', label: 'Technologies (comma separated)', kind: 'comma' },
]

export const EDUCATION_FIELDS = [
  { name: 'institution', label: 'Institution', kind: 'text' },
  { name: 'degree', label: 'Degree', kind: 'text' },
  { name: 'field_of_study', label: 'Field of study', kind: 'text' },
  { name: 'graduation_year', label: 'Graduation year', kind: 'year' },
]
