import { ActivityIndicator, Text, useWindowDimensions } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { AppModals } from './src/components/AppModals'
import { DashboardScreen } from './src/screens/DashboardScreen'
import { AuthScreen } from './src/screens/AuthScreen'
import { usePocketBudget } from './src/hooks/usePocketBudget'
import { styles } from './src/styles'
import { GREEN } from './src/theme'

function AppContent() {
  const { width } = useWindowDimensions()
  const app = usePocketBudget()

  if (app.booting) {
    return <SafeAreaView style={styles.boot}><StatusBar style="dark" /><ActivityIndicator color={GREEN} size="large" /><Text style={styles.bootText}>Opening PocketBudget</Text></SafeAreaView>
  }

  if (!app.user || !app.token || !app.modalProps) {
    return <SafeAreaView style={styles.screen}><StatusBar style="dark" /><AuthScreen {...app.authProps} /></SafeAreaView>
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <DashboardScreen {...app.dashboardProps} width={width} />
      <AppModals {...app.modalProps} />
    </SafeAreaView>
  )
}

export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>
}
