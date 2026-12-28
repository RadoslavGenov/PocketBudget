import './App.css'
import { AuthGate } from './features/auth/AuthGate'
import { useBudgetController } from './features/app/useBudgetController'
import { DashboardPage } from './features/budget/DashboardPage'
import { PrivacyPage } from './pages/PrivacyPage'

export default function App() {
  const app = useBudgetController()

  if (window.location.pathname === '/privacy') return <PrivacyPage />
  if (app.authLoading || !app.user) {
    return <AuthGate loading={app.authLoading} message={app.authMessage} mode={app.authMode} email={app.authEmail} password={app.authPassword} name={app.authName} saving={app.authSaving} onModeChange={app.setAuthMode} onEmailChange={app.setAuthEmail} onPasswordChange={app.setAuthPassword} onNameChange={app.setAuthName} onSubmit={(event) => void app.submitPasswordAuth(event)} />
  }

  return <DashboardPage
    user={app.user}
    balance={app.allTimeBalance}
    balanceHidden={app.balanceHidden}
    onToggleBalance={() => app.setBalanceHidden((hidden) => !hidden)}
    passwordFormOpen={app.passwordFormOpen}
    setPasswordFormOpen={app.setPasswordFormOpen}
    newPassword={app.newPassword}
    setNewPassword={app.setNewPassword}
    authSaving={app.authSaving}
    onSavePassword={(event) => void app.savePassword(event)}
    signingOut={app.signingOut}
    onSignOut={() => void app.signOut()}
    error={app.error}
    onReload={() => void app.loadData()}
    month={app.month}
    isCurrentMonth={app.isCurrentMonth}
    monthIncome={app.monthIncome}
    monthExpenses={app.monthExpenses}
    monthTransactions={app.monthTransactions}
    expenseGroups={app.expenseGroups}
    incomeGroups={app.incomeGroups}
    loading={app.loading}
    expandedGroups={app.expandedGroups}
    onChangeMonth={app.changeMonth}
    onChooseType={app.chooseType}
    editingId={app.editingId}
    setEditingId={app.setEditingId}
    entryDialogOpen={app.entryDialogOpen}
    setEntryDialogOpen={app.setEntryDialogOpen}
    draft={app.draft}
    setDraft={app.setDraft}
    availableCategories={app.availableCategories}
    saving={app.saving}
    onSaveTransaction={(event) => void app.saveTransaction(event)}
    onCancelEdit={app.cancelEdit}
    categoryDraft={app.categoryDraft}
    setCategoryDraft={app.setCategoryDraft}
    categoryDialog={app.categoryDialog}
    setCategoryDialog={app.setCategoryDialog}
    categorySaving={app.categorySaving}
    iconSearch={app.iconSearch}
    setIconSearch={app.setIconSearch}
    onSaveCategory={(event) => void app.saveCategory(event)}
    onToggleGroup={app.toggleCategoryGroup}
    onEditTransaction={app.startEdit}
    onDeleteTransaction={(transaction) => void app.deleteTransaction(transaction)}
  />
}
