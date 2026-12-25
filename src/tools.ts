import type { WorkId } from './work';

const tools = {
  language: {
    TypeScript: ['erp', 'harvest', 'wedding', 'video', 'rekap', 'office', 'hub', 'mcp-lab', 'console', 'support', 'fleet-mcp', 'idle', 'haul'],
    Java: ['fleet', 'video', 'hub', 'pipeline', 'alarm', 'trips', 'bridges'],
    Python: ['fatigue', 'fleet'],
    Rust: ['pipeline', 'hub', 'canbus'],
    Go: ['erp', 'video'],
    Kotlin: ['payload'],
  },
  server: {
    'Spring Boot': ['fleet', 'video', 'hub', 'alarm', 'trips', 'bridges'],
    PostgreSQL: ['fleet', 'erp', 'office', 'video', 'hub', 'bridges'],
    Redis: ['fleet', 'video', 'hub', 'pipeline'],
    ClickHouse: ['fleet', 'video', 'pipeline'],
    Kafka: ['fleet', 'pipeline', 'bridges'],
    MQTT: ['video', 'hub', 'payload', 'support', 'idle', 'bridges'],
  },
  screen: {
    React: ['harvest', 'erp', 'wedding', 'fleet', 'rekap', 'video', 'office', 'hub', 'safety', 'support', 'mcp-lab', 'console', 'idle', 'haul'],
    'Next.js': ['erp', 'office'],
    'React Native': ['console'],
    'three.js': ['wedding', 'control'],
    MapLibre: ['control', 'console'],
  },
  ai: {
    PyTorch: ['fatigue'],
    ONNX: ['fatigue'],
    MediaPipe: ['fatigue'],
    YOLO: ['fatigue'],
    MCP: ['mcp-lab', 'fleet-mcp'],
  },
  ship: {
    Playwright: ['erp', 'video', 'harvest', 'rekap', 'hub', 'wedding', 'office', 'mcp-lab'],
    Docker: ['fleet', 'video', 'hub', 'control', 'pipeline', 'alarm', 'idle', 'bridges'],
    'GitHub Actions': ['fleet', 'erp', 'video', 'rekap', 'hub', 'control', 'mcp-lab', 'fleet-mcp'],
    Grafana: ['video'],
  },
} satisfies Record<string, Record<string, WorkId[]>>;

export type ToolGroup = keyof typeof tools;
export const TOOLS: Record<ToolGroup, Record<string, WorkId[]>> = tools;
export const toolGroups = Object.keys(tools) as ToolGroup[];
