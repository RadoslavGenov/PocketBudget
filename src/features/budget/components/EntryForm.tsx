import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { ArrowDownLeft, ArrowUpRight, Check, LockKeyhole, Plus, X } from 'lucide-react'
import type { Category, TransactionType } from '../../../lib/types'
import type { CategoryDraft, EntryDraft } from '../types'
import { CategoryIcon } from '../../../lib/icons'

type EntryFormProps = {
  entryDialogOpen: boolean
  editingId: string | null
  draft: EntryDraft
  availableCategories: Category[]
  saving: boolean
  setEntryDialogOpen: (open: boolean) => void
  setDraft: Dispatch<SetStateAction<EntryDraft>>
  setCategoryDraft: Dispatch<SetStateAction<CategoryDraft>>
  setCategoryDialog: (open: boolean) => void
  chooseType: (type: TransactionType) => void
  onSave: (event: FormEvent<HTMLFormElement>) => void
  onCancelEdit: () => void
}

export function EntryForm({
  entryDialogOpen, editingId, draft, availableCategories, saving,
  setEntryDialogOpen, setDraft, setCategoryDraft, setCategoryDialog,
  chooseType, onSave, onCancelEdit,
}: EntryFormProps) {
  return (
            <aside
              className={`entry-column ${entryDialogOpen ? 'entry-dialog-open' : ''}`}
              role={entryDialogOpen ? 'dialog' : undefined}
              aria-modal={entryDialogOpen ? true : undefined}
              aria-label="Add entry"
              onMouseDown={(event) => {
                if (entryDialogOpen && event.target === event.currentTarget)
                  setEntryDialogOpen(false)
              }}
            >
              <section
                className={`card entry-card ${editingId ? 'is-editing' : ''}`}
                id="entry-form"
              >
                <div className="entry-title-row">
                  <div>
                    <p className="eyebrow">
                      {editingId ? 'UPDATE YOUR RECORD' : 'QUICK & SIMPLE'}
                    </p>
                    <h2 className="entry-heading">
                      <span
                        className="entry-heading-mark"
                        aria-hidden="true"
                      ></span>
                      {editingId
                        ? `Edit ${draft.type}`
                        : `Create an ${draft.type}`}
                    </h2>
                  </div>
                  {entryDialogOpen && (
                    <button
                      className="icon-button"
                      type="button"
                      onClick={() => setEntryDialogOpen(false)}
                      aria-label="Close"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
                <form onSubmit={(event) => void onSave(event)}>
                  <div
                    className="type-tabs"
                    role="tablist"
                    aria-label="Entry type"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={draft.type === 'expense'}
                      className={
                        draft.type === 'expense' ? 'active expense-tab' : ''
                      }
                      onClick={() => chooseType('expense')}
                    >
                      <ArrowDownLeft size={16} />
                      Expense
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={draft.type === 'income'}
                      className={
                        draft.type === 'income' ? 'active income-tab' : ''
                      }
                      onClick={() => chooseType('income')}
                    >
                      <ArrowUpRight size={16} />
                      Income
                    </button>
                  </div>

                  <label className="form-label amount-label" htmlFor="amount">
                    Amount
                  </label>
                  <div className="amount-input-wrap">
                    <span>€</span>
                    <input
                      id="amount"
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0.00"
                      value={draft.amount}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          amount: event.target.value
                        }))
                      }
                      required
                    />
                    <small>EUR</small>
                  </div>

                  <div className="form-label-row">
                    <label className="form-label">Category</label>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => {
                        setCategoryDraft((current) => ({
                          ...current,
                          type: draft.type
                        }))
                        setCategoryDialog(true)
                      }}
                    >
                      <Plus size={13} /> Add New Category
                    </button>
                  </div>
                  <div className="category-picker">
                    {availableCategories.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        className={`category-choice ${draft.categoryId === category.id ? 'selected' : ''}`}
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            categoryId: category.id
                          }))
                        }
                        aria-pressed={draft.categoryId === category.id}
                      >
                        <span
                          className="category-icon"
                          style={{
                            backgroundColor: `${category.color}1e`,
                            color: category.color
                          }}
                        >
                          <CategoryIcon name={category.icon} size={17} />
                        </span>
                        <span>{category.name}</span>
                      </button>
                    ))}
                    {availableCategories.length === 0 && (
                      <p className="no-categories">
                        Create a category to start adding entries.
                      </p>
                    )}
                  </div>

                  <div className="form-two-col">
                    <div>
                      <label className="form-label" htmlFor="entry-date">
                        Date
                      </label>
                      <input
                        id="entry-date"
                        className="text-input"
                        type="date"
                        value={draft.transactionDate}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            transactionDate: event.target.value
                          }))
                        }
                        required
                      />
                    </div>
                    <div>
                      <label className="form-label" htmlFor="entry-note">
                        Note <span className="optional">optional</span>
                      </label>
                      <input
                        id="entry-note"
                        className="text-input"
                        type="text"
                        placeholder="What was it for?"
                        maxLength={240}
                        value={draft.note}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            note: event.target.value
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-actions">
                    {editingId && (
                      <button
                        className="cancel-button"
                        type="button"
                        onClick={onCancelEdit}
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      className={`save-button ${draft.type === 'expense' ? 'expense' : ''}`}
                      type="submit"
                      disabled={saving || availableCategories.length === 0}
                    >
                      {saving ? (
                        'Saving…'
                      ) : editingId ? (
                        <>
                          <Check size={17} /> Save changes
                        </>
                      ) : (
                        <>
                          <Plus size={17} />
                          Save {draft.type}
                        </>
                      )}
                    </button>
                  </div>
                </form>
                <p className="privacy-note">
                  <LockKeyhole size={13} /> Your budget is only visible to your
                  account
                </p>
              </section>
            </aside>
  )
}
