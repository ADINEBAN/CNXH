import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toPng } from 'html-to-image';
import { toast } from 'sonner';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Download,
  Expand,
  FileText,
  Minimize2,
} from 'lucide-react';
import { CHAPTERS, getMindmapByChapter } from '@/services/dataService';
import type { MindmapNodeData } from '@/types';
import { cn } from '@/utils/cn';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PdfSlideModal } from '@/components/pdf/PdfSlideModal';

type FlowNodeData = {
  node: MindmapNodeData;
  hasChildren: boolean;
  isCollapsed: boolean;
  accentColor: string;
  onToggleCollapse: (id: string) => void;
};

function MindmapCustomNode({ data, selected }: NodeProps<Node<FlowNodeData>>) {
  const { node, hasChildren, isCollapsed, accentColor, onToggleCollapse } = data;

  const levelStyles: Record<number, string> = {
    0: 'text-white font-bold shadow-md px-4 py-3 text-sm min-w-[230px] max-w-[280px]',
    1: 'bg-card border-2 font-semibold px-3.5 py-2.5 text-xs min-w-[200px] max-w-[250px]',
    2: 'bg-card border font-medium px-3 py-2 text-xs min-w-[180px] max-w-[240px]',
    3: 'bg-background/95 border border-dashed px-3 py-1.5 text-[11px] min-w-[170px] max-w-[240px]',
  };

  return (
    <div
      style={
        node.level === 0
          ? { backgroundColor: accentColor, borderColor: accentColor }
          : node.level === 1
            ? { borderColor: accentColor }
            : undefined
      }
      className={cn(
        'relative rounded-2xl transition-shadow',
        levelStyles[node.level] ?? levelStyles[3],
        selected && 'ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900'
      )}
    >
      {node.level > 0 && (
        <Handle type="target" position={Position.Left} className="!h-2 !w-2 !bg-slate-400" />
      )}
      <div className="flex items-center justify-between gap-2">
        <span className="leading-snug">{node.label}</span>
        {hasChildren && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }}
            title={isCollapsed ? 'Mở rộng nhánh' : 'Thu gọn nhánh'}
            className={cn(
              'flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-colors',
              node.level === 0
                ? 'bg-white/20 text-white hover:bg-white/30'
                : 'bg-muted text-muted-foreground hover:text-foreground'
            )}
          >
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>
      {hasChildren && !isCollapsed && (
        <Handle type="source" position={Position.Right} className="!h-2 !w-2 !bg-primary" />
      )}
    </div>
  );
}

const nodeTypes = { mindmapNode: MindmapCustomNode };

function buildTreeLayout(
  root: MindmapNodeData,
  collapsedSet: Set<string>,
  accentColor: string,
  onToggleCollapse: (id: string) => void
): { nodes: Node<FlowNodeData>[]; edges: Edge[] } {
  const nodes: Node<FlowNodeData>[] = [];
  const edges: Edge[] = [];
  const X_SPACING = 310;
  const Y_SPACING = 76;

  let leafCounter = 0;

  function traverse(node: MindmapNodeData, depth: number, parentId?: string): number {
    const children = node.children ?? [];
    const hasChildren = children.length > 0;
    const isCollapsed = collapsedSet.has(node.id);

    let yPos: number;
    if (!hasChildren || isCollapsed) {
      yPos = leafCounter * Y_SPACING;
      leafCounter += 1;
    } else {
      const childYs = children.map((c) => traverse(c, depth + 1, node.id));
      yPos = (childYs[0] + childYs[childYs.length - 1]) / 2;
    }

    nodes.push({
      id: node.id,
      type: 'mindmapNode',
      position: { x: depth * X_SPACING, y: yPos },
      data: {
        node,
        hasChildren,
        isCollapsed,
        accentColor,
        onToggleCollapse,
      },
    });

    if (parentId) {
      edges.push({
        id: `e-${parentId}-${node.id}`,
        source: parentId,
        target: node.id,
        type: 'smoothstep',
        style: {
          stroke: depth === 1 ? accentColor : '#94A3B8',
          strokeWidth: depth === 1 ? 2.2 : 1.5,
        },
      });
    }

    return yPos;
  }

  traverse(root, 0);
  return { nodes, edges };
}

function collectExpandableIds(node: MindmapNodeData, acc: string[] = []): string[] {
  if (node.children && node.children.length > 0) {
    if (node.level >= 1) acc.push(node.id);
    for (const c of node.children) collectExpandableIds(c, acc);
  }
  return acc;
}

