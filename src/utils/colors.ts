/**
 * Color constants matching the shared admin app
 * Gradient: linear-gradient(315deg, #17dddd 0%, #1760d3 74%)
 */

export const GRADIENT_COLORS = {
  cyan: '#17dddd',      // Start color of gradient
  blue: '#1760d3',      // End color of gradient
  primary: '#1976d2',   // Primary blue used in buttons and text
  lightBlue: '#e0eff9', // Light blue background for buttons
} as const;

export const GRADIENT_CONFIG = {
  colors: [GRADIENT_COLORS.cyan, GRADIENT_COLORS.blue],
  // 315deg gradient direction (diagonal from top-left to bottom-right)
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
  locations: [0, 0.74], // 0% to 74% as per CSS gradient
} as const;

// Color palette for consistent use
export const COLORS = {
  primary: GRADIENT_COLORS.primary,
  gradient: {
    start: GRADIENT_COLORS.cyan,
    end: GRADIENT_COLORS.blue,
  },
  button: {
    lightBlue: GRADIENT_COLORS.lightBlue,
    text: GRADIENT_COLORS.primary,
  },
} as const;
