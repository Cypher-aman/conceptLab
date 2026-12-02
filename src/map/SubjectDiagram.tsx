import {
  Background,
  Controls,
  ReactFlow,
  getStraightPath,
  EdgeLabelRenderer,
  BaseEdge,
  Position,
  type EdgeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { crossEdges, byId, subjectName } from './model'

const pairs = new Map<string, { from: string; to: string; count: number }>()
for (const edge of crossEdges) {
  const [from, to] = [
    byId.get(edge.source)!.subject,
    byId.get(edge.target)!.subject,
  ].sort()
  const key = from + '|' + to
  const old = pairs.get(key)
  pairs.set(key, { from, to, count: (old?.count ?? 0) + 1 })
}
const domains = [...new Set([...pairs.values()].flatMap((p) => [p.from, p.to]))]
function Lines(props: EdgeProps) {
  const [path, x, y] = getStraightPath(props)
  return (
    <>
      <BaseEdge path={path} style={{ stroke: '#898d79', strokeWidth: 2 }} />
      <EdgeLabelRenderer>
        <span
          className="pair-count"
          style={{ transform: `translate(-50%,-50%) translate(${x}px,${y}px)` }}
        >
          {String(props.label)}
        </span>
      </EdgeLabelRenderer>
    </>
  )
}
const edgeTypes = { subjectLine: Lines }
export default function SubjectDiagram({
  filter,
  select,
}: {
  filter: string
  select: (key: string) => void
}) {
  if (!domains.length) return null
  const radius = Math.max(155, domains.length * 40)
  const nodes = domains.map((id, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / domains.length
    return {
      id,
      position: {
        x: radius * Math.cos(angle),
        y: 0.67 * radius * Math.sin(angle),
      },
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
      className: filter === id ? 'selected-domain' : '',
      data: {
        label: (
          <button
            onClick={() => select(filter === id ? '' : id)}
            aria-pressed={filter === id}
          >
            {subjectName(id)}
          </button>
        ),
      },
    }
  })
  const edges = [...pairs].map(([id, p]) => ({
    id,
    source: p.from,
    target: p.to,
    type: 'subjectLine',
    label: p.count + ' ' + (p.count === 1 ? 'link' : 'links'),
  }))
  return (
    <div
      className="subject-diagram"
      aria-label="Subject overview. Choose a subject to filter its connections."
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        edgeTypes={edgeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        fitView
        fitViewOptions={{ padding: 0.15, maxZoom: 1.15 }}
        minZoom={0.2}
        zoomOnScroll={false}
        panOnScroll={false}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  )
}
