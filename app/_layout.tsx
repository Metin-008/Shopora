import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';
import { ShopProvider } from '@/context/ShopContext';
import { ShoporaSplash } from '@/components/ShoporaSplash';
import { useCallback, useEffect, useState } from 'react';

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);
  const finishSplash = useCallback(() => setShowSplash(false), []);

  useEffect(() => {
    const safetyTimer = setTimeout(finishSplash, 1000);
    return () => clearTimeout(safetyTimer);
  }, [finishSplash]);

  return (
    <SafeAreaProvider>
      <ShopProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 110,
          animationTypeForReplace: 'push',
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
          freezeOnBlur: true,
          contentStyle: { backgroundColor: colors.background },
        }}>
          <Stack.Screen name="index" options={{ animation: 'none' }} />
          <Stack.Screen name="wishlist" options={{ animation: 'none' }} />
          <Stack.Screen name="cart" options={{ animation: 'none' }} />
          <Stack.Screen name="profile" options={{ animation: 'none' }} />
          <Stack.Screen name="categories/[id]" options={{ animation: 'none', gestureEnabled: false }} />
          <Stack.Screen name="special-categories" options={{ animation: 'none', gestureEnabled: false }} />
          <Stack.Screen name="search" options={{ animation: 'fade_from_bottom', animationDuration: 190, gestureEnabled: true, freezeOnBlur: false }} />
          <Stack.Screen name="product/[id]" options={{ animation: 'slide_from_right', animationDuration: 115, gestureEnabled: true }} />
          <Stack.Screen name="checkout" options={{ animation: 'slide_from_bottom', animationDuration: 120, gestureEnabled: true }} />
          <Stack.Screen name="login" options={{ animation: 'fade_from_bottom', animationDuration: 105 }} />
          <Stack.Screen name="register" options={{ animation: 'fade_from_bottom', animationDuration: 105 }} />
          <Stack.Screen name="forgot-password" options={{ animation: 'fade_from_bottom', animationDuration: 105 }} />
        </Stack>
        {showSplash && <ShoporaSplash onFinish={finishSplash} />}
      </ShopProvider>
    </SafeAreaProvider>
  );
}
