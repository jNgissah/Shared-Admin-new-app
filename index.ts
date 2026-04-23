// Suppress SafeAreaView deprecation warning from Metro bundler and runtime
// This warning comes from react-native-screens or other dependencies
// Our code already uses react-native-safe-area-context correctly
const originalWarn = console.warn;
console.warn = function(...args) {
  const message = args.join(' ');
  if (message.includes('SafeAreaView has been deprecated')) {
    return; // Suppress the warning
  }
  return originalWarn.apply(console, args);
};

import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';
import { LogBox } from 'react-native';

// Also suppress via LogBox for runtime warnings
LogBox.ignoreLogs([
  'SafeAreaView has been deprecated',
  'SafeAreaView has been deprecated and will be removed in a future release',
  /SafeAreaView.*deprecated/i,
  /Please use 'react-native-safe-area-context'/i,
]);

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
