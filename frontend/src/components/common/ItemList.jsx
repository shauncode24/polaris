import './Section.css'

// A short list under its own small heading, as bullets or as tags. Nothing when empty.
function ItemList({ title, items, tags = false, ordered = false }) {
  if (!items?.length) return null
  const List = ordered ? 'ol' : 'ul'
  return (
    <div className="sec-group">
      {title && <h3>{title}</h3>}
      <List className={tags ? 'sec-tags' : 'sec-bullets'}>{items.map((item, i) => <li key={i}>{item}</li>)}</List>
    </div>
  )
}

export default ItemList
