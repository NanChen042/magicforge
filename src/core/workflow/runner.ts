import { workflowNodeRegistry } from './registry';
import type {
  NodeRunOutput,
  NodeRunState,
  WorkflowEdge,
  WorkflowGraph,
  WorkflowNodeInstance,
  WorkflowRunDefaults,
} from './types';

export interface WorkflowLogEntry {
  timestamp: number;
  nodeId?: string;
  level: 'info' | 'success' | 'error';
  message: string;
}

export function topologicalSort(
  nodes: WorkflowNodeInstance[],
  edges: WorkflowEdge[],
): WorkflowNodeInstance[] {
  const nodeMap = new Map<string, WorkflowNodeInstance>();
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  for (const node of nodes) {
    nodeMap.set(node.id, node);
    inDegree.set(node.id, 0);
    adjacency.set(node.id, []);
  }

  for (const edge of edges) {
    if (!nodeMap.has(edge.sourceNodeId) || !nodeMap.has(edge.targetNodeId)) continue;
    adjacency.get(edge.sourceNodeId)!.push(edge.targetNodeId);
    inDegree.set(edge.targetNodeId, (inDegree.get(edge.targetNodeId) || 0) + 1);
  }

  const queue: string[] = [];
  for (const node of nodes) {
    if ((inDegree.get(node.id) || 0) === 0) {
      queue.push(node.id);
    }
  }

  const sorted: WorkflowNodeInstance[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    const node = nodeMap.get(id);
    if (node) sorted.push(node);

    const neighbors = adjacency.get(id) || [];
    for (const nextId of neighbors) {
      const nextDeg = (inDegree.get(nextId) || 0) - 1;
      inDegree.set(nextId, nextDeg);
      if (nextDeg === 0) queue.push(nextId);
    }
  }

  if (sorted.length !== nodes.length) {
    throw new Error('工作流存在循环依赖，无法执行');
  }
  return sorted;
}

export function collectUpstreamNodeIds(
  targetNodeId: string,
  edges: WorkflowEdge[],
): Set<string> {
  const included = new Set<string>([targetNodeId]);
  const stack: string[] = [targetNodeId];

  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const edge of edges) {
      if (edge.targetNodeId === current && !included.has(edge.sourceNodeId)) {
        included.add(edge.sourceNodeId);
        stack.push(edge.sourceNodeId);
      }
    }
  }
  return included;
}

function resolvePortValue(output: NodeRunOutput | undefined, sourcePortId: string): unknown {
  if (!output) return undefined;
  if (sourcePortId === 'text') return output.text;
  if (sourcePortId === 'image') return output.imageUrl;
  if (sourcePortId === 'audio') return output.audioUrl;
  return undefined;
}

export async function runWorkflowGraph(
  graph: WorkflowGraph,
  options: {
    defaults: WorkflowRunDefaults;
    targetNodeId?: string;
    existingOutputs?: Record<string, NodeRunOutput>;
    signal?: AbortSignal;
    onNodeState?: (nodeId: string, state: NodeRunState) => void;
    onLog?: (entry: WorkflowLogEntry) => void;
  },
): Promise<{ states: Record<string, NodeRunState>; ok: boolean }> {
  const states: Record<string, NodeRunState> = {};
  const outputs: Record<string, NodeRunOutput> = { ...(options.existingOutputs || {}) };

  const emitLog = (entry: Omit<WorkflowLogEntry, 'timestamp'>) => {
    options.onLog?.({ timestamp: Date.now(), ...entry });
  };

  const setState = (nodeId: string, state: NodeRunState) => {
    states[nodeId] = state;
    options.onNodeState?.(nodeId, state);
  };

  let ordered: WorkflowNodeInstance[];
  try {
    ordered = topologicalSort(graph.nodes, graph.edges);
  } catch (err) {
    const message = err instanceof Error ? err.message : '拓扑排序失败';
    emitLog({ level: 'error', message });
    return { states, ok: false };
  }

  const subset = options.targetNodeId
    ? collectUpstreamNodeIds(options.targetNodeId, graph.edges)
    : null;

  const execOrder = subset ? ordered.filter((n) => subset.has(n.id)) : ordered;
  const failedOrSkipped = new Set<string>();
  let allOk = true;

  emitLog({
    level: 'info',
    message: options.targetNodeId
      ? `开始运行至目标节点（共 ${execOrder.length} 个步骤）`
      : `开始运行工作流「${graph.name}」（共 ${execOrder.length} 个节点）`,
  });

  for (const node of execOrder) {
    if (options.targetNodeId && node.id !== options.targetNodeId && outputs[node.id]) {
      setState(node.id, { status: 'success', output: outputs[node.id], durationMs: 0 });
      continue;
    }
    if (options.signal?.aborted) {
      failedOrSkipped.add(node.id);
      setState(node.id, { status: 'skipped', error: '已取消执行' });
      allOk = false;
      continue;
    }

    const incomingEdges = graph.edges.filter((e) => e.targetNodeId === node.id);
    const hasBrokenUpstream = incomingEdges.some((e) => failedOrSkipped.has(e.sourceNodeId));
    if (hasBrokenUpstream) {
      failedOrSkipped.add(node.id);
      setState(node.id, { status: 'skipped', error: '上游节点未成功完成' });
      emitLog({ nodeId: node.id, level: 'info', message: `跳过节点「${node.title}」（上游失败或已取消）` });
      allOk = false;
      continue;
    }

    const schema = workflowNodeRegistry.get(node.kind);
    if (!schema) {
      failedOrSkipped.add(node.id);
      const errMsg = `未知节点类型: ${node.kind}`;
      setState(node.id, { status: 'error', error: errMsg });
      emitLog({ nodeId: node.id, level: 'error', message: errMsg });
      allOk = false;
      continue;
    }

    const inputs: Record<string, unknown> = {};
    for (const edge of incomingEdges) {
      const value = resolvePortValue(outputs[edge.sourceNodeId], edge.sourcePortId);
      if (value !== undefined && value !== '') {
        inputs[edge.targetPortId] = value;
      }
    }

    const startTime = performance.now();
    setState(node.id, { status: 'running' });
    emitLog({ nodeId: node.id, level: 'info', message: `执行节点「${node.title}」...` });

    try {
      const output = await schema.execute({
        node,
        inputs,
        defaults: options.defaults,
        signal: options.signal,
      });
      const durationMs = Math.round(performance.now() - startTime);
      outputs[node.id] = output;
      setState(node.id, { status: 'success', output, durationMs });
      emitLog({
        nodeId: node.id,
        level: 'success',
        message: `完成「${node.title}」（${durationMs} ms）`,
      });
    } catch (err) {
      const durationMs = Math.round(performance.now() - startTime);
      const message = err instanceof Error ? err.message : '节点执行失败';
      failedOrSkipped.add(node.id);
      setState(node.id, { status: 'error', error: message, durationMs });
      emitLog({
        nodeId: node.id,
        level: 'error',
        message: `节点「${node.title}」失败：${message}`,
      });
      allOk = false;
    }
  }

  return { states, ok: allOk };
}
