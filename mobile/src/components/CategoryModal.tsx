import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { Check } from 'lucide-react-native'
import type { TransactionType } from '../../../src/lib/types'
import { CategoryIcon, iconChoices } from '../category-icons'
import { primaryFor, tint, typeLabel } from '../domain/budget'
import { ActionButton, ErrorText, Field, ScreenModal } from './primitives'
import { styles } from '../styles'
import { COLORS, GREEN } from '../theme'

export function CategoryModal({
  type, name, icon, color, busy, error, onName, onIcon, onColor, onClose, onSave,
}: {
  type: TransactionType
  name: string
  icon: string
  color: string
  busy: boolean
  error: string
  onName: (name: string) => void
  onIcon: (icon: string) => void
  onColor: (color: string) => void
  onClose: () => void
  onSave: () => void
}) {
  return (
    <ScreenModal title="New category" eyebrow="MAKE IT YOURS" onClose={onClose}>
      <Field label="Name"><TextInput value={name} onChangeText={onName} placeholder="e.g. Weekend trips" placeholderTextColor="#A7B2AB" maxLength={36} style={styles.input} /></Field>
      <Field label="Type"><View style={styles.typeReadOnly}><View style={[styles.typeReadOnlyDot, { backgroundColor: primaryFor(type) }]} /><Text style={[styles.typeReadOnlyText, { color: primaryFor(type) }]}>{typeLabel(type)}</Text></View></Field>
      <Field label="Pick an icon">
        <ScrollView style={styles.iconScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          <View style={styles.iconGrid}>{iconChoices.map((choice) => {
            const selected = choice === icon
            return <Pressable key={choice} onPress={() => onIcon(choice)} accessibilityRole="button" accessibilityLabel={`Choose ${choice} icon`} accessibilityState={{ selected }} style={({ pressed }) => [styles.iconChoice, selected && { borderColor: color, backgroundColor: tint(color, 0.13) }, pressed && styles.pressed]}>
              <CategoryIcon name={choice} size={21} color={selected ? color : '#798980'} />
            </Pressable>
          })}</View>
        </ScrollView>
      </Field>
      <Field label="Choose a color">
        <View style={styles.colorGrid}>{COLORS.map((item) => {
          const selected = item === color
          return <Pressable key={item} onPress={() => onColor(item)} accessibilityRole="button" accessibilityLabel={`Choose color ${item}`} accessibilityState={{ selected }} style={[styles.colorChoice, { backgroundColor: item }, selected && styles.colorChoiceSelected]}>
            {selected ? <Check size={19} color="#fff" strokeWidth={3} /> : null}
          </Pressable>
        })}</View>
      </Field>
      <View style={[styles.categoryPreview, { borderColor: tint(color, 0.5), backgroundColor: tint(color, 0.07) }]}>
        <View style={[styles.categoryPreviewIcon, { backgroundColor: tint(color, 0.15) }]}><CategoryIcon name={icon} size={21} color={color} /></View>
        <Text style={[styles.categoryPreviewName, { color }]} numberOfLines={1}>{name || 'New category'}</Text>
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <ActionButton title="Create category" busy={busy} onPress={onSave} color={GREEN} />
    </ScreenModal>
  )
}

