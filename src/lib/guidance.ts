import type { Lifestyle } from './lifestyle'
import type { Result } from './scoring'

export interface Step {
  title: string
  body: string
}

export function headline(r: Result): Step {
  if (r.selfHarm)
    return {
      title: 'Please talk to someone today',
      body: 'You said you have had thoughts of being better off dead or of hurting yourself. Those thoughts are more common than people think, and they can ease with help. You don’t have to be in an emergency to call.',
    }
  if (r.level === 'High')
    return {
      title: 'This deserves real support',
      body: 'Your answers describe a heavy two weeks. That is worth taking to a doctor or therapist soon, and you can bring this page with you.',
    }
  if (r.level === 'Moderate')
    return {
      title: 'Something is weighing on you',
      body: 'Your answers show symptoms that are worth paying attention to. Small changes can help, and so can talking it through with someone.',
    }
  return {
    title: 'Fairly steady right now',
    body: 'Your answers show few symptoms over the last two weeks. If that doesn’t match how you feel, trust the feeling and talk to someone anyway.',
  }
}

export function nextSteps(r: Result, life: Partial<Lifestyle>): Step[] {
  const steps: Step[] = []
  if (r.selfHarm)
    steps.push(
      { title: 'Stay near someone you trust', body: 'Tell them plainly what you told this page. You don’t need the right words.' },
      { title: 'Put distance between you and anything you could use to hurt yourself', body: 'Ask someone else to hold on to it for now.' },
    )
  if (r.level === 'High')
    steps.push({ title: 'Book a doctor or therapist this week', body: 'Say you completed a PHQ-9 and GAD-7 and share both scores. They will know what the numbers mean.' })
  else if (r.level === 'Moderate')
    steps.push({ title: 'Consider a conversation with a professional', body: 'A doctor or counsellor can tell whether this is a rough patch or something to treat.' })
  if (life.food !== undefined && life.food >= 2)
    steps.push({ title: 'Get help with food', body: 'Running short wears anyone down. A food bank or community kitchen near you can take some of that weight.' })
  if (life.sleep === 0)
    steps.push({ title: 'Protect your sleep', body: 'You are getting under six hours. Try one fixed wake-up time every day, weekends included.' })
  else if (life.sleep === 5)
    steps.push({ title: 'Mention the long sleep', body: 'Ten hours or more a night can be a symptom in itself. It is useful for a doctor to know.' })
  if (life.exercise !== undefined && life.exercise <= 1)
    steps.push({ title: 'Start with a ten-minute walk', body: 'Regular movement helps with both mood and worry. Short and often is enough to begin.' })
  if (r.gad7 >= 10)
    steps.push({ title: 'Name one thing you can put down', body: 'Pick a single commitment to delay, share or drop this week.' })
  if (r.level === 'Low')
    steps.push({ title: 'Keep what is working', body: 'Notice what helped these two weeks, whether people, routine or rest, and keep room for it.' })
  steps.push({ title: 'Check in again in two weeks', body: 'Both questionnaires look at a two-week window, so that is when a change will show.' })
  return steps
}
