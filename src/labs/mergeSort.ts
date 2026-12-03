type Entry = { value: number; originalIndex: number }
export type MergeFrame = {
  path: string
  line: number
  action: string
  detail: string
  input: Entry[]
  left: Entry[]
  right: Entry[]
  output: Entry[]
  moved: Entry[]
}
export type SortCall = { input: Entry[]; left?: string; right?: string }

export const mergeCode = [
  'function sort(items) {',
  '  if (items.length < 2) return items;',
  '  const mid = Math.floor(items.length / 2);',
  '  const left = sort(items.slice(0, mid));',
  '  const right = sort(items.slice(mid));',
  '  const out = [];',
  '  let i = 0, j = 0;',
  '  while (i < left.length && j < right.length) {',
  '    if (left[i].value <= right[j].value) {',
  '      out.push(left[i++]);',
  '    } else {',
  '      out.push(right[j++]);',
  '    }',
  '  }',
  '  out.push(...left.slice(i), ...right.slice(j));',
  '  return out;',
  '}',
]

export function traceMergeSort(values: number[]) {
  const frames: MergeFrame[] = []
  const calls: Record<string, SortCall> = {}
  function sort(input: Entry[], path: string): Entry[] {
    const call = calls[path] = {input} as SortCall
    const log = (line: number, action: string, detail: string, left: Entry[] = [], right: Entry[] = [],
      output: Entry[] = [], moved: Entry[] = []) => frames.push({path,line,action,detail,input,left,right,output:[...output],moved})
    if (input.length < 2) {
      log(2,'Return one item','A list with one item is already sorted.',[],[],input)
      return input
    }
    const mid = Math.floor(input.length / 2)
    const first = input.slice(0,mid)
    const second = input.slice(mid)
    call.left = path+'L'
    call.right = path+'R'
    log(3,'Split the list','Cut before index '+mid+'. Each half will be sorted on its own.',first,second)
    log(4,'Sort the left half','This call waits while sort works on the left half.',first,second)
    const left = sort(first,call.left)
    log(5,'Sort the right half','The left half has returned sorted. This call now waits for the right half.',left,second)
    const right = sort(second,call.right)
    const output: Entry[] = []
    let i = 0, j = 0
    log(6,'Start the merge','Both halves are sorted. The merge starts with an empty output.',left,right)
    while (i < left.length && j < right.length) {
      const a = left[i], b = right[j]
      log(9,'Compare the front items',a.value+' is compared with '+b.value+'. The first item from each half is its smallest remaining value.',left.slice(i),right.slice(j),output)
      const takeLeft = a.value <= b.value
      const moved = takeLeft ? left[i++] : right[j++]
      output.push(moved)
      const reason = a.value === b.value ? 'The values tie. The left copy appeared earlier in the input, so it goes first.' :
        moved.value+' is smaller, so it moves into the output.'
      log(takeLeft?10:12,'Move '+moved.value+' from the '+(takeLeft?'left':'right'),reason,left.slice(i),right.slice(j),output,[moved])
    }
    const remaining = [...left.slice(i), ...right.slice(j)]
    output.push(...remaining)
    log(15,'Append the remaining items','One half is empty. Append '+remaining.map(item=>item.value).join(', ')+' from the other half in order.',[],[],output,remaining)
    log(16,path==='root'?'Return the sorted array':'Return the sorted half',
      path==='root'?'The outer call is done. The original input remains available for comparison.':'The waiting parent call can now use this sorted half.',[],[],output)
    return output
  }
  const sorted = sort(values.map((value,originalIndex)=>({value,originalIndex})),'root')
  return {frames,calls,sorted}
}

export function parseMergeInput(text: string) {
  const fields = text.split(',').map(value=>value.trim())
  if (fields.length < 2 || fields.length > 12 || fields.some(field=>!/^[-+]?\d+$/.test(field))) return null
  const values = fields.map(Number)
  return values.every(value=>Number.isInteger(value)&&Math.abs(value)<=999)?values:null
}
