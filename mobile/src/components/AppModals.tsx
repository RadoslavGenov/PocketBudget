import { Modal, Pressable, Text, TextInput, View } from 'react-native'
import { ChevronRight, LockKeyhole, LogOut, ShieldCheck } from 'lucide-react-native'
import type { BudgetUser, Category } from '../../../src/lib/types'
import type { AppModalState, EntryDraft } from '../domain/types'
import { CategoryModal } from './CategoryModal'
import { EntryModal } from './EntryModal'
import { ActionButton, ErrorText, Field, ModalHeading, PrivacySection, ScreenModal } from './primitives'
import { styles } from '../styles'
import { GREEN, RED, MUTED } from '../theme'

export type AppModalsProps = {
  modal: AppModalState
  categoryReturnModal: Extract<AppModalState, { kind: 'entry' }> | null
  user: BudgetUser
  displayName: string
  categories: Category[]
  entryDraft: EntryDraft | null
  entryBusy: boolean
  entryError: string
  categoryName: string
  categoryIcon: string
  categoryColor: string
  categoryBusy: boolean
  categoryError: string
  passwordDraft: string
  passwordConfirm: string
  passwordBusy: boolean
  passwordError: string
  onModalChange: (modal: AppModalState) => void
  onEntryDraftChange: (draft: EntryDraft | null) => void
  onCategoryNameChange: (value: string) => void
  onCategoryIconChange: (value: string) => void
  onCategoryColorChange: (value: string) => void
  onPasswordDraftChange: (value: string) => void
  onPasswordConfirmChange: (value: string) => void
  onPasswordErrorChange: (value: string) => void
  onSaveEntry: () => void
  onOpenCategory: (type: 'expense' | 'income') => void
  onCloseCategory: () => void
  onSaveCategory: () => void
  onSavePassword: () => void
  onSignOut: () => void
}

