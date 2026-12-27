export type Answer = 0 | 1 | 2 | 3

export interface Question {
  scale: 'phq9' | 'gad7'
  text: string
}

export const TIMEFRAME = 'Over the last two weeks, how often have you been bothered by'

/** Standard PHQ-9 / GAD-7 response wording. Changing it invalidates the published cut-offs. */
export const OPTIONS: readonly { value: Answer; label: string }[] = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' },
]

const phq9 = [
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself, or that you are a failure or have let yourself or your family down',
  'Trouble concentrating on things, such as reading the newspaper or watching television',
  'Moving or speaking so slowly that other people could have noticed, or the opposite: being so fidgety or restless that you have been moving around a lot more than usual',
  'Thoughts that you would be better off dead, or of hurting yourself in some way',
]

const gad7 = [
  'Feeling nervous, anxious, or on edge',
  'Not being able to stop or control worrying',
  'Worrying too much about different things',
  'Trouble relaxing',
  'Being so restless that it is hard to sit still',
  'Becoming easily annoyed or irritable',
  'Feeling afraid, as if something awful might happen',
]

export const QUESTIONS: readonly Question[] = [
  ...phq9.map((text) => ({ scale: 'phq9' as const, text })),
  ...gad7.map((text) => ({ scale: 'gad7' as const, text })),
]

export const PHQ_COUNT = phq9.length
/** PHQ-9 item 9: thoughts of death or self-harm. */
export const SELF_HARM_INDEX = 8
