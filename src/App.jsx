import { useEffect, useState } from 'react'
import './App.css'

const API_URL = (import.meta.env.VITE_API_BASE_URL ?? '/items').replace(/\/+$/, '')

async function requestItems(path = '', options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error(`The API did not return JSON. Check that it is running at ${API_URL}.`)
  }
  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.error || result.message || 'The request could not be completed.')
  }

  return result
}

function formatPrice(price) {
  const value = Number(price)
  return Number.isFinite(value)
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
    : '$0.00'
}

function App() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [editingName, setEditingName] = useState(null)
  const [busy, setBusy] = useState(false)
  const [busyItem, setBusyItem] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    requestItems('', { signal: controller.signal })
      .then((result) => {
        if (!Array.isArray(result.items)) {
          throw new Error('The shopping list response was not in the expected format.')
        }
        setItems(result.items)
        setLoadFailed(false)
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
          setLoadFailed(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [reloadKey])

  const total = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0)
  const visibleItems = items.filter((item) =>
    item.name.toLowerCase().includes(search.trim().toLowerCase()),
  )

  function resetForm() {
    setName('')
    setPrice('')
    setEditingName(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      const item = { name: name.trim(), price: Number(price) }
      const result = editingName === null
        ? await requestItems('', { method: 'POST', body: JSON.stringify(item) })
        : await requestItems(`/${encodeURIComponent(editingName)}`, {
          method: 'PATCH',
          body: JSON.stringify(item),
        })

      if (!result.item) {
        throw new Error('The API did not return the saved item.')
      }

      if (editingName === null) {
        setItems((current) => [...current, result.item])
      } else {
        setItems((current) => {
          const index = current.findIndex((entry) => entry.name === editingName)
          if (index === -1) return current
          return current.map((entry, currentIndex) =>
            currentIndex === index ? result.item : entry,
          )
        })
      }
      resetForm()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  function startEditing(item) {
    setEditingName(item.name)
    setName(item.name)
    setPrice(String(item.price))
    setError('')
    document.getElementById('item-name')?.focus()
  }

  async function removeItem(itemName) {
    setBusyItem(itemName)
    setError('')

    try {
      await requestItems(`/${encodeURIComponent(itemName)}`, { method: 'DELETE' })
      setItems((current) => {
        const index = current.findIndex((entry) => entry.name === itemName)
        return index === -1
          ? current
          : current.filter((_, currentIndex) => currentIndex !== index)
      })
      if (editingName === itemName) resetForm()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyItem(null)
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Goodlist home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M7 16.5 13.2 23 25 9" />
              <path d="M16 3.5a12.5 12.5 0 1 0 12.5 12.5" />
            </svg>
          </span>
          <span>goodlist</span>
        </a>
        <span className="topbar-note"><span className="live-dot" /> Your list, in good order</span>
      </header>

      <main>
        <section className="welcome">
          <div className="welcome-copy">
            <p className="eyebrow">A calmer kind of grocery run</p>
            <h1>Good things,<br /><span>remembered.</span></h1>
            <p className="welcome-description">
              Keep the little essentials in one place. Add what you need, and leave the rest to us.
            </p>
          </div>
          <div className="welcome-art" aria-hidden="true">
            <span className="art-sun" />
            <span className="art-leaf leaf-one" />
            <span className="art-leaf leaf-two" />
            <span className="art-leaf leaf-three" />
            <span className="art-basket">
              <span className="basket-handle" />
              <span className="basket-body"><i /><i /><i /></span>
            </span>
            <span className="art-fruit fruit-one" />
            <span className="art-fruit fruit-two" />
            <span className="art-fruit fruit-three" />
            <span className="art-sparkle sparkle-one">✳</span>
            <span className="art-sparkle sparkle-two">✳</span>
          </div>
          <div className="welcome-stats">
            <div className="stat">
              <span className="stat-number">{items.length.toString().padStart(2, '0')}</span>
              <span className="stat-label">on your list</span>
            </div>
            <span className="stat-divider" />
            <div className="stat">
              <span className="stat-number">{formatPrice(total)}</span>
              <span className="stat-label">estimated total</span>
            </div>
          </div>
        </section>

        <section className="list-layout" aria-label="Shopping list">
          <aside className="add-panel">
            <div className="section-heading">
              <span className="step-number">{editingName === null ? '01' : '✳'}</span>
              <div>
                <p className="eyebrow">{editingName === null ? 'Make a note' : 'Update your item'}</p>
                <h2>{editingName === null ? 'Add to your list' : 'Edit item'}</h2>
              </div>
            </div>
            <form className="item-form" onSubmit={handleSubmit}>
              <label htmlFor="item-name">Item name</label>
              <input
                autoComplete="off"
                id="item-name"
                maxLength="80"
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Sourdough bread"
                required
                value={name}
              />
              <label htmlFor="item-price">Estimated price</label>
              <div className="price-input">
                <span aria-hidden="true">$</span>
                <input
                  id="item-price"
                  min="0"
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="0.00"
                  required
                  step="0.01"
                  type="number"
                  value={price}
                />
              </div>
              <button className="primary-button" disabled={busy} type="submit">
                <span aria-hidden="true">{busy ? '…' : editingName === null ? '+' : '✓'}</span>
                {busy ? 'Saving…' : editingName === null ? 'Add item' : 'Save changes'}
              </button>
              {editingName !== null && (
                <button className="cancel-button" onClick={resetForm} type="button">Cancel edit</button>
              )}
            </form>
            <div className="list-tip">
              <span className="tip-icon" aria-hidden="true">✦</span>
              <p><strong>A little tip</strong><br />Add a price to keep an eye on your total as you go.</p>
            </div>
          </aside>

          <section className="items-panel">
            <div className="items-heading">
              <div>
                <p className="eyebrow">The important bits</p>
                <h2>Your shopping list <span className="item-count">{items.length}</span></h2>
              </div>
              <label className="search-field">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                  <circle cx="8.8" cy="8.8" r="5.8" />
                  <path d="m13.2 13.2 4 4" />
                </svg>
                <input
                  aria-label="Search your list"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Find an item"
                  type="search"
                  value={search}
                />
              </label>
            </div>

            {error && <p className="error-message" role="alert">{error}</p>}

            <div aria-live="polite" className="items-content">
              {loading ? (
                <div className="empty-state">
                  <span className="loading-mark" aria-hidden="true" />
                  <h3>Getting your list ready</h3>
                  <p>Just a moment…</p>
                </div>
              ) : loadFailed ? (
                <div className="empty-state">
                  <h3>Couldn’t load your list</h3>
                  <p>Check your API connection, then try again.</p>
                  <button
                    className="retry-button"
                    onClick={() => {
                      setError('')
                      setLoadFailed(false)
                      setLoading(true)
                      setReloadKey((key) => key + 1)
                    }}
                    type="button"
                  >
                    Try again
                  </button>
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-basket" aria-hidden="true">⌑</span>
                  <h3>{search ? 'Nothing found just yet' : 'A fresh start'}</h3>
                  <p>{search ? 'Try another search, or add this to your list.' : 'Your list is waiting for its first good thing.'}</p>
                </div>
              ) : (
                <ul className="item-list">
                  {visibleItems.map((item, index) => (
                    <li className="item-row" key={`${item.name}-${index}`}>
                      <span className={`item-marker marker-${index % 4}`} aria-hidden="true">
                        {item.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <span className="item-name">{item.name}</span>
                      <span className="item-price">{formatPrice(item.price)}</span>
                      <div className="item-actions">
                        <button
                          aria-label={`Edit ${item.name}`}
                          className="icon-button"
                          onClick={() => startEditing(item)}
                          type="button"
                        >
                          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                            <path d="m12.9 4.1 3 3M3.5 16.5l3.7-.8 9.2-9.2a2.1 2.1 0 0 0-3-3l-9.2 9.2-.7 3.8Z" />
                          </svg>
                        </button>
                        <button
                          aria-label={`Remove ${item.name}`}
                          className="icon-button remove-button"
                          disabled={busyItem === item.name}
                          onClick={() => removeItem(item.name)}
                          type="button"
                        >
                          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                            <path d="M4.5 6h11M8 6V4h4v2m2.5 0-.7 10h-7L6 6m2.5 3v4m3-4v4" />
                          </svg>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="list-footer">
              <span>{items.length === 1 ? 'One thing at a time.' : `${items.length} good ${items.length === 1 ? 'thing' : 'things'} to remember.`}</span>
              <span className="footer-total">List total <strong>{formatPrice(total)}</strong></span>
            </div>
          </section>
        </section>
      </main>

      <footer className="page-footer">
        <span>Made for the little things.</span>
        <span>GOODLIST <i>·</i> KEEP IT SIMPLE</span>
      </footer>
    </div>
  )
}

export default App
