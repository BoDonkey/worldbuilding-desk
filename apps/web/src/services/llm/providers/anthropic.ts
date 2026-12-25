import type {AIProviderId} from '../../../entityTypes';
import type {
  LLMProvider,
  LLMRequest,
  LLMResponse
} from '../types';
import {PROVIDER_FALLBACK_MODELS} from '../providerConfig';
import {assertHostedResponseComplete} from '../hostedResponsePolicy';
import {buildSystemPromptWithContext} from '../contextPrompt';

interface AnthropicProviderConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

/** Used by the dev and test harness only; the desktop app calls providers from its main process. */
export class AnthropicProvider implements LLMProvider {
  id: AIProviderId = 'anthropic';
  name = 'Anthropic';
  private apiKey: string;
  private model: string;
  private baseUrl: string;

  constructor(config: AnthropicProviderConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model ?? PROVIDER_FALLBACK_MODELS.anthropic ?? 'claude-sonnet-4-20250514';
    this.baseUrl = config.baseUrl ?? 'https://api.anthropic.com/v1/messages';
  }

  private post(request: LLMRequest, stream: boolean): Promise<Response> {
    return fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        // Anthropic refuses requests from a browser page without this.
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: request.model ?? this.model,
        max_tokens: request.maxTokens || 4096,
        temperature: request.temperature || 0.7,
        system: buildSystemPromptWithContext(request.context, request.systemPrompt),
        messages: request.messages.filter((m) => m.role !== 'system'),
        ...(stream ? {stream: true} : {})
      }),
      signal: request.signal
    });
  }

  async generateCompletion(request: LLMRequest): Promise<LLMResponse> {
    const response = await this.post(request, false);

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.statusText}`);
    }

    const data = await response.json();
    assertHostedResponseComplete('anthropic', data.stop_reason);

    return {
      content: data.content[0].text,
      usage: {
        promptTokens: data.usage.input_tokens,
        completionTokens: data.usage.output_tokens
      }
    };
  }

  async *streamCompletion(request: LLMRequest): AsyncGenerator<string> {
    const response = await this.post(request, true);

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.statusText}`);
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let stopReason: unknown;
    let buffer = '';

    while (true) {
      const {done, value} = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, {stream: true});
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.trim().startsWith('data:')) continue;
        const data = line.replace(/^data: /, '');
        if (data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data);
          if (parsed.type === 'message_delta') stopReason = parsed.delta?.stop_reason;
          if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
            yield parsed.delta.text;
          }
        } catch {
          // Skip invalid JSON
        }
      }
    }
    assertHostedResponseComplete('anthropic', stopReason);
  }

}
