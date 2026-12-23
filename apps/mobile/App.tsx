import "./global.css";
import { useFonts } from 'expo-font';
import { typography } from '@esparex/design-tokens';
import React from "react";
import { AppProvider } from "./src/providers";
import { AppErrorBoundary } from "./src/providers/AppErrorBoundary";
import { services } from "./src/bootstrap";
import { RootNavigator } from "./src/navigation/RootNavigator";

const { nativeFaces } = typography;
const fonts = {
  [nativeFaces.normal]: require('../../packages/design-tokens/fonts/PlusJakartaSans-400.ttf'),
  [nativeFaces.medium]: require('../../packages/design-tokens/fonts/PlusJakartaSans-500.ttf'),
  [nativeFaces.semibold]: require('../../packages/design-tokens/fonts/PlusJakartaSans-600.ttf'),
  [nativeFaces.bold]: require('../../packages/design-tokens/fonts/PlusJakartaSans-700.ttf'),
};

export default function App() {
  const [loaded, error] = useFonts(fonts);
  // A damaged asset must never prevent access to the app.
  if (!loaded && !error) return null;

  return (
    <AppErrorBoundary>
      <AppProvider services={services}>
        <RootNavigator />
      </AppProvider>
    </AppErrorBoundary>
  );
}
