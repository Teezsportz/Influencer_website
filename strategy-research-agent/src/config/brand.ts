/**
 * Branding — the one file to edit to rebrand the app and the exported decks.
 * Colours are hex without '#', so they work in both CSS and PowerPoint.
 */
export const brand = {
  appName: "Strategy Lab",
  tagline: "4C Research Agent",
  agencyName: "Your Agency", // appears in the deck footer
  colors: {
    ink: "16181D", // primary text / dark backgrounds
    paper: "FFFFFF",
    muted: "6B7280",
    line: "E5E7EB",
    accent: "E4572E", // highlight colour (buttons, insight cards)
    // One colour per C, used for stage tags in the app and section slides in the deck
    category: "2F6FDE",
    competition: "7A4FD6",
    consumer: "0E9F6E",
    culture: "D98A00",
    insights: "E4572E",
  },
  deckFont: "Arial",
} as const;

export const hex = (c: string) => `#${c}`;
