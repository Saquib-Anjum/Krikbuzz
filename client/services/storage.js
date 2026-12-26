export const read = (key, store = localStorage) => {
  try {
    return JSON.parse(store.getItem(key))
  } catch {
    return null
  }
}
export function save(key, value, store = localStorage) {
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
    /* storage can be disabled */
  }
}
