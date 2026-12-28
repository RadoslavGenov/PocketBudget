import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { LockKeyhole, ShieldCheck } from 'lucide-react-native'
import { Field, CreditCardGlyph, Benefit, ErrorText } from '../components/primitives'
import { styles } from '../styles'
import { GREEN } from '../theme'

export type AuthScreenProps = {
  mode: 'signin' | 'signup'
  name: string
  email: string
  password: string
  busy: boolean
  error: string
  onModeChange: (mode: 'signin' | 'signup') => void
  onNameChange: (value: string) => void
  onEmailChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onGoogle: () => void
  onPasswordSubmit: () => void
}

export function AuthScreen({
  mode,
  name,
  email,
  password,
  busy,
  error,
  onModeChange,
  onNameChange,
  onEmailChange,
  onPasswordChange,
  onGoogle,
  onPasswordSubmit,
}: AuthScreenProps) {
  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.authBrandRow}>
          <View style={styles.brandMark}><CreditCardGlyph /></View>
          <Text style={styles.brandText}>Pocket<Text style={styles.brandLight}>Budget</Text></Text>
          <View style={styles.authPrivate}><ShieldCheck size={18} color={GREEN} /><Text style={styles.authPrivateText}>Private by design</Text></View>
        </View>
        <View style={styles.authCard}>
          <View style={styles.heroIcon}><CreditCardGlyph /></View>
          <Text style={styles.eyebrow}>A CALMER VIEW OF YOUR MONEY</Text>
          <Text style={styles.heroTitle}>Your budget,{ '\n' }just for you.</Text>
          <Text style={styles.heroCopy}>Record income and expenses, understand spending by category, and keep your entries private to your account.</Text>
          <View style={styles.authBenefits}>
            <Benefit text="Record and edit income or expenses" />
            <Benefit text="Group entries by your own categories" />
            <Benefit text="See monthly totals and spending" />
          </View>
          <Pressable onPress={onGoogle} disabled={busy} style={({ pressed }) => [styles.googleButton, pressed && styles.pressed, busy && styles.disabled]}>
            {busy ? <ActivityIndicator color="#fff" /> : <><Text style={styles.googleG}>G</Text><Text style={styles.googleText}>Continue with Google</Text></>}
          </Pressable>
          <View style={styles.authDivider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>or use email</Text><View style={styles.dividerLine} /></View>
          <View style={styles.segmented}>
            <Pressable onPress={() => onModeChange('signin')} style={[styles.segment, mode === 'signin' && styles.segmentActive]}><Text style={[styles.segmentText, mode === 'signin' && styles.segmentTextActive]}>Sign in</Text></Pressable>
            <Pressable onPress={() => onModeChange('signup')} style={[styles.segment, mode === 'signup' && styles.segmentActive]}><Text style={[styles.segmentText, mode === 'signup' && styles.segmentTextActive]}>Create account</Text></Pressable>
          </View>
          {mode === 'signup' && <Field label="Name"><TextInput value={name} onChangeText={onNameChange} placeholder="Your name" placeholderTextColor="#A7B2AB" autoCapitalize="words" style={styles.input} /></Field>}
          <Field label="Email"><TextInput value={email} onChangeText={onEmailChange} placeholder="you@example.com" placeholderTextColor="#A7B2AB" keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={styles.input} /></Field>
          <Field label="Password"><TextInput value={password} onChangeText={onPasswordChange} placeholder="At least 12 characters" placeholderTextColor="#A7B2AB" secureTextEntry autoComplete={mode === 'signup' ? 'new-password' : 'password'} style={styles.input} /></Field>
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Pressable onPress={onPasswordSubmit} disabled={busy} style={({ pressed }) => [styles.primaryButton, { backgroundColor: GREEN }, pressed && styles.pressed, busy && styles.disabled]}>
            {busy ? <ActivityIndicator color="#fff" /> : <><LockKeyhole size={18} color="#fff" /><Text style={styles.primaryButtonText}>{mode === 'signup' ? 'Create account' : 'Sign in'}</Text></>}
          </Pressable>
          <Text style={styles.formHint}>Passwords must be at least 12 characters. Password reset is not available; contact support if you lose access.</Text>
        </View>
        <Text style={styles.footerCopy}>Made for your money and your eyes only.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
