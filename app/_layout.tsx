import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';
import { ShopProvider } from '@/context/ShopContext';
import { AppToast } from '@/components/AppToast';
import { ShoporaSplash } from '@/components/ShoporaSplash';
import { useState } from 'react';

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);
  return (
    <SafeAreaProvider>
      <ShopProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, animation: 'none', gestureEnabled: true, freezeOnBlur: true, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="search" options={{ animation: 'fade', animationDuration: 140, gestureEnabled: true }} />
        </Stack>
        <AppToast />
        {showSplash && <ShoporaSplash onFinish={() => setShowSplash(false)} />}
      </ShopProvider>
    </SafeAreaProvider>
  );
}
