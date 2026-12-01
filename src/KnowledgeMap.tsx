import {
  Background,
  Controls,
  MarkerType,
  Position,
  ReactFlow,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { concepts, lessonLink, relationships } from './curriculum'

const nodes: Node[] = concepts.map((concept, index) => ({
  id: concept.id,
  sourcePosition: Position.Left,
  targetPosition: Position.Right,
  position: { x: (index % 3) * 250, y: Math.floor(index / 3) * 150 },
  data: { label: <a href={lessonLink(concept)}>{concept.title}</a> },
}))
const edges = relationships.map((edge) => ({
  ...edge,
  id: `${edge.source}-${edge.type}-${edge.target}`,
  markerEnd: { type: MarkerType.ArrowClosed },
  label: edge.type.replaceAll('_', ' '),
}))
export default function KnowledgeMap() {
  return (
    <div className="panel graph">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        fitViewOptions={{ maxZoom: 1.25, padding: 0.25 }}
        nodesDraggable={false}
        nodesConnectable={false}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  )
}
