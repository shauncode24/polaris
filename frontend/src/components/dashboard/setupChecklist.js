// What "Finish setting up" counts. `done` is null when it couldn't be checked,
// and `step` is where in the setup the item is done.
export function setupChecklist({ resume, github, leetcode, job, tailored, kit }) {
  const source = (data) => (data.error ? null : data.has_data)
  const item = (label, done, step) => ({ label, done, step })
  return [
    item('Upload resume', resume.has_resume, 'sources'),
    item('Connect GitHub', source(github), 'sources'),
    item('Connect LeetCode', source(leetcode), 'sources'),
    item('Add a job', Boolean(job), 'job'),
    item('Make a tailored resume', tailored, 'finish'),
    item('Generate interview kit', kit, 'finish'),
  ]
}
