import { Command } from 'commander';
import { ConversationParser } from './core/parser';
import { InsightExtractor } from './core/extractor';
import { KnowledgeBaseManager } from './core/knowledge-base';
import * as fs from 'fs/promises';
import * as path from 'path';

const program = new Command();

program
  .name('agent-knowledge-distiller')
  .description('Distill knowledge from agent conversations')
  .version('1.0.0');

program
  .command('distill')
  .description('Extract insights from a conversation file and update knowledge base')
  .argument('<file>', 'Conversation file (Markdown or JSONL)')
  .option('-o, --output <dir>', 'Output directory for knowledge base', './knowledge-base')
  .option('-n, --name <name>', 'Knowledge base name', 'My Knowledge Base')
  .action(async (file, options) => {
    try {
      console.log(`Reading file: ${file}...`);
      const content = await fs.readFile(file, 'utf-8');
      
      let conversation;
      if (file.endsWith('.jsonl')) {
        conversation = ConversationParser.parseJSONL(content);
      } else {
        conversation = ConversationParser.parseMarkdown(content);
      }

      console.log(`Extracted ${conversation.messages.length} messages.`);
      
      const insights = InsightExtractor.extractBatch(conversation.messages);
      console.log(`Found ${insights.length} insights.`);

      const kbPath = path.join(options.output, 'kb.json');
      let kbManager;

      try {
        await fs.access(kbPath);
        console.log('Loading existing knowledge base...');
        kbManager = await KnowledgeBaseManager.load(kbPath);
      } catch {
        console.log('Creating new knowledge base...');
        kbManager = new KnowledgeBaseManager(options.name);
      }

      await kbManager.addInsights(insights);
      await kbManager.save(options.output);

      console.log(`✅ Success! Knowledge base updated in ${options.output}`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

program
  .command('init')
  .description('Initialize a new knowledge base directory')
  .argument('[dir]', 'Directory to initialize', './knowledge-base')
  .action(async (dir) => {
    try {
      await fs.mkdir(dir, { recursive: true });
      const manager = new KnowledgeBaseManager('Initial KB');
      await manager.save(dir);
      console.log(`✅ Initialized empty knowledge base in ${dir}`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
    }
  });

program.parse();
