import { expect, test, describe } from "bun:test";
import { ConversationParser } from "../src/core/parser";
import { InsightExtractor } from "../src/core/extractor";
import { KnowledgeBaseManager } from "../src/core/knowledge-base";
import * as fs from "fs/promises";
import * as path from "path";

describe("ConversationParser", () => {
  test("should parse markdown conversation", () => {
    const md = `# Test Conversation\n\nUser: hello\nAssistant: hi there\nUser: we decided to use Bun.`;
    const conversation = ConversationParser.parseMarkdown(md);
    expect(conversation.title).toBe("Test Conversation");
    expect(conversation.messages.length).toBe(3);
    expect(conversation.messages[0].role).toBe("user");
    expect(conversation.messages[2].content).toBe("we decided to use Bun.");
  });
});

describe("InsightExtractor", () => {
  test("should extract decision insight", () => {
    const messages = [
      { role: "user", content: "we decided to use TypeScript." }
    ];
    const insights = InsightExtractor.extractBatch(messages as any);
    expect(insights.length).toBe(1);
    expect(insights[0].type).toBe("decision");
    expect(insights[0].content).toContain("TypeScript");
  });

  test("should extract problem insight", () => {
    const messages = [
      { role: "assistant", content: "I encountered an error: Connection timeout." }
    ];
    const insights = InsightExtractor.extractBatch(messages as any);
    expect(insights.length).toBe(1);
    expect(insights[0].type).toBe("problem");
  });
});

describe("KnowledgeBaseManager", () => {
  test("should group insights by topic", async () => {
    const manager = new KnowledgeBaseManager("Test KB");
    const insights = [
      {
        id: "1",
        type: "decision" as any,
        content: "Use React",
        importance: 8,
        tags: ["frontend"],
        sourceMessageIds: ["m1"],
        timestamp: new Date()
      },
      {
        id: "2",
        type: "fact" as any,
        content: "API is slow",
        importance: 5,
        tags: ["backend"],
        sourceMessageIds: ["m2"],
        timestamp: new Date()
      }
    ];

    await manager.addInsights(insights);
    const testDir = path.join(process.cwd(), "test-kb");
    await manager.save(testDir);

    const kbJson = JSON.parse(await fs.readFile(path.join(testDir, "kb.json"), "utf-8"));
    expect(kbJson.nodes.length).toBe(2);
    expect(kbJson.nodes.some((n: any) => n.topic === "frontend")).toBe(true);

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });
});
