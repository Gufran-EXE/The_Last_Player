import { THE_TWELVE } from './roster'

export interface CreditSection {
  heading: string
  lines: readonly string[]
  /** Renders the section in the warning colour. Used once, deliberately. */
  warn?: boolean
}

/** Credits. The studio and people are fictional (narrative.md). The real libraries are credited honestly. */
export const CREDITS: readonly CreditSection[] = [
  { heading: 'THE LAST PLAYER', lines: ['A work of fiction.', 'Nothing here accesses your device.'] },
  {
    heading: 'DUSTLINE (2001 - 2004)',
    lines: [
      'Hollowlight Interactive',
      'Design . . . . . . . Elias Ward',
      'Production . . . . . Ruth Calloway',
      'Network & QA . . . . Mara Voss',
      'Behavior Modeling . . Dr. Ines Okafor',
    ],
  },
  {
    heading: 'SERVER 04: THE LAST TWELVE',
    lines: THE_TWELVE.map((entry) => entry.handle),
  },
  { heading: 'SLOT 13', lines: ['PLAYER_13 . . . . . . . . NOT FOUND'], warn: true },
  {
    heading: 'ENGINE',
    lines: ['React . Three.js . React Three Fiber', 'Howler.js . Framer Motion . Zustand . Tailwind CSS'],
  },
  { heading: 'TYPE', lines: ['VT323 . Cormorant SC', '(SIL Open Font License)'] },
  { heading: 'MUSIC', lines: ['"Haunted House Ambience" by placidplace', '(Pixabay Content License)'] },
  { heading: 'SPECIAL THANKS', lines: ['Everyone who kept a seat.'] },
]
