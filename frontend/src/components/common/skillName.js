// Skills are stored under internal names such as "ci_cd". These are the ones
// that read wrongly with only the underscores taken out and a capital added.
const NAMES = {
  api: 'APIs', argocd: 'Argo CD', aspnet_core: 'ASP.NET Core', aws: 'AWS', c: 'C', ci_cd: 'CI/CD',
  cpp: 'C++', csharp: 'C#', css: 'CSS', dotnet: '.NET', ec2: 'EC2', ef_core: 'EF Core', eks: 'EKS',
  emr: 'EMR', fastapi: 'FastAPI', gcp: 'GCP', github: 'GitHub', github_actions: 'GitHub Actions',
  gitlab: 'GitLab', graphql: 'GraphQL', grpc: 'gRPC', html: 'HTML', iam: 'IAM',
  javascript: 'JavaScript', langchain: 'LangChain', langgraph: 'LangGraph', mongodb: 'MongoDB',
  msk: 'MSK', mysql: 'MySQL', nextjs: 'Next.js', nodejs: 'Node.js',
  object_oriented_programming: 'Object-oriented programming', openai: 'OpenAI',
  postgres: 'PostgreSQL', postgresql: 'PostgreSQL', power_bi: 'Power BI', pytorch: 'PyTorch',
  rag: 'RAG', rds: 'RDS', rest_api: 'REST APIs', ruby_on_rails: 'Ruby on Rails', s3: 'S3',
  scikit_learn: 'scikit-learn', sql: 'SQL', sql_server: 'SQL Server', sqs: 'SQS',
  tensorflow: 'TensorFlow', threejs: 'Three.js', typescript: 'TypeScript',
}

// Takes the internal name, or one that already had a capital or spaces added.
export function skillName(name) {
  const key = name.trim().toLowerCase().replace(/[\s/-]+/g, '_')
  if (Object.hasOwn(NAMES, key)) return NAMES[key]
  const words = name.trim().replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}