export function MindmapPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCh = Number(searchParams.get('chapter')) || 1;
  const [chapterId, setChapterId] = useState(Math.max(1, Math.min(7, initialCh)));
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [selectedNode, setSelectedNode] = useState<MindmapNodeData | null>(null);
  const [pdfModal, setPdfModal] = useState<{ open: boolean; page: number; title?: string }>({
    open: false,
    page: 1,
  });

  const flowContainerRef = useRef<HTMLDivElement | null>(null);

  const chapter = CHAPTERS.find((c) => c.id === chapterId) ?? CHAPTERS[0];
  const mindmap = getMindmapByChapter(chapterId);

  const toggleCollapse = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Reset collapse & selected node when switching chapter
  useEffect(() => {
    if (!mindmap) return;
    // Start with level 2 collapsed for clean overview, user can expand any branch or expand all
    const defaultCollapsed = new Set<string>();
    const visit = (n: MindmapNodeData) => {
      if (n.level === 2 && n.children && n.children.length > 0) {
        defaultCollapsed.add(n.id);
      }
      n.children?.forEach(visit);
    };
    visit(mindmap.root);
    setCollapsedIds(defaultCollapsed);
    setSelectedNode(mindmap.root);
  }, [chapterId, mindmap]);

  const layout = useMemo(() => {
    if (!mindmap) return { nodes: [], edges: [] };
    return buildTreeLayout(mindmap.root, collapsedIds, chapter.accentColor, toggleCollapse);
  }, [mindmap, collapsedIds, chapter.accentColor, toggleCollapse]);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<FlowNodeData>>(layout.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(layout.edges);

  useEffect(() => {
    setNodes(layout.nodes);
    setEdges(layout.edges);
  }, [layout, setNodes, setEdges]);

  const handleExportPng = async () => {
    if (!flowContainerRef.current) return;
    try {
      const dataUrl = await toPng(flowContainerRef.current, {
        backgroundColor: document.documentElement.classList.contains('dark')
          ? '#0B1120'
          : '#F8FAFC',
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `so-do-tu-duy-chuong-${chapterId}.png`;
      link.href = dataUrl;
      link.click();
      toast.success(`Đã xuất ảnh sơ đồ tư duy Chương ${chapterId} (.png)!`);
    } catch {
      toast.error('Không thể xuất ảnh PNG. Hãy thử thu nhỏ sơ đồ và xuất lại.');
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sơ đồ tư duy 7 chương</h1>
          <p className="text-sm text-muted-foreground">
            Kéo thả, phóng to/thu nhỏ, thu gọn hoặc mở rộng nhánh và nhấp vào từng nút để xem giải thích chi tiết.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCollapsedIds(new Set())}
          >
            <Expand className="h-3.5 w-3.5" />
            Mở rộng hết
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (!mindmap) return;
              setCollapsedIds(new Set(collectExpandableIds(mindmap.root)));
            }}
          >
            <Minimize2 className="h-3.5 w-3.5" />
            Thu gọn nhánh
          </Button>
          <Button size="sm" onClick={handleExportPng}>
            <Download className="h-3.5 w-3.5" />
            Xuất ảnh PNG
          </Button>
        </div>
      </div>

      {/* Chapter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CHAPTERS.map((ch) => (
          <button
            key={ch.id}
            onClick={() => setChapterId(ch.id)}
            className={cn(
              'shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all',
              chapterId === ch.id
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            )}
          >
            {ch.number} · {ch.shortTitle}
          </button>
        ))}
      </div>

      {/* Interactive Canvas + Side Detail Inspector */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="overflow-hidden p-0">
          <div ref={flowContainerRef} className="h-[580px] w-full bg-background">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={(_, n) => setSelectedNode(n.data.node)}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              minZoom={0.25}
              maxZoom={2}
            >
              <Background gap={20} size={1} />
              <Controls />
              <MiniMap
                nodeStrokeWidth={2}
                zoomable
                pannable
                className="!rounded-xl !border !border-border"
              />
            </ReactFlow>
          </div>
        </Card>

        {/* Node Explanation Side Card */}
        <Card className="h-fit p-5 space-y-4">
          <div className="flex items-center justify-between">
            <Badge variant="default">Chi tiết nhánh kiến thức</Badge>
            {selectedNode && (
              <span className="text-xs text-muted-foreground">
                PDF tr.{selectedNode.sourcePage}
              </span>
            )}
          </div>

          {selectedNode ? (
            <div className="space-y-3">
              <h3 className="text-base font-bold leading-snug">{selectedNode.label}</h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedNode.summary}
              </p>
              <div className="flex flex-col gap-2 border-t border-border pt-3">
                <Button
                  size="sm"
                  onClick={() =>
                    navigate(
                      selectedNode.sectionId
                        ? `/theory/${chapterId}?section=${encodeURIComponent(
                            selectedNode.sectionId
                          )}`
                        : `/theory/${chapterId}`
                    )
                  }
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Đi tới bài học liên quan
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setPdfModal({
                      open: true,
                      page: selectedNode.sourcePage,
                      title: selectedNode.label,
                    })
                  }
                >
                  <FileText className="h-3.5 w-3.5" />
                  Xem slide gốc trang {selectedNode.sourcePage}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Nhấp vào bất kỳ nút nào trên sơ đồ để xem giải thích ngắn gọn và chuyển nhanh đến bài học.
            </p>
          )}
        </Card>
      </div>

      <PdfSlideModal
        open={pdfModal.open}
        page={pdfModal.page}
        title={pdfModal.title}
        onClose={() => setPdfModal((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}
