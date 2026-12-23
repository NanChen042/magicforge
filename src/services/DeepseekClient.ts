/**
 * DeepseekClient - OpenAI兼容格式的客户端
 * 用于支持普通对话与流式响应 (SSE)
 */
export class DeepseekClient {
  private apiKey: string;
  private baseURL: string;
  private model: string;
  private temperature?: number;
  private maxTokens: number;
  private topP?: number;
  private topK?: number;
  private frequencyPenalty?: number;
  private presencePenalty?: number;
  private reasoningEffort?: 'low' | 'medium' | 'high';
  private enableThinking?: boolean;
  private thinkingBudget?: number;

  constructor(options: {
    apiKey?: string;
    baseURL: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
    topP?: number;
    topK?: number;
    frequencyPenalty?: number;
    presencePenalty?: number;
    reasoningEffort?: 'low' | 'medium' | 'high';
    enableThinking?: boolean;
    thinkingBudget?: number;
  }) {
    this.apiKey = options.apiKey || '';
    this.baseURL = options.baseURL;
    this.model = options.model || '';
    this.temperature = options.temperature;
    this.maxTokens = options.maxTokens ?? 2000;
    this.topP = options.topP;
    this.topK = options.topK;
    this.frequencyPenalty = options.frequencyPenalty;
    this.presencePenalty = options.presencePenalty;
    this.reasoningEffort = options.reasoningEffort;
    this.enableThinking = options.enableThinking;
    this.thinkingBudget = options.thinkingBudget;
  }

  private ensureCorrectApiUrl(url: string): string {
    if (!url) return '';
    if (url.includes('/chat/completions')) {
      return url;
    }
    const cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url;
    return `${cleanUrl}/chat/completions`;
  }

  /**
   * 使用OpenAI API格式创建聊天完成
   */
  async chatCompletion(params: {
    messages: Array<{
      role: string;
      content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> | null;
      tool_calls?: Array<{ id: string; type: 'function'; function: { name: string; arguments: string } }>;
      tool_call_id?: string;
      name?: string;
    }>;
    stream?: boolean;
    signal?: AbortSignal;
    [key: string]: unknown;
  }): Promise<any> {
    try {
      if (!this.model || !this.model.trim()) {
        throw new Error('请先选择一个可用模型');
      }
      const apiURL = this.ensureCorrectApiUrl(this.baseURL);
      const { messages, stream = false, signal, ...requestOptions } = params;
      const requestBody: Record<string, any> = {
        model: this.model,
        messages,
        max_tokens: this.maxTokens,
        stream,
        ...requestOptions
      };

      if (this.temperature !== undefined) requestBody.temperature = this.temperature;
      if (this.topP !== undefined) requestBody.top_p = this.topP;
      if (this.topK !== undefined && this.topK >= 1 && this.topK <= 100) {
        requestBody.top_k = Math.round(this.topK);
      }
      if (this.frequencyPenalty !== undefined) requestBody.frequency_penalty = this.frequencyPenalty;
      if (this.presencePenalty !== undefined) requestBody.presence_penalty = this.presencePenalty;
      if (this.enableThinking !== undefined) {
        requestBody.enable_thinking = this.enableThinking;
      }
      if (this.thinkingBudget !== undefined && this.enableThinking !== false) {
        requestBody.thinking_budget = Math.round(this.thinkingBudget);
      }
      if (this.reasoningEffort !== undefined && this.enableThinking !== false) {
        requestBody.reasoning_effort = this.reasoningEffort;
      }

      for (const key of Object.keys(requestBody)) {
        if (requestBody[key] === undefined) {
          delete requestBody[key];
        }
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (this.apiKey && this.apiKey.trim().length > 0) {
        headers['Authorization'] = `Bearer ${this.apiKey.trim()}`;
      }

      let response = await fetch(apiURL, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
        signal
      });

      if (!response.ok) {
        let errorData = await response.json().catch(() => null);
        // 部分第三方 OpenAI 兼容网关不接受 enable_thinking / thinking_budget 字段，自动去掉并重试一次
        if (
          (requestBody.enable_thinking !== undefined || requestBody.thinking_budget !== undefined) &&
          (response.status === 400 || response.status === 422)
        ) {
          const errText = JSON.stringify(errorData || '').toLowerCase();
          if (
            errText.includes('enable_thinking') ||
            errText.includes('thinking_budget') ||
            errText.includes('unknown') ||
            errText.includes('extra') ||
            errText.includes('unrecognized') ||
            errText.includes('invalid')
          ) {
            delete requestBody.enable_thinking;
            delete requestBody.thinking_budget;
            response = await fetch(apiURL, {
              method: 'POST',
              headers,
              body: JSON.stringify(requestBody),
              signal
            });
            if (response.ok) {
              return stream ? this.handleStream(response) : response.json();
            }
            errorData = await response.json().catch(() => null);
          }
        }
        throw new Error(`API请求失败: ${response.status} ${response.statusText}\n${errorData ? JSON.stringify(errorData) : ''}`);
      }

      return stream ? this.handleStream(response) : response.json();
    } catch (error) {
      console.error('API请求失败:', error);
      throw error;
    }
  }

