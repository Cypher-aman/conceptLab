import cases from './network-cases.json'
import { performanceLabs } from './performance'
import { type LabCase } from './model'

type NetworkCase = {
  title: string; setting: string; bad: string; good: string; phases: string[]
  setup: string; failure: string; fix: string; fail: string; success: string; times?: number[]
}

function makeLab(item: NetworkCase): LabCase {
  const [start, checkpoint, end] = item.phases
  const name = 'Delivery attempt'
  return {
    title: item.title,
    timed: Boolean(item.times),
    task: 'Run the failing case. Select the trace step that explains the result, make a change, and rerun to verify it.',
    setting: item.setting,
    options: [{label:item.bad,value:'initial'},{label:item.good,value:'changed'}],
    initial: 'initial',
    diagnosis: checkpoint,
    initialEvidence: name + '/' + checkpoint,
    diagnoses: [start, checkpoint, end].map(label => ({label,value:label})),
    run(value) {
      const passed = value === 'changed'
      const outcome = passed ? item.success : item.fail
      return {
        passed, outcome,
        requests: [{
          name, status:passed ? 'Target result' : 'Investigate',
          steps: [
            {label:start,ms:1,detail:item.setup},
            {label:checkpoint,ms:item.times ? item.times[passed ? 1 : 0] : 1,detail:passed ? item.fix : item.failure},
            {label:end,ms:item.times?.[2] ?? 1,detail:outcome},
          ],
          headers:item.setting + ': ' + (passed ? item.good : item.bad),
          response:outcome,
        }],
      }
    },
  }
}

const network = Object.fromEntries(Object.entries(cases).map(([slug, item]) => [slug, [makeLab(item)]]))
network.troubleshooting = performanceLabs
export const getLessonLabs = (slug: string): LabCase[] | undefined => Object.hasOwn(network, slug) ? network[slug] : undefined
