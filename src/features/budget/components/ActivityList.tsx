import { ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronRight, Pencil, Trash2 } from 'lucide-react'
import type { Transaction } from '../../../lib/types'
import { formatMoney, formatShortDate } from '../../../lib/money'
import { CategoryIcon } from '../../../lib/icons'
import type { BudgetGroup } from '../../../lib/budget'

type ActivityListProps = {
  loading: boolean
  monthTransactions: Transaction[]
  expenseGroups: BudgetGroup[]
  incomeGroups: BudgetGroup[]
  expandedGroups: Set<string>
  onToggleGroup: (categoryId: string) => void
  onEdit: (transaction: Transaction) => void
  onDelete: (transaction: Transaction) => void
}

export function ActivityList({ loading, monthTransactions, expenseGroups, incomeGroups, expandedGroups, onToggleGroup, onEdit, onDelete }: ActivityListProps) {
  return (
          <section className="card activity-card">
            <div className="card-heading activity-heading">
              <div>
                <p className="eyebrow">YOUR ACTIVITY</p>
                <h2>Entries this month</h2>
              </div>
              <span className="entry-count">
                {monthTransactions.length}{' '}
                {monthTransactions.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            {loading ? (
              <div className="loading-line">
                <span className="spinner" /> Loading your entries…
              </div>
            ) : monthTransactions.length === 0 ? (
              <div className="list-empty">
                <div className="empty-illustration">
                  <ArrowDownLeft size={21} />
                  <ArrowUpRight size={21} />
                </div>
                <strong>Your month starts here</strong>
                <p>Record an expense or income to see it in this list.</p>
              </div>
            ) : (
              <div className="groups-wrap">
                {[
                  {
                    title: 'Expenses',
                    groups: expenseGroups,
                    type: 'expense' as const
                  },
                  {
                    title: 'Income',
                    groups: incomeGroups,
                    type: 'income' as const
                  }
                ].map(
                  ({ title, groups, type }) =>
                    groups.length > 0 && (
                      <div className="transaction-section" key={type}>
                        <div className="section-label">
                          <span>{title}</span>
                          <span>
                            {formatMoney(
                              groups.reduce(
                                (sum, group) => sum + group.total,
                                0
                              )
                            )}
                          </span>
                        </div>
                        {groups.map((group) => {
                          const color = group.category?.color ?? '#87928c'
                          const expanded = expandedGroups.has(group.id)
                          return (
                            <div
                              className="category-group"
                              key={group.id}
                              style={{ borderColor: `${color}66` }}
                            >
                              <button
                                className="group-heading"
                                type="button"
                                aria-expanded={expanded}
                                aria-controls={`category-entries-${group.id}`}
                                onClick={() => onToggleGroup(group.id)}
                              >
                                <span
                                  className="group-disclosure"
                                  aria-hidden="true"
                                >
                                  {expanded ? (
                                    <ChevronDown size={15} />
                                  ) : (
                                    <ChevronRight size={15} />
                                  )}
                                </span>
                                <span
                                  className="category-icon"
                                  style={{
                                    backgroundColor: `${color}1e`,
                                    color
                                  }}
                                >
                                  <CategoryIcon
                                    name={group.category?.icon ?? ''}
                                    size={17}
                                  />
                                </span>
                                <span
                                  className="group-title"
                                  style={{ color: group.category?.color }}
                                >
                                  {group.category?.name ?? 'Category'}
                                  <small>{group.items.length}</small>
                                </span>
                                <strong className="group-total">
                                  {formatMoney(group.total)}
                                </strong>
                              </button>
                              {expanded && (
                                <div id={`category-entries-${group.id}`}>
                                  {group.items.map((transaction) => (
                                    <div
                                      className="transaction-row"
                                      key={transaction.id}
                                    >
                                      <button
                                        className="transaction-main"
                                        type="button"
                                        onClick={() => onEdit(transaction)}
                                        aria-label={`Edit ${transaction.note || group.category?.name || 'transaction'} for ${formatMoney(transaction.amountCents)}`}
                                      >
                                        <span className="transaction-note">
                                          {transaction.note.trim() ||
                                            group.category?.name ||
                                            'Entry'}
                                        </span>
                                        <span className="transaction-date">
                                          {formatShortDate(
                                            transaction.transactionDate
                                          )}
                                        </span>
                                      </button>
                                      <span
                                        className={`transaction-amount ${transaction.type}`}
                                      >
                                        {transaction.type === 'income'
                                          ? '+'
                                          : '−'}
                                        {formatMoney(transaction.amountCents)}
                                      </span>
                                      <button
                                        className="row-icon-button edit-button"
                                        type="button"
                                        onClick={() => onEdit(transaction)}
                                        aria-label={`Edit ${transaction.note || group.category?.name || 'entry'}`}
                                        title="Edit entry"
                                      >
                                        <Pencil size={14} />
                                      </button>
                                      <button
                                        className="row-icon-button delete-button"
                                        type="button"
                                        onClick={() =>
                                          onDelete(transaction)
                                        }
                                        aria-label={`Delete ${transaction.note || 'entry'}`}
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )
                )}
              </div>
            )}
          </section>
  )
}