  /**
   * 提供与OpenAI API兼容的接口结构
   */
  get completions() {
    return {
      create: (params: {
        model?: string;
        messages: Array<{
          role: string;
          content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> | null;
          tool_calls?: Array<{ id: string; type: 'function'; function: { name: string; arguments: string } }>;
          tool_call_id?: string;
          name?: string;
        }>;
        stream?: boolean;
        signal?: AbortSignal;
        [key: string]: unknown;
      }) => this.chatCompletion(params)
    };
  }

  /**
   * 兼容OpenAI API的嵌套结构
   */
  get chat() {
    const self = this;
    return {
      completions: {
        create: (params: {
          model?: string;
          messages: Array<{
            role: string;
            content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> | null;
            tool_calls?: Array<{ id: string; type: 'function'; function: { name: string; arguments: string } }>;
            tool_call_id?: string;
            name?: string;
          }>;
          stream?: boolean;
          signal?: AbortSignal;
          [key: string]: unknown;
        }) => self.chatCompletion(params)
      }
    };
  }

  /**
   * 处理流式响应 (标准 Server-Sent Events 流式解析)
   */
  private async handleStream(response: Response): Promise<AsyncIterable<any>> {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();

    return {
      [Symbol.asyncIterator]() {
        let buffer = '';
        let isDone = false;
        const pendingQueue: any[] = [];

        return {
          async next(): Promise<IteratorResult<any>> {
            while (pendingQueue.length === 0 && !isDone) {
              const { done, value } = await reader.read();
              if (done) {
                isDone = true;
                if (buffer.trim()) {
                  const trimmed = buffer.trim();
                  if (trimmed.startsWith('data:')) {
                    const jsonStr = trimmed.replace(/^data:\s*/, '');
                    if (jsonStr !== '[DONE]') {
                      try {
                        pendingQueue.push(JSON.parse(jsonStr));
                      } catch {}
                    }
                  }
                }
                break;
              }

              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split(/\r?\n/);
              buffer = lines.pop() || '';

              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed || trimmed.startsWith(':')) continue;
                if (trimmed === 'data: [DONE]' || trimmed === 'data:[DONE]') {
                  isDone = true;
                  break;
                }
                if (trimmed.startsWith('data:')) {
                  const jsonStr = trimmed.replace(/^data:\s*/, '');
                  try {
                    const data = JSON.parse(jsonStr);
                    pendingQueue.push(data);
                  } catch {
                    const parts = jsonStr.split(/(?=data:\s*)/);
                    for (const p of parts) {
                      const cleanP = p.replace(/^data:\s*/, '').trim();
                      if (cleanP && cleanP !== '[DONE]') {
                        try {
                          pendingQueue.push(JSON.parse(cleanP));
                        } catch {}
                      }
                    }
                  }
                }
              }
            }

            if (pendingQueue.length > 0) {
              return { value: pendingQueue.shift(), done: false };
            }

            return { done: true, value: undefined };
          },

          async return(): Promise<IteratorResult<any>> {
            try {
              await reader.cancel();
            } catch {}
            return { done: true, value: undefined };
          }
        };
      }
    };
  }
}

export default DeepseekClient;
