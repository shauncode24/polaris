import { useEffect, useState } from 'react'
import { fetchResumePdf } from '../../api/resume'
import { useAuth } from '../../contexts/AuthContext'
import Button from '../common/Button'
import LoadError from '../common/LoadError'
import Loading from '../common/Loading'
import Section from '../common/Section'

function PdfPreview({ filename }) {
  const { token } = useAuth()
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  // An <embed> can't send an Authorization header: the file is fetched with one
  // and shown from a temporary address, so the token is never in a URL.
  useEffect(() => {
    let cancelled = false
    let objectUrl = ''
    setError('')
    fetchResumePdf(token)
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch((err) => { if (!cancelled) setError(err.message) })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [token, attempt])

  return (
    <Section title="Preview" side={url && <Button as="a" href={url} download={filename} variant="outline" size="sm">Download</Button>}>
      {url
        ? <embed src={url} type="application/pdf" title={filename} style={{ width: '100%', height: 'min(80vh, 900px)' }} />
        : error
          ? <LoadError compact what="the preview" reason={error} onRetry={() => setAttempt((n) => n + 1)} />
          : <Loading compact what="the preview" />}
    </Section>
  )
}

export default PdfPreview
