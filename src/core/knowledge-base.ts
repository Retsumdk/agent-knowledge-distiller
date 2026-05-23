import { Insight, KnowledgeBase, KnowledgeNode } from '../types';
import * as fs from 'fs/promises';
import * as path from 'path';

export class KnowledgeBaseManager {
  private kb: KnowledgeBase;

  constructor(name: string) {
    this.kb = {
      name,
      nodes: [],
      version: '1.0.0'
    };
  }

  /**
   * Adds insights to the knowledge base, grouping them by topic.
   */
  async addInsights(insights: Insight[]) {
    for (const insight of insights) {
      // Heuristic: Find or create a node based on tags
      const topic = insight.tags[0] || 'general';
      let node = this.kb.nodes.find(n => n.topic === topic);

      if (!node) {
        node = {
          id: `node-${topic}`,
          topic,
          summary: `Knowledge about ${topic}`,
          insights: [],
          relatedNodes: [],
          lastUpdated: new Date()
        };
        this.kb.nodes.push(node);
      }

      // Avoid duplicates
      if (!node.insights.find(i => i.content === insight.content)) {
        node.insights.push(insight);
        node.lastUpdated = new Date();
      }
    }
  }

  /**
   * Saves the knowledge base to a directory.
   */
  async save(baseDir: string) {
    await fs.mkdir(baseDir, { recursive: true });
    
    // Save main JSON
    await fs.writeFile(
      path.join(baseDir, 'kb.json'),
      JSON.stringify(this.kb, null, 2)
    );

    // Save as human-readable markdown files
    const nodesDir = path.join(baseDir, 'nodes');
    await fs.mkdir(nodesDir, { recursive: true });

    for (const node of this.kb.nodes) {
      const mdContent = this.generateNodeMarkdown(node);
      await fs.writeFile(
        path.join(nodesDir, `${node.topic}.md`),
        mdContent
      );
    }
  }

  private generateNodeMarkdown(node: KnowledgeNode): string {
    let md = `# ${node.topic.toUpperCase()}\n\n`;
    md += `*Last Updated: ${node.lastUpdated.toISOString()}*\n\n`;
    md += `## Summary\n${node.summary}\n\n`;
    md += `## Insights\n\n`;

    const groupedByType = node.insights.reduce((acc, curr) => {
      acc[curr.type] = acc[curr.type] || [];
      acc[curr.type].push(curr);
      return acc;
    }, {} as Record<string, Insight[]>);

    for (const [type, insights] of Object.entries(groupedByType)) {
      md += `### ${type.toUpperCase()}\n`;
      insights.forEach(i => {
        md += `- ${i.content} (Importance: ${i.importance})\n`;
      });
      md += '\n';
    }

    return md;
  }

  /**
   * Loads a knowledge base from a JSON file.
   */
  static async load(filePath: string): Promise<KnowledgeBaseManager> {
    const data = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(data);
    const manager = new KnowledgeBaseManager(parsed.name);
    manager.kb = parsed;
    return manager;
  }
}
