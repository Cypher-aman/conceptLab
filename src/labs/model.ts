export type Step = { label: string; ms: number; detail: string }
export type Request = { name: string; status: string; steps: Step[]; headers: string; response: string; offset?: number }
export type Option = { label: string; value: string }
export type Run = { requests: Request[]; passed: boolean; outcome: string }
export type LabCase = {
  title: string
  timed?: boolean
  browser?: boolean
  task: string
  setting: string
  options: Option[]
  initial: string
  diagnosis: string
  initialEvidence: string
  diagnoses: Option[]
  run: (value: string) => Run
}
export const duration = (request: Request) => request.steps.reduce((total, step) => total + step.ms, 0)

export function diagnose(scenario: LabCase, run: Run, evidence: string, cause: string) {
  if (run.passed) return 'Reproduce the failure with the starting setting to diagnose it.'
  if (evidence !== scenario.initialEvidence) return 'Look for the first step where the result changes. Select that step as evidence.'
  if (cause !== scenario.diagnosis) return 'That cause does not explain the selected evidence. Read its detail and try again.'
  return null
}
