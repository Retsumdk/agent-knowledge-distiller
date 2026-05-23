import { Conversation, Message } from '../types';

export class ConversationParser {
  /**
   * Parses a markdown string containing a conversation.
   * Expected format:
   * # Title
   * 
   * User: ...
   * Assistant: ...
   */
  static parseMarkdown(content: string, id: string = 'conv-' + Date.now()): Conversation {
    const lines = content.split('\n');
    const messages: Message[] = [];
    let currentRole: 'user' | 'assistant' | 'system' | null = null;
    let currentContent: string[] = [];
    let title: string | undefined;

    for (const line of lines) {
      if (line.startsWith('# ')) {
        title = line.substring(2).trim();
        continue;
      }

      const userMatch = line.match(/^User:\s*(.*)/i);
      const assistantMatch = line.match(/^Assistant:\s*(.*)/i);
      const systemMatch = line.match(/^System:\s*(.*)/i);

      if (userMatch || assistantMatch || systemMatch) {
        // Save previous message if it exists
        if (currentRole && currentContent.length > 0) {
          messages.push({
            role: currentRole,
            content: currentContent.join('\n').trim()
          });
        }

        if (userMatch) {
          currentRole = 'user';
          currentContent = [userMatch[1]];
        } else if (assistantMatch) {
          currentRole = 'assistant';
          currentContent = [assistantMatch[1]];
        } else if (systemMatch) {
          currentRole = 'system';
          currentContent = [systemMatch[1]];
        }
      } else if (currentRole) {
        currentContent.push(line);
      }
    }

    // Push the last message
    if (currentRole && currentContent.length > 0) {
      messages.push({
        role: currentRole,
        content: currentContent.join('\n').trim()
      });
    }

    return { id, title, messages };
  }

  /**
   * Parses JSONL format where each line is a message object.
   */
  static parseJSONL(content: string, id: string = 'conv-' + Date.now()): Conversation {
    const lines = content.trim().split('\n');
    const messages: Message[] = lines.map(line => {
      try {
        const parsed = JSON.parse(line);
        return {
          role: parsed.role || 'user',
          content: parsed.content || parsed.text || '',
          timestamp: parsed.timestamp ? new Date(parsed.timestamp) : undefined
        };
      } catch (e) {
        return { role: 'user', content: line };
      }
    });

    return { id, messages };
  }
}
