export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: Date;
}

export interface Conversation {
  id: string;
  title?: string;
  messages: Message[];
  metadata?: Record<string, any>;
}

export interface Insight {
  id: string;
  type: 'decision' | 'fact' | 'preference' | 'workflow' | 'problem' | 'solution';
  content: string;
  context?: string;
  importance: number; // 1-10
  tags: string[];
  sourceMessageIds: string[];
  timestamp: Date;
}

export interface KnowledgeNode {
  id: string;
  topic: string;
  summary: string;
  insights: Insight[];
  relatedNodes: string[];
  lastUpdated: Date;
}

export interface KnowledgeBase {
  name: string;
  nodes: KnowledgeNode[];
  version: string;
}
