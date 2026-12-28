import { type ReactNode } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Circle, G } from 'react-native-svg'
import { Plus, X } from 'lucide-react-native'
import { CategoryIcon } from '../category-icons'
import { formatCompact } from '../domain/budget'
import { styles } from '../styles'
import { GREEN, MUTED, RED } from '../theme'

export function IconButton({ onPress, label, children }: { onPress: () => void; label: string; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
      {children}
    </Pressable>
  )
}

export function Field({ label, children, style }: { label: string; children: ReactNode; style?: object }) {
  return <View style={[styles.field, style]}><Text style={styles.fieldLabel}>{label}</Text>{children}</View>
}

export function Donut({
  expenseCents,
  incomeCents,
  categories,
  privacyHidden,
  width,
}: {
  expenseCents: number
  incomeCents: number
  categories: Array<{ color: string; amountCents: number }>
  privacyHidden: boolean
  width: number
}) {
  const size = Math.min(290, Math.max(220, width - 58))
  const strokeWidth = Math.max(21, Math.min(28, size * 0.095))
  const center = size / 2
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const total = categories.reduce((sum, item) => sum + item.amountCents, 0)
  let offset = 0
  return (
    <View style={[styles.donutWrap, { width: size, height: size }]}>
      <View style={StyleSheet.absoluteFill}>
        <DonutSvg
          size={size}
          center={center}
          radius={radius}
          strokeWidth={strokeWidth}
          circumference={circumference}
          categories={categories}
          total={total}
          offset={offset}
        />
      </View>
      <View style={styles.donutCenter}>
        <Text style={styles.donutLabel}>Expenses</Text>
        <Text style={[styles.donutValue, { color: RED }]} numberOfLines={1} adjustsFontSizeToFit>
          {privacyHidden ? '••••••' : formatCompact(expenseCents)}
        </Text>
        <View style={styles.donutSpacer} />
        <Text style={styles.donutLabel}>Income</Text>
        <Text style={[styles.donutValue, { color: GREEN }]} numberOfLines={1} adjustsFontSizeToFit>
          {privacyHidden ? '••••••' : formatCompact(incomeCents)}
        </Text>
      </View>
    </View>
  )
}

function DonutSvg({
  size, center, radius, strokeWidth, circumference, categories, total, offset,
}: {
  size: number
  center: number
  radius: number
  strokeWidth: number
  circumference: number
  categories: Array<{ color: string; amountCents: number }>
  total: number
  offset: number
}) {
  let consumed = offset
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={center} cy={center} r={radius} fill="none" stroke="#EEF2EF" strokeWidth={strokeWidth} />
      <G rotation={-90} originX={center} originY={center}>
        {categories.map((category, index) => {
          const length = total > 0 ? (category.amountCents / total) * circumference : 0
          const itemOffset = consumed
          consumed += length
          return (
            <Circle
              key={`${category.color}-${index}`}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={category.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${length} ${circumference}`}
              strokeDashoffset={-itemOffset}
            />
          )
        })}
      </G>
    </Svg>
  )
}

export function CreditCardGlyph() {
  return <View style={styles.cardGlyph}><View style={styles.cardGlyphLine} /><View style={styles.cardGlyphDot} /></View>
}

export function Benefit({ text }: { text: string }) {
  return <View style={styles.benefitRow}><View style={styles.benefitDot} /><Text style={styles.benefitText}>{text}</Text></View>
}

export function EditGlyph() {
  return <Text style={styles.editGlyph}>✎</Text>
}

export function ModalHeading({ eyebrow, title, onClose }: { eyebrow: string; title: string; onClose: () => void }) {
  return (
    <View style={styles.modalHeading}>
      <View style={styles.flex}><Text style={styles.eyebrow}>{eyebrow}</Text><Text style={styles.modalTitle}>{title}</Text></View>
      <IconButton onPress={onClose} label="Close"><X size={21} color={MUTED} /></IconButton>
    </View>
  )
}

export function ScreenModal({ title, eyebrow, onClose, children }: { title: string; eyebrow: string; onClose: () => void; children: ReactNode }) {
  return (
    <SafeAreaView style={styles.modalPage}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
          <ModalHeading eyebrow={eyebrow} title={title} onClose={onClose} />
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export function ActionButton({ title, busy, onPress, color }: { title: string; busy: boolean; onPress: () => void; color: string }) {
  return <Pressable onPress={onPress} disabled={busy} style={({ pressed }) => [styles.primaryButton, { backgroundColor: color }, pressed && styles.pressed, busy && styles.disabled]}>{busy ? <ActivityIndicator color="#fff" /> : <><Plus size={20} color="#fff" /><Text style={styles.primaryButtonText}>{title}</Text></>}</Pressable>
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <View style={styles.formError}><Text style={styles.formErrorText}>{children}</Text></View>
}

export function PrivacySection({ title, children }: { title: string; children: ReactNode }) {
  return <View style={styles.privacySection}><Text style={styles.privacyTitle}>{title}</Text><Text style={styles.privacyBody}>{children}</Text></View>
}

