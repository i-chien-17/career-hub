import { useRef } from 'react'

/**
 * Accessible tab list (WAI-ARIA tabs pattern, automatic activation):
 * Arrow Left/Right move between tabs, Home/End jump to first/last.
 * Only the selected tab is in the Tab order.
 *
 * The page renders the panel itself with:
 *   <div role="tabpanel" id={`${idPrefix}-panel`} aria-labelledby={`${idPrefix}-tab-${activeKey}`}>
 *
 * tabs: [{ key, label, count? }]
 */
export default function Tabs({ tabs, activeKey, onChange, label, idPrefix }) {
  const refs = useRef({})

  const focusAndSelect = (index) => {
    const tab = tabs[(index + tabs.length) % tabs.length]
    onChange(tab.key)
    refs.current[tab.key]?.focus()
  }

  const handleKeyDown = (event, index) => {
    const moves = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }
    if (event.key in moves) {
      event.preventDefault()
      focusAndSelect(moves[event.key])
    }
  }

  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((tab, index) => {
        const selected = tab.key === activeKey
        return (
          <button
            key={tab.key}
            ref={(node) => {
              refs.current[tab.key] = node
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${tab.key}`}
            className="tab"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.key)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {tab.label}
            {tab.count !== undefined && <span className="tab-count">{tab.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
