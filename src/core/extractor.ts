import { Message, Insight } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class InsightExtractor {
  private static PATTERNS = {
    decision: [
      /we decided to/i,
      /let's go with/i,
      /i have chosen/i,
      /agreement to/i,
      /final decision/i
    ],
    preference: [
      /i prefer/i,
      /i like/i,
      /user prefers/i,
      /always use/i,
      /never use/i,
      /my preference is/i
    ],
    problem: [
      /error:/i,
      /failed to/i,
      /issue with/i,
      /bug in/i,
      /problem encountered/i,
      /not working/i
    ],
    solution: [
      /fixed by/i,
      /resolved by/i,
      /the solution is/i,
      /to fix this/i,
      /worked after/i
    ],
    workflow: [
      /step 1:/i,
      /workflow:/i,
      /procedure:/i,
      /to do this,/i,
      /first,/i,
      /then,/i,
      /finally/i
    ]
  };

  /**
   * Extracts insights from a single message based on patterns.
   */
  static extractFromMessage(message: Message, messageId: string): Insight[] {
    const insights: Insight[] = [];
    const content = message.content;

    for (const [type, patterns] of Object.entries(this.PATTERNS)) {
      for (const pattern of patterns) {
        if (pattern.test(content)) {
          // Find the sentence containing the pattern
          const sentences = content.split(/[.!?\n]/);
          const relevantSentence = sentences.find(s => pattern.test(s));

          if (relevantSentence) {
            insights.push({
              id: uuidv4(),
              type: type as any,
              content: relevantSentence.trim(),
              context: content.length > 200 ? content.substring(0, 200) + '...' : content,
              importance: this.calculateImportance(type as any, relevantSentence),
              tags: [type, 'auto-extracted'],
              sourceMessageIds: [messageId],
              timestamp: new Date()
            });
          }
          // Break to avoid multiple insights of the same type for one pattern match
          break; 
        }
      }
    }

    return insights;
  }

  private static calculateImportance(type: string, content: string): number {
    let score = 5;
    if (type === 'decision') score += 3;
    if (type === 'problem') score += 2;
    if (content.includes('critical') || content.includes('important')) score += 2;
    return Math.min(10, score);
  }

  /**
   * Batch extracts from a list of messages.
   */
  static extractBatch(messages: Message[]): Insight[] {
    const allInsights: Insight[] = [];
    messages.forEach((msg, idx) => {
      allInsights.push(...this.extractFromMessage(msg, `msg-${idx}`));
    });
    return allInsights;
  }
}
