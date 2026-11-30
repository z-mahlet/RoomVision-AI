/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    text: '#24342a',
    tint: '#41634d',
    background: '#f5f2e9',
    foreground: '#24342a',
    card: '#fffdf7',
    cardForeground: '#24342a',
    primary: '#41634d',
    primaryForeground: '#fffdf7',
    secondary: '#e9e6db',
    secondaryForeground: '#34473a',
    muted: '#ece9df',
    mutedForeground: '#70796f',
    accent: '#c7795c',
    accentForeground: '#fffaf4',
    destructive: '#b64e3b',
    destructiveForeground: '#ffffff',
    border: '#dcd9ce',
    input: '#dcd9ce',
    softSage: '#dce7d9',
    heroOverlayStart: 'rgba(28, 43, 34, 0.03)',
    heroOverlayEnd: 'rgba(28, 43, 34, 0.86)',
    heroTag: 'rgba(31, 47, 38, 0.52)',
    heroForeground: '#fffdf7',
    heroCaption: 'rgba(255, 253, 247, 0.84)',
  },
  dark: {
    text: '#f4f1e7',
    tint: '#9ebc9c',
    background: '#171e19',
    foreground: '#f4f1e7',
    card: '#222b24',
    cardForeground: '#f4f1e7',
    primary: '#9ebc9c',
    primaryForeground: '#18251c',
    secondary: '#303b32',
    secondaryForeground: '#edf1e8',
    muted: '#2b342d',
    mutedForeground: '#aeb7ac',
    accent: '#dc9d7e',
    accentForeground: '#281c17',
    destructive: '#e08371',
    destructiveForeground: '#321410',
    border: '#3b473d',
    input: '#3b473d',
    softSage: '#344438',
    heroOverlayStart: 'rgba(10, 17, 12, 0.02)',
    heroOverlayEnd: 'rgba(10, 17, 12, 0.9)',
    heroTag: 'rgba(10, 17, 12, 0.58)',
    heroForeground: '#f4f1e7',
    heroCaption: 'rgba(244, 241, 231, 0.84)',
  },

  radius: 20,
};

export default colors;
