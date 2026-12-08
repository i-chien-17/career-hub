import { useSearchParams } from 'react-router-dom'

/**
 * One URL search param as state (replace navigation, other params kept).
 * Used for "open this record" links, e.g. /experience?tab=projects&project=<id>.
 */
export function useSearchParamState(name) {
  const [searchParams, setSearchParams] = useSearchParams()
  const value = searchParams.get(name)
  const setValue = (next) => {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        if (next) params.set(name, next)
        else params.delete(name)
        return params
      },
      { replace: true },
    )
  }
  return [value, setValue]
}
