import { ArrowLeft, ArrowRight, Plus } from 'lucide-react'
import { displayMonth, formatMoney } from '../../../lib/money'
import { donutGradient, type BudgetGroup } from '../../../lib/budget'
import type { TransactionType } from '../../../lib/types'

type OverviewCardProps = {
  month: Date
  isCurrentMonth: boolean
  monthExpenses: number
  monthIncome: number
  expenseGroups: BudgetGroup[]
  onChangeMonth: (direction: number) => void
  chooseType: (type: TransactionType) => void
  setEditingId: (id: string | null) => void
  setEntryDialogOpen: (open: boolean) => void
}

export function OverviewCard({ month, isCurrentMonth, monthExpenses, monthIncome, expenseGroups, onChangeMonth, chooseType, setEditingId, setEntryDialogOpen }: OverviewCardProps) {
  return (
            <div className="overview-column">
              <section className="card spending-card">
                <div
                  className="month-picker breakdown-month-picker"
                  aria-label="Choose month"
                >
                  <button
                    type="button"
                    className="icon-button month-arrow"
                    onClick={() => onChangeMonth(-1)}
                    aria-label="Previous month"
                  >
                    <ArrowLeft size={17} />
                  </button>
                  <div className="month-name">
                    <span>MONTHLY OVERVIEW</span>
                    {displayMonth(month)}
                  </div>
                  <button
                    type="button"
                    className="icon-button month-arrow"
                    onClick={() => onChangeMonth(1)}
                    aria-label="Next month"
                    disabled={isCurrentMonth}
                  >
                    <ArrowRight size={17} />
                  </button>
                </div>
                <div className="spending-content">
                  {monthExpenses > 0 ? (
                    <div
                      className="donut"
                      style={{ background: donutGradient(expenseGroups) }}
                      role="img"
                      aria-label={`Spending by category. Expenses ${formatMoney(monthExpenses)}. Income ${formatMoney(monthIncome)}.`}
                    >
                      <div className="donut-hole">
                        <div className="donut-center-values">
                          <span className="donut-period">This month</span>
                          <div className="donut-center-row expense-center-value">
                            <span>Spent</span>
                            <strong>
                              {formatMoney(monthExpenses, { compact: true })}
                            </strong>
                          </div>
                          <div className="donut-center-row income-center-value">
                            <span>Earned</span>
                            <strong>
                              {formatMoney(monthIncome, { compact: true })}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="donut donut-empty"
                      role="img"
                      aria-label={`No spending recorded. Expenses ${formatMoney(monthExpenses)}. Income ${formatMoney(monthIncome)}.`}
                    >
                      <div className="donut-hole">
                        <div className="donut-center-values">
                          <span className="donut-period">This month</span>
                          <div className="donut-center-row expense-center-value">
                            <span>Spent</span>
                            <strong>
                              {formatMoney(monthExpenses, { compact: true })}
                            </strong>
                          </div>
                          <div className="donut-center-row income-center-value">
                            <span>Earned</span>
                            <strong>
                              {formatMoney(monthIncome, { compact: true })}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="spending-details">
                    <div
                      className="entry-launch-actions"
                      aria-label="Add an entry"
                    >
                      <button
                        type="button"
                        className="mobile-add-expense"
                        onClick={() => {
                          chooseType('expense')
                          setEditingId(null)
                          setEntryDialogOpen(true)
                        }}
                      >
                        <Plus size={19} />
                        Expense
                      </button>
                      <button
                        type="button"
                        className="mobile-add-income"
                        onClick={() => {
                          chooseType('income')
                          setEditingId(null)
                          setEntryDialogOpen(true)
                        }}
                      >
                        <Plus size={19} />
                        Income
                      </button>
                    </div>
                    {expenseGroups.length > 0 ? (
                      <div className="legend-list">
                        {expenseGroups.slice(0, 5).map((group) => {
                          const category = group.category
                          const share = Math.round(
                            (group.total / monthExpenses) * 100
                          )
                          return (
                            <div className="legend-row" key={group.id}>
                              <span
                                className="legend-dot"
                                style={{
                                  backgroundColor: category?.color ?? '#87928c'
                                }}
                              />
                              <span
                                className="legend-name"
                                style={{
                                  color: category?.color ?? '#87928c'
                                }}
                              >
                                {category?.name ?? 'Category'}
                              </span>
                              <span
                                style={{
                                  color: category?.color ?? '#87928c'
                                }}
                                className="legend-value"
                              >
                                {share === 0 ? '< 1' : share}%
                              </span>
                            </div>
                          )
                        })}
                        {expenseGroups.length > 5 && (
                          <p className="legend-more">
                            +{expenseGroups.length - 5} more categories
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="no-breakdown">No spending categories yet</p>
                    )}
                  </div>
                </div>
              </section>
            </div>
  )
}
