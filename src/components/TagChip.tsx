interface TagChipProps {
  tag: string
  active?: boolean
  count?: number
  onSelect?: (tag: string) => void
}

const base =
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors print:border-slate-300 print:bg-white print:text-slate-700'

export function TagChip({ tag, active = false, count, onSelect }: TagChipProps) {
  const look = active
    ? 'border-teal-700 bg-teal-700 text-white'
    : 'border-slate-300 bg-slate-50 text-slate-700'
  const content = (
    <>
      {tag}
      {count !== undefined && (
        <span className={active ? 'text-teal-100' : 'text-slate-400'} aria-hidden="true">
          {count}
        </span>
      )}
    </>
  )

  if (!onSelect) return <span className={`${base} ${look}`}>{content}</span>

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onSelect(tag)}
      className={`${base} ${look} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
        active ? 'hover:bg-teal-800' : 'hover:border-teal-600 hover:text-teal-800'
      }`}
    >
      {content}
    </button>
  )
}
