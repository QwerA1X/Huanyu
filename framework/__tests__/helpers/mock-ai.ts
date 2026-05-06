import type { AICompletionClient, AIConfig, Message } from '../../core/profile-schema';

export interface MockAIOptions {
  /** Fixed response text returned on every call */
  response?: string;
  /** Sequence of responses (one per call, cycles through them) */
  responses?: string[];
  /** If true, throw an error instead of returning a response */
  shouldFail?: boolean;
  /** Error message when shouldFail is true */
  errorMessage?: string;
  /** Simulated delay in milliseconds before returning */
  delayMs?: number;
}

export interface MockAI extends AICompletionClient {
  /** Returns all calls made to this mock */
  getCalls(): Array<{ messages: Message[]; config?: AIConfig }>;
  /** Resets call history */
  reset(): void;
}

export function createMockAI(options: MockAIOptions = {}): MockAI {
  const calls: Array<{ messages: Message[]; config?: AIConfig }> = [];
  let callIndex = 0;

  const mock: MockAI = {
    async completeChat(messages: Message[], config?: AIConfig): Promise<string> {
      calls.push({ messages, config });

      if (options.shouldFail) {
        throw new Error(options.errorMessage || 'Mock AI failure');
      }

      if (options.delayMs) {
        await new Promise(resolve => setTimeout(resolve, options.delayMs));
      }

      if (options.responses && options.responses.length > 0) {
        const response = options.responses[callIndex % options.responses.length]!;
        callIndex++;
        return response;
      }

      if (options.response !== undefined) {
        return options.response;
      }

      return ''; // default: empty response
    },

    getCalls() {
      return [...calls];
    },

    reset() {
      calls.length = 0;
      callIndex = 0;
    }
  };

  return mock;
}
