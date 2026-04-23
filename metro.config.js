const {getDefaultConfig} = require('expo/metro-config');
const {withNativeWind} = require('nativewind/metro');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Add parent directory to watchFolders so Metro can resolve files outside new-app
config.watchFolders = [
  path.resolve(__dirname, '..'),
];

// Allow resolving modules from parent directory
config.resolver.sourceExts = [...(config.resolver.sourceExts || []), 'js', 'jsx', 'ts', 'tsx'];

// Suppress SafeAreaView deprecation warnings from Metro bundler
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

module.exports = withNativeWind(config, { input: './global.css' });
