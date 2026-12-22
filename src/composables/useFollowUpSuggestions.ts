import { ref } from 'vue';
import { aiGateway, extractThinkFromMessage } from '@/core/ai/gateway';

/**
 * 相关问题推荐
 * 根据对话内容生成后续问题建议
 */
export function useFollowUpSuggestions() {
  const suggestions = ref<string[]>([]);
  const isLoading = ref(false);
  const lastUserQuestion = ref('');
  const lastAiAnswer = ref('');

  /**
   * 根据对话内容生成相关问题
   */
  const generateSuggestions = async (
    userQuestion: string,
    aiAnswer: string,
    apiKey: string,
    model: string
  ): Promise<void> => {
    if (!apiKey || !model?.trim()) {
      suggestions.value = [];
      return;
    }

    isLoading.value = true;
    lastUserQuestion.value = userQuestion;
    lastAiAnswer.value = aiAnswer;

    const prompt = `基于以下对话，生成3个用户可能感兴趣的后续问题。

用户问题：${userQuestion}

AI回答摘要：${aiAnswer.slice(0, 500)}${aiAnswer.length > 500 ? '...' : ''}

要求：
1. 问题要与对话主题相关，是对话的自然延伸
2. 问题要简短精炼，不超过20个字
3. 问题要有深度，能引发进一步思考
4. 直接输出问题，每行一个，不要编号或其他格式`;

    try {
      const response = await aiGateway.chat({
        apiKey,
        model,
        temperature: 0.9,
        maxTokens: 300,
        messages: [
          { role: 'system', content: '你是一个善于提问的助手，擅长根据对话内容提出有价值的后续问题。' },
          { role: 'user', content: prompt }
        ],
        stream: false
      });

      const raw = response?.choices?.[0]?.message?.content || '';
      const content = extractThinkFromMessage(raw).content;
      const newSuggestions = content
        .split('\n')
        .map((line: string) => line.replace(/^[\d\.\-\*\s]+/, '').trim())
        .filter((line: string) => line.length > 0 && line.length <= 30)
        .slice(0, 4);

      suggestions.value = newSuggestions;
    } catch (error) {
      console.error('生成相关问题失败:', error);
      suggestions.value = [];
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * 刷新推荐（重新生成）
   */
  const refreshSuggestions = async (
    apiKey: string,
    model: string
  ): Promise<void> => {
    if (!lastUserQuestion.value && !lastAiAnswer.value) return;

    await generateSuggestions(lastUserQuestion.value, lastAiAnswer.value, apiKey, model);
  };

  /**
   * 清空推荐
   */
  const clearSuggestions = () => {
    suggestions.value = [];
    lastUserQuestion.value = '';
    lastAiAnswer.value = '';
  };

  return {
    suggestions,
    isLoading,
    generateSuggestions,
    refreshSuggestions,
    clearSuggestions
  };
}
