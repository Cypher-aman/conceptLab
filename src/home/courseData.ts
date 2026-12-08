type Lecture = { title: string; minutes: number; concept?: string }
type Course = {
  name: string
  count: number
  lectures: Lecture[]
  splitAfter?: string
  subject?: string
}
const lecture = (title: string, minutes: number, concept?: string): Lecture => ({ title, minutes, concept })

export const courses = {
  net: { name: 'Computer networks', count: 14, splitAfter: 'Computer', subject: 'computer-networks', lectures: [
    lecture('The layered model of networks', 28, 'network-basics'), lecture('TCP handshakes and reliability', 32, 'tcp'), lecture('DNS and name resolution', 27, 'dns'),
  ] },
  sys: { name: 'System design', count: 12, subject: 'high-level-design', lectures: [lecture('Load balancing', 30, 'load-balancer'), lecture('Caching and eviction', 28)] },
  ai: { name: 'AI engineering', count: 11, lectures: [lecture('Attention in transformers', 35), lecture('Retrieval for AI models', 30)] },
  os: { name: 'Operating systems', count: 10, splitAfter: 'Operating', subject: 'operating-systems', lectures: [lecture('CPU scheduling', 30), lecture('Virtual memory', 32)] },
  db: { name: 'Databases', count: 9, subject: 'databases', lectures: [lecture('Database indexes', 31), lecture('Transactions and isolation', 34)] },
  alg: { name: 'Algorithms', count: 16, subject: 'programming', lectures: [lecture('Divide and conquer with merge sort', 30, 'merge-sort'), lecture('Binary search', 25), lecture('Graph search', 32)] },
  cloud: { name: 'Cloud and DevOps', count: 9, splitAfter: 'Cloud and', lectures: [lecture('Containers and isolation', 29), lecture('Build and release pipelines', 27)] },
  sec: { name: 'Security', count: 8, lectures: [lecture('How HTTPS keeps secrets', 32, 'tls'), lecture('Authentication and authorization', 30)] },
  dist: { name: 'Distributed systems', count: 8, splitAfter: 'Distributed', lectures: [lecture('Consensus in distributed systems', 35), lecture('Replication and failure', 32)] },
  comp: { name: 'Compilers', count: 7, lectures: [lecture('From source code to syntax tree', 30), lecture('From syntax tree to machine code', 34)] },
  web: { name: 'Web frontend', count: 10, lectures: [lecture('How a browser renders a page', 29), lecture('Events and the browser event loop', 31)] },
  data: { name: 'Data science', count: 9, lectures: [lecture('Sampling and uncertainty', 30), lecture('Training and evaluating a model', 34)] },
} satisfies Record<string, Course>

export type CourseKey = keyof typeof courses
export const courseEntries = Object.entries(courses) as [CourseKey, Course][]

export const connections: [CourseKey, CourseKey][] = [
  ['net','sec'], ['net','dist'], ['os','dist'], ['alg','dist'], ['alg','db'], ['db','sys'],
  ['dist','sys'], ['sys','cloud'], ['net','cloud'], ['os','comp'], ['alg','comp'],
  ['alg','data'], ['data','ai'], ['alg','ai'], ['net','web'], ['sys','web'],
]