export function AppModals(props: AppModalsProps) {
  const {
    modal, categoryReturnModal, user, displayName, categories, entryDraft,
    entryBusy, entryError, categoryName, categoryIcon, categoryColor,
    categoryBusy, categoryError, passwordDraft, passwordConfirm, passwordBusy,
    passwordError, onModalChange, onEntryDraftChange, onCategoryNameChange,
    onCategoryIconChange, onCategoryColorChange, onPasswordDraftChange,
    onPasswordConfirmChange, onPasswordErrorChange, onSaveEntry,
    onOpenCategory, onCloseCategory, onSaveCategory, onSavePassword, onSignOut,
  } = props

  return (
    <>
      <Modal visible={modal?.kind === 'entry'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => onModalChange(null)}>
        {modal?.kind === 'entry' && entryDraft && <EntryModal type={modal.type} editing={Boolean(modal.transaction)} draft={entryDraft} categories={categories.filter((category) => category.type === modal.type)} busy={entryBusy} error={entryError} onChange={(draft) => onEntryDraftChange(draft)} onClose={() => { onModalChange(null); onEntryDraftChange(null) }} onAddCategory={() => onOpenCategory(modal.type)} onSave={onSaveEntry} />}
      </Modal>

      <Modal visible={modal?.kind === 'category'} animationType="slide" presentationStyle="pageSheet" onRequestClose={onCloseCategory}>
        {modal?.kind === 'category' && <CategoryModal type={modal.type} name={categoryName} icon={categoryIcon} color={categoryColor} busy={categoryBusy} error={categoryError} onName={onCategoryNameChange} onIcon={onCategoryIconChange} onColor={onCategoryColorChange} onClose={onCloseCategory} onSave={onSaveCategory} />}
      </Modal>

      <Modal visible={modal?.kind === 'account'} transparent animationType="fade" onRequestClose={() => onModalChange(null)}>
        <View style={styles.modalScrim}>
          <View style={styles.accountSheet}>
            <ModalHeading eyebrow="ACCOUNT" title="Your account" onClose={() => onModalChange(null)} />
            <View style={styles.accountIdentity}><View style={styles.accountAvatar}><Text style={styles.accountAvatarText}>{displayName.slice(0, 1).toUpperCase()}</Text></View><View style={styles.flex}><Text style={styles.accountName}>{displayName}</Text><Text style={styles.accountEmail}>{user.email}</Text></View></View>
            <Pressable onPress={() => { onPasswordDraftChange(''); onPasswordConfirmChange(''); onPasswordErrorChange(''); onModalChange({ kind: 'password' }) }} style={styles.accountAction}><LockKeyhole size={19} color={GREEN} /><Text style={styles.accountActionText}>Set or change password</Text><ChevronRight size={18} color={MUTED} /></Pressable>
            <Pressable onPress={() => onModalChange({ kind: 'privacy' })} style={styles.accountAction}><ShieldCheck size={19} color={GREEN} /><Text style={styles.accountActionText}>Privacy policy</Text><ChevronRight size={18} color={MUTED} /></Pressable>
            <Pressable onPress={onSignOut} style={[styles.accountAction, styles.signOutAction]}><LogOut size={19} color={RED} /><Text style={[styles.accountActionText, { color: RED }]}>Sign out</Text></Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={modal?.kind === 'password'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => onModalChange({ kind: 'account' })}>
        {modal?.kind === 'password' && <ScreenModal title="Set a password" eyebrow="SIGN-IN" onClose={() => onModalChange({ kind: 'account' })}>
          <Text style={styles.modalCopy}>Add email and password sign-in to this account. Use at least 12 characters.</Text>
          <Field label="New password"><TextInput value={passwordDraft} onChangeText={onPasswordDraftChange} secureTextEntry autoComplete="new-password" style={styles.input} /></Field>
          <Field label="Confirm password"><TextInput value={passwordConfirm} onChangeText={onPasswordConfirmChange} secureTextEntry autoComplete="new-password" style={styles.input} /></Field>
          {passwordError ? <ErrorText>{passwordError}</ErrorText> : null}
          <ActionButton title="Save password" busy={passwordBusy} onPress={onSavePassword} color={GREEN} />
        </ScreenModal>}
      </Modal>

      <Modal visible={modal?.kind === 'privacy'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => onModalChange({ kind: 'account' })}>
        {modal?.kind === 'privacy' && <ScreenModal title="Privacy policy" eyebrow="POCKETBUDGET" onClose={() => onModalChange({ kind: 'account' })}>
          <Text style={styles.privacyIntro}>How PocketBudget handles sign-in and budget information.</Text>
          <PrivacySection title="Information we store">When you sign in with Google, PocketBudget receives and stores your Google account identifier, email address, and, when provided, display name. PocketBudget also stores the income and expense entries, notes, dates, and categories you add.</PrivacySection>
          <PrivacySection title="How we use Google information">Google account information is used only to create your PocketBudget account, identify your account when you return, and keep your budget associated with you. PocketBudget does not request access to Gmail, Google Drive, contacts, or other Google services.</PrivacySection>
          <PrivacySection title="Storage and sharing">Account and budget data are stored in Cloudflare D1 for PocketBudget to provide the service. Cloudflare processes data as the hosting and database provider. PocketBudget does not sell personal information or use Google account data for advertising.</PrivacySection>
          <PrivacySection title="Sessions and your choices">Your web sign-in uses a secure cookie. The mobile app stores a revocable session credential in the device’s secure storage. Sessions expire after 60 days without activity. You can sign out at any time and edit or delete individual budget entries. For account deletion requests, use the support email shown on the Google sign-in consent screen.</PrivacySection>
          <PrivacySection title="Contact">For privacy questions or account deletion requests, use the support email shown on the Google sign-in consent screen.</PrivacySection>
        </ScreenModal>}
      </Modal>
    </>
  )
}
