/**
 * The questions the model reads. Training and the app share these definitions, so an option on
 * screen always means the same thing as the group of people it was trained on.
 */
interface Factor {
  label: string
  question: string
  hint?: string
  options: readonly string[]
}

export const FACTORS = {
  age: { label: 'Age', question: 'Your age', options: ['20s', '30s', '40s', '50s', '60s', '70 or over'] },
  sex: { label: 'Sex', question: 'Your sex', options: ['Female', 'Male', 'Prefer not to say'] },
  sleep: { label: 'Sleep', question: 'Sleep on a usual work night', options: ['Under 6 hours', '6 to 7', '7 to 8', '8 to 9', '9 to 10', '10 or more'] },
  bedtime: { label: 'Bedtime', question: 'When you usually fall asleep', options: ['Before 10 pm', '10 to 11', '11 to 12', '12 to 1 am', 'After 1 am'] },
  exercise: { label: 'Exercise', question: 'Exercise in a usual week', hint: 'In your free time. Count hard exercise, like running, twice.', options: ['None', 'Under 1 hour', '1 to 2½ hours', '2½ to 5 hours', 'Over 5 hours'] },
  smoking: { label: 'Smoking', question: 'Cigarettes', options: ['Never smoked', 'Quit', 'Some days', 'Every day'] },
  work: { label: 'Work', question: 'Work at the moment', options: ['Working', 'Looking for work', 'Not working'] },
  relationship: { label: 'Relationship', question: 'Relationship', options: ['With a partner', 'Separated or widowed', 'Never married'] },
  food: { label: 'Money for food', question: 'Money for food in the past year', options: ['Always enough', 'A worry at times', 'Bought cheaper or less', 'Skipped meals'] },
  health: { label: 'Physical health', question: 'Your health in general', options: ['Excellent', 'Very good', 'Good', 'Fair', 'Poor'] },
} as const satisfies Record<string, Factor>

export type FactorId = keyof typeof FACTORS
export const FACTOR_IDS = Object.keys(FACTORS) as FactorId[]

/** The position of the chosen option for each question. */
export type Lifestyle = Record<FactorId, number>

export const isComplete = (life: Partial<Lifestyle>): life is Lifestyle => FACTOR_IDS.every((id) => life[id] !== undefined)
export const answerText = (id: FactorId, life: Partial<Lifestyle>): string | undefined => FACTORS[id].options[life[id] ?? -1]
