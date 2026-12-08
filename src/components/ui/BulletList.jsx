/** Read-only bulleted list for multiline array fields (one item per line). */
export default function BulletList({ items }) {
  return (
    <ul className="bullet-list">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  )
}
