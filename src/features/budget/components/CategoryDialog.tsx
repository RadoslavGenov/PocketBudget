import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { ArrowDownLeft, ArrowUpRight, Check, Plus, X } from 'lucide-react'
import { iconChoices } from '../../../lib/icons'
import { categoryPalette } from '../../../lib/category-palette'
import type { CategoryDraft } from '../types'

type CategoryDialogProps = {
  open: boolean
  draft: CategoryDraft
  saving: boolean
  iconSearch: string
  setDraft: Dispatch<SetStateAction<CategoryDraft>>
  setIconSearch: (value: string) => void
  onClose: () => void
  onSave: (event: FormEvent<HTMLFormElement>) => void
}

export function CategoryDialog({ open, draft, saving, iconSearch, setDraft, setIconSearch, onClose, onSave }: CategoryDialogProps) {
  return (
    <>
      {open && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose()
          }}
        >
          <section
            className="category-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-dialog-title"
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">MAKE IT YOURS</p>
                <h2 id="category-dialog-title">New category</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => onClose()}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={(event) => void onSave(event)}>
              <label className="form-label" htmlFor="category-name">
                Name
              </label>
              <input
                id="category-name"
                className="text-input modal-name"
                autoFocus
                placeholder="e.g. Weekend trips"
                maxLength={36}
                value={draft.name}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    name: event.target.value
                  }))
                }
                required
              />
              <label className="form-label">Type</label>
              <div className="modal-type-toggle">
                <button
                  type="button"
                  className={
                    draft.type === 'expense'
                      ? 'active expense-modal-tab'
                      : 'expense-modal-tab'
                  }
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      type: 'expense'
                    }))
                  }
                >
                  <ArrowDownLeft size={15} /> Expense
                </button>
                <button
                  type="button"
                  className={
                    draft.type === 'income'
                      ? 'active income-modal-tab'
                      : 'income-modal-tab'
                  }
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      type: 'income'
                    }))
                  }
                >
                  <ArrowUpRight size={15} /> Income
                </button>
              </div>
              <label className="form-label" htmlFor="icon-search">
                Pick an icon
              </label>
              <input
                id="icon-search"
                className="text-input icon-search"
                type="search"
                placeholder="Search 50+ icons"
                value={iconSearch}
                onChange={(event) => setIconSearch(event.target.value)}
              />
              <div className="icon-grid">
                {iconChoices
                  .filter(([name]) =>
                    name
                      .replaceAll('-', ' ')
                      .includes(iconSearch.trim().toLowerCase())
                  )
                  .map(([name, Icon]) => (
                    <button
                      type="button"
                      key={name}
                      title={name.replaceAll('-', ' ')}
                      aria-label={`Choose ${name.replaceAll('-', ' ')} icon`}
                      aria-pressed={draft.icon === name}
                      className={draft.icon === name ? 'picked' : ''}
                      style={
                        draft.icon === name
                          ? {
                              color: draft.color,
                              borderColor: `${draft.color}99`,
                              backgroundColor: `${draft.color}1e`
                            }
                          : undefined
                      }
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          icon: name
                        }))
                      }
                    >
                      <Icon size={18} />
                      <span>{name.replaceAll('-', ' ')}</span>
                    </button>
                  ))}
              </div>
              <label className="form-label">Choose a color</label>
              <div className="swatch-row">
                {categoryPalette.map((color) => (
                  <button
                    type="button"
                    key={color}
                    aria-label={`Choose ${color}`}
                    aria-pressed={draft.color === color}
                    className={draft.color === color ? 'chosen' : ''}
                    style={{ backgroundColor: color }}
                    onClick={() =>
                      setDraft((current) => ({ ...current, color }))
                    }
                  >
                    {draft.color === color && <Check size={14} />}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="save-button modal-save"
                disabled={saving}
              >
                {saving ? (
                  'Creating…'
                ) : (
                  <>
                    <Plus size={17} /> Create category
                  </>
                )}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
