// ============================================================================
// Lu_One AI Interaction Framework — Real AI Client (Phase 2B)
// Implements AICompletionClient for mock and OpenAI-compatible providers.
// Zero imports from legacy services/ai/*.
// ============================================================================

import type { AICompletionClient, AIConfig, Message } from '../core/profile-schema';
import type { RuntimeSettings } from './runtime-settings';

// ============================================================================
// Public API
// ============================================================================

export function createAIClient(settings: RuntimeSettings): AICompletionClient {
  return {
    async completeChat(messages: Message[], config?: AIConfig): Promise<string> {
      if (settings.provider === 'mock') {
        return getMockResponse();
      }

      return callOpenAICompatible(settings, messages, config);
    },
  };
}

// ============================================================================
// Mock
// ============================================================================

function getMockResponse(): string {
  return `<正文>
你推开吱呀作响的木门，走进了这间坐落在无名小镇边缘的酒馆。昏黄的油灯在木梁上摇曳，把人的影子拉得忽长忽短。

角落里，一个披着深色斗篷的人缓缓抬起头。他的脸被兜帽遮住大半，只有一双锐利的眼睛在阴影中闪动。

"请坐，"他指了指对面的空位，声音带着一丝沙哑，"这么晚了，还能在这里遇见，想必也不是偶然吧。"
</正文>
<命令>
{"action": "set", "key": "环境.地点", "value": "小镇酒馆角落"}
</命令>
<短期记忆>
主角在深夜走进酒馆，遇到了一个神秘斗篷人，对方似乎别有用心。
</短期记忆>`;
}

// ============================================================================
// OpenAI-compatible API
// ============================================================================

interface OpenAIResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message: string;
  };
}

async function callOpenAICompatible(
  settings: RuntimeSettings,
  messages: Message[],
  config?: AIConfig,
): Promise<string> {
  const model = config?.model ?? settings.model;
  const temperature = config?.temperature ?? settings.temperature;
  const maxTokens = config?.maxTokens ?? settings.maxTokens;

  const body = JSON.stringify({
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
  });

  const url = `${settings.baseUrl}/v1/chat/completions`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`,
      },
      body,
    });
  } catch (error: unknown) {
    throw new Error(
      `AI request failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (!response.ok) {
    let detail = '';
    try {
      const errorBody = await response.json() as OpenAIResponse;
      detail = errorBody.error?.message ?? JSON.stringify(errorBody);
    } catch {
      detail = await response.text().catch(() => '');
    }
    throw new Error(
      `AI API error (${response.status}): ${detail || response.statusText}`,
    );
  }

  let data: OpenAIResponse;
  try {
    data = await response.json() as OpenAIResponse;
  } catch (error: unknown) {
    throw new Error(
      `Failed to parse AI response: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const content = data.choices?.[0]?.message?.content;
  if (content === undefined) {
    throw new Error('AI response missing content (choices[0].message.content)');
  }

  return content;
}
