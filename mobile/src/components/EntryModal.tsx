import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { ArrowDownLeft, ArrowUpRight, Check, LockKeyhole, Plus } from 'lucide-react-native'
import type { Category, TransactionType } from '../../../src/lib/types'
import { CategoryIcon } from '../category-icons'
import type { EntryDraft } from '../domain/types'
import { primaryFor, tint, typeLabel } from '../domain/budget'
import { ActionButton, ErrorText, Field, ScreenModal } from './primitives'
import { styles } from '../styles'
import { GREEN, GREEN_DARK, RED } from '../theme'

export function EntryModal({
  type, editing, draft, categories, busy, error, onChange, onClose, onAddCategory, onSave,
}: {
  type: TransactionType
  editing: boolean
  draft: EntryDraft
  categories: Category[]
  busy: boolean
  error: string
  onChange: (draft: EntryDraft) => void
  onClose: () => void
  onAddCategory: () => void
  onSave: () => void
}) {
  const color = primaryFor(type)
  return (
    <ScreenModal title={`${editing ? 'Edit' : 'Create an'} ${typeLabel(type).toLowerCase()}`} eyebrow="QUICK & SIMPLE" onClose={onClose}>
      <View style={styles.entryTypeToggle}>
        {(['expense', 'income'] as const).map((nextType) => {
          const selected = type === nextType
          const nextColor = primaryFor(nextType)
          return <View key={nextType} style={[styles.entryTypePill, selected && { backgroundColor: tint(nextColor, 0.09), borderColor: tint(nextColor, 0.55) }]}>
            {nextType === 'expense' ? <ArrowDownLeft size={18} color={selected ? nextColor : '#9AA69E'} /> : <ArrowUpRight size={18} color={selected ? nextColor : '#9AA69E'} />}
            <Text style={[styles.entryTypeText, selected && { color: nextColor }]}>{typeLabel(nextType)}</Text>
          </View>
        })}
      </View>
      <Field label="Amount"><View style={styles.amountInputWrap}><Text style={styles.currencyMark}>€</Text><TextInput value={draft.amount} onChangeText={(amount) => onChange({ ...draft, amount })} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#C8D1CB" style={styles.amountInput} /><Text style={styles.currencyCode}>EUR</Text></View></Field>
      <View style={styles.categoryHeading}><Text style={styles.fieldLabel}>Category</Text><Pressable onPress={onAddCategory} style={styles.addCategoryButton}><Plus size={17} color={GREEN} /><Text style={styles.addCategoryText}>Add new</Text></Pressable></View>
      {categories.length ? <View style={styles.categoryGrid}>{categories.map((category) => {
        const selected = category.id === draft.categoryId
        return <Pressable key={category.id} onPress={() => onChange({ ...draft, categoryId: category.id })} style={({ pressed }) => [styles.entryCategoryTile, selected && { borderColor: tint(category.color, 0.7), backgroundColor: tint(category.color, 0.06) }, pressed && styles.pressed]}>
          <View style={[styles.entryCategoryIcon, { backgroundColor: tint(category.color, 0.14) }]}><CategoryIcon name={category.icon} size={19} color={category.color} /></View>
          <Text style={[styles.entryCategoryName, selected && { color: GREEN_DARK }]} numberOfLines={1}>{category.name}</Text>
          {selected ? <Check size={16} color={GREEN} /> : null}
        </Pressable>
      })}</View> : <Text style={styles.noCategories}>Create a category to start adding entries.</Text>}
      <View style={styles.dateNoteRow}>
        <Field label="Date" style={styles.halfField}><TextInput value={draft.date} onChangeText={(date) => onChange({ ...draft, date })} placeholder="YYYY-MM-DD" placeholderTextColor="#A7B2AB" autoCapitalize="none" style={styles.input} /></Field>
        <Field label="Note (optional)" style={styles.halfField}><TextInput value={draft.note} onChangeText={(note) => onChange({ ...draft, note })} placeholder="What was it for?" placeholderTextColor="#A7B2AB" style={styles.input} /></Field>
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <ActionButton title={editing ? `Save ${typeLabel(type).toLowerCase()}` : `Save ${typeLabel(type).toLowerCase()}`} busy={busy} onPress={onSave} color={color} />
      <View style={styles.privateNote}><LockKeyhole size={16} color="#78A184" /><Text style={styles.privateNoteText}>Your budget is only visible to your account</Text></View>
    </ScreenModal>
  )
}

