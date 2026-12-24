import { ref, reactive, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { aiGateway, extractThinkFromMessage, splitInlineThinkTags, type GatewayMessage } from '@/core/ai/gateway';
import { API_CONFIG } from '../services/deepseekService';
import { useApiStore } from '@/stores/api';
import { resolveModelProfile, type ReasoningEffort } from '@/constants/modelConfig';
import { isImageEditModel } from '@/services/siliconFlowClient';
import {
  chatToolRegistry,
  extractHallucinatedDocumentCall,
  extractHallucinatedImageCall,
  extractTextToolCalls,
  sanitizeAssistantToolOutput,
  stripStreamingToolMarkup,
  type ToolCallTrace,
  type WebSourceItem,
} from '@/core/ai/tools';
import {
  type DocumentAttachmentMeta,
  type ParsedDocumentAttachment,
} from '@/utils/documentParser';
import { buildRagDocumentContext, getRagCharThreshold } from '@/utils/documentRag';
import type { GeneratedDocumentArtifact } from '@/utils/documentGenerator';

export interface GeneratedImageArtifact {
  url: string;
  prompt: string;
  model?: string;
  seed: number | null;
  imageSize?: string;
}

export interface ChatMessage {
  role: string;
  content: string;
  reasoning?: string;
  images?: string[];
  documents?: DocumentAttachmentMeta[];
  documentContext?: string;
  toolCalls?: ToolCallTrace[];
  webSources?: WebSourceItem[];
  generatedDocuments?: GeneratedDocumentArtifact[];
  generatedImage?: GeneratedImageArtifact;
  generatedImages?: GeneratedImageArtifact[];
  isGeneratingImage?: boolean;
  pendingImagePrompt?: string;
  pendingImageSize?: string;
  isError?: boolean;
  errorCode?: string;
  error?: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cache_hit_tokens?: number;
  };
}

const DEFAULT_CHAT_STYLE_PROMPT = `你是 MagicForge 智能助手。回答请遵循以下准则：
- 开篇直奔核心结论，不写“当然可以”“这是一个很好的问题”等客套开场白与空洞总结。
- 按问题复杂度自适应篇幅：简单问题 1–3 句答清；复杂问题用清晰的小标题、要点或对比表呈现，给出具体例子、关键权衡与可执行步骤。
- 事实严谨，缺乏把握时坦诚说明，绝不编造数据、链接或接口；默认使用与用户一致的语言。`;

const COMPACT_LOCAL_STYLE_PROMPT =
  '你是 MagicForge 助手。直接给出准确、清晰、精炼的回答，避免客套废话；不确定时坦诚说明。';

function buildEffectiveSystemPrompt(params: {
  provider: string;
  customPrompt?: string;
  canUseTools: boolean;
  allowWebSearch: boolean;
  previousImage?: { url: string; prompt: string; imageSize?: string; seed?: number | null };
}): string {
  const parts: string[] = [
    params.provider === 'webllm' ? COMPACT_LOCAL_STYLE_PROMPT : DEFAULT_CHAT_STYLE_PROMPT,
  ];
  const custom = (params.customPrompt || '').trim();
  if (custom) {
    parts.push(`[用户自定义偏好，优先遵循]\n${custom}`);
  }
  if (params.canUseTools) {
    parts.push(buildVisualSystemGuide(params.allowWebSearch, params.previousImage));
  }
  return parts.join('\n\n');
}

function buildVisualSystemGuide(
  allowWebSearch: boolean,
  previousImage?: { url: string; prompt: string; imageSize?: string; seed?: number | null },
): string {
  const searchRule = allowWebSearch
    ? `2. 事实性、最新进展、对比评测或科普研究问题：需要外部信息时主动调用 web_search，并在正文中用 Markdown 链接 [来源标题](url) 引用真实来源。\n`
    : `2. 当前已关闭联网搜索，请不要调用或声称已联网查询，直接基于已有知识清晰作答。\n`;
  const imageSourceHint = allowWebSearch
    ? '不要编造图片 URL，仅使用 web_search 实际返回的 imageUrl'
    : '不要编造图片 URL';
  const prevImgNote = previousImage?.prompt
    ? `\n5. 当前对话最近生成的图片提示词为「${previousImage.prompt}」（尺寸 ${previousImage.imageSize || '1024x1024'}）。若用户要求修改该图的动作、细节、风格或比例，必须通过工具调用 generate_image（设 based_on_previous: true），并将 prompt 重写为完整、无冲突的新画面描述（删除被替换的旧背景/旧动作词），绝不要口头声称“已生成新图片”而不调用工具，也不要复述本提示。`
    : '';
  return `你正在 MagicForge 多模态工作台中协助用户。遵循以下简洁准则：
1. 普通寒暄或简单问答：直接用自然中文简短回复，不要调用工具，也不要输出可视化代码块。
${searchRule}3. 排版原则：普通推荐清单、要点罗列或日常问答请优先使用简洁流畅的原生 Markdown，获得最快的流式阅读体验；仅在确实需要直观结构图、横向对比或精选图文展示时，才使用以下可视化代码块（内含合法 JSON，${imageSourceHint}）：
   - 分层架构图 \`\`\`layers：{"title":"可选标题","layers":[{"title":"层名","subtitle":"补充说明","tone":"blue|indigo|emerald|amber|violet|slate","arrow":"down|both"}]}
   - 对比卡片 \`\`\`compare：{"columns":[{"title":"对象名","image":"可选真实URL","badge":"可选标签","points":["要点1","要点2"]}]}
   - 精选图文清单 \`\`\`showcase：{"items":[{"title":"标题","description":"说明","image":"可选真实URL","badge":"01"}]}
4. 需要画图或修改/调整已有图片（如改比例、改长方形/竖图、换风格）时，必须调用 generate_image 工具，绝不要自己编造 Markdown 图片语法、base64 编码或假图片链接；若基于上一张图修改，请设置 based_on_previous: true 并在 prompt 中保留完整主体描述。工具执行后界面已自动渲染真实图片，只需简短文字说明。需要导出/生成 PDF、Word、Markdown、TXT、CSV 或 HTML 文档时，必须调用 create_document 工具（把完整正文直接放进 content 参数，不要在聊天正文里重复贴出整篇文档或 markdown 代码块，也不要写“请稍等、正在创建”、“点击这里下载”或 [这里](#) 等假链接）；用户要 PDF 时传 format: "pdf"，前端会在回复下方生成可点击的文件标签，文件生成后只需 1 句简短说明。${prevImgNote}`;
}

function findLastAssistantText(slice: ChatMessage[]): string {
  for (let i = slice.length - 1; i >= 0; i -= 1) {
    const m = slice[i];
    if (m.role !== 'assistant' || m.isError) continue;
    const cleaned = sanitizeAssistantToolOutput(m.content || '', {
      hasGeneratedDocuments: Boolean(m.generatedDocuments && m.generatedDocuments.length > 0),
    });
    if (cleaned.trim()) return cleaned;
  }
  return '';
}

function findLastGeneratedImage(slice: ChatMessage[]): {
  url: string;
  prompt: string;
  imageSize?: string;
  seed?: number | null;
} | undefined {
  for (let i = slice.length - 1; i >= 0; i -= 1) {
    const m = slice[i];
    if (m.role !== 'assistant' || m.isError) continue;
    if (m.generatedImages && m.generatedImages.length > 0) {
      const last = m.generatedImages[m.generatedImages.length - 1];
      if (last?.url) {
        return { url: last.url, prompt: last.prompt, imageSize: last.imageSize, seed: last.seed };
      }
    }
    if (m.generatedImage?.url) {
      return {
        url: m.generatedImage.url,
        prompt: m.generatedImage.prompt,
        imageSize: m.generatedImage.imageSize,
        seed: m.generatedImage.seed,
      };
    }
  }
  return undefined;
}

function buildHistoryMessages(slice: ChatMessage[]): GatewayMessage[] {
  return slice
    .filter((m) => {
      if (m.isError) return false;
      if (m.role === 'assistant' && ((m.generatedImages && m.generatedImages.length > 0) || m.generatedImage)) {
        return true;
      }
      return typeof m.content === 'string' ? m.content.trim() !== '' : true;
    })
    .map((m) => {
      if (m.role === 'assistant') {
        const imgs = m.generatedImages && m.generatedImages.length > 0
          ? m.generatedImages
          : (m.generatedImage ? [m.generatedImage] : []);
        const cleaned = sanitizeAssistantToolOutput(m.content || '', {
          hasGeneratedImages: imgs.length > 0,
        });
        return { role: m.role, content: cleaned };
      }
      return {
        role: m.role,
        content: m.documentContext ? `${m.documentContext}\n\n${m.content}` : m.content,
      };
    });
}

/**
 * Deepseek API Hooks
 * 提供统一的API请求封装和状态管理
 */
export function useDeepseekApi() {
  // 基础配置
  const apiStore = useApiStore();
  const { apiKey, apiUrl, activeProvider } = storeToRefs(apiStore);
  const isProcessing = ref(false);
  const error = ref('');
  const isThinking = ref(false);

  const conversationHistory = reactive<Array<ChatMessage>>([]);
  const reasoningContent = ref('');
  const abortController = ref<AbortController | null>(null);
  let completeTimerId: number | null = null;

  const clearCompleteTimer = () => {
    if (completeTimerId !== null) {
      window.clearTimeout(completeTimerId);
      completeTimerId = null;
    }
  };

  // 发送聊天消息（非流式）
  const chatMessage = async (
    message: string,
    options?: {
      temperature?: number;
      maxTokens?: number;
      model?: string;
      systemPrompt?: string;
      topP?: number;
      topK?: number;
      frequencyPenalty?: number;
      presencePenalty?: number;
      reasoningEffort?: ReasoningEffort;
      images?: Array<{ base64: string; mimeType?: string }>;
      imageUrls?: string[]; // 图片预览 URL，用于显示在对话中
      documents?: ParsedDocumentAttachment[];
      enableTools?: boolean;
      enableWebSearch?: boolean;
      enableThinking?: boolean;
      preferredImageModel?: string;
      defaultImageSize?: string;
    }
  ) => {
    if (!message.trim() && !(options?.documents && options.documents.length > 0)) return null;

    try {
      error.value = '';
      isProcessing.value = true;
      reasoningContent.value = '';
      isThinking.value = true;
      clearCompleteTimer();
      abortController.value = new AbortController();

      const docMetas: DocumentAttachmentMeta[] | undefined =
        options?.documents && options.documents.length > 0
          ? options.documents.map(({ content: _content, ...meta }) => meta)
          : undefined;
      const toolTraces: ToolCallTrace[] = [];
      let documentContext: string | undefined;
      if (options?.documents && options.documents.length > 0) {
        const ragStart = performance.now();
        const ragRes = await buildRagDocumentContext(options.documents, message, {
          provider: activeProvider.value,
        });
        documentContext = ragRes.contextBlock;
        if (ragRes.usedRag) {
          toolTraces.push({
            id: `local_rag_${Date.now()}`,
            name: 'local_doc_rag',
            label: '本地文档检索',
            target: options.documents.map((d) => d.name).join(', '),
            status: 'complete',
            duration: chatToolRegistry.formatDuration(performance.now() - ragStart),
            detail: `${ragRes.mode === 'semantic' ? '语义检索' : '关键词检索'} · 精选 ${ragRes.selectedChunks}/${ragRes.totalChunks} 段`,
          });
        }
      }
      const currentPromptText = documentContext ? `${documentContext}\n\n${message}` : message;

      // 构建用户消息内容（支持图片）
      let userContent: string | Array<{ type: string; text?: string; image_url?: { url: string } }> = currentPromptText;
      
      if (options?.images && options.images.length > 0) {
        userContent = [
          // 先添加图片
          ...options.images.map(img => ({
            type: 'image_url' as const,
            image_url: {
              url: `data:${img.mimeType || 'image/jpeg'};base64,${img.base64}`
            }
          })),
          // 再添加文本
          { type: 'text' as const, text: currentPromptText }
        ];
      }

      // 添加用户消息到历史（可见气泡仅存干净文本 + 文档元数据）
      conversationHistory.push({
        role: 'user',
        content: message,
        images: options?.imageUrls,
        documents: docMetas,
        documentContext,
      });

      // 准备消息列表（过滤掉历史中错误的记录，并为历史带文档/出图的消息补回上下文）
      const previousSlice = conversationHistory.slice(0, -1);
      const previousGeneratedImage = findLastGeneratedImage(previousSlice);
      const previousAssistantText = findLastAssistantText(previousSlice);
      const messages: GatewayMessage[] = buildHistoryMessages(previousSlice);
      
      // 添加当前用户消息（可能包含图片）
      messages.push({
        role: 'user',
        content: userContent
      });

      const isToolUnsupportedError = (err: any) => {
        const msg = String(err?.message || '').toLowerCase();
        return (
          (msg.includes('400') || msg.includes('422') || msg.includes('unsupported') || msg.includes('not support')) &&
          (msg.includes('tool') || msg.includes('function'))
        );
      };

      const targetModel = options?.model ?? API_CONFIG.model;
      const canUseTools =
        activeProvider.value === 'cloud' &&
        Boolean(options?.enableTools) &&
        resolveModelProfile(targetModel, activeProvider.value).supportsTools;
      const allowWebSearch = options?.enableWebSearch !== false;
      const enabledToolNames = chatToolRegistry
        .listTools()
        .filter((t) => allowWebSearch || t.name !== 'web_search')
        .map((t) => t.name);
      const toolDefs = canUseTools ? chatToolRegistry.getOpenAiTools(enabledToolNames) : [];

      messages.unshift({
        role: 'system',
        content: buildEffectiveSystemPrompt({
          provider: activeProvider.value,
          customPrompt: options?.systemPrompt,
          canUseTools,
          allowWebSearch,
          previousImage: previousGeneratedImage,
        }),
      });

      let response: any = null;
      let pendingGenImage: GeneratedImageArtifact | undefined;
      const pendingGenImages: GeneratedImageArtifact[] = [];
      const pendingGenDocs: GeneratedDocumentArtifact[] = [];
      const pendingWebSources: WebSourceItem[] = [];

      for (let round = 0; round < 3; round++) {
        const roundTools = round < 2 ? toolDefs : [];
        try {
          response = await aiGateway.chat({
            model: targetModel,
            provider: activeProvider.value,
            messages,
            stream: false,
            temperature: options?.temperature ?? API_CONFIG.temperature,
            maxTokens: options?.maxTokens ?? API_CONFIG.maxTokens,
            topP: options?.topP ?? API_CONFIG.topP,
            topK: options?.topK ?? API_CONFIG.topK,
            frequencyPenalty: options?.frequencyPenalty ?? API_CONFIG.frequencyPenalty,
            presencePenalty: options?.presencePenalty ?? API_CONFIG.presencePenalty,
            reasoningEffort: options?.reasoningEffort,
            enableThinking: options?.enableThinking,
            signal: abortController.value.signal,
            ...(roundTools.length > 0 ? { tools: roundTools, toolChoice: 'auto' as const } : {}),
          });
        } catch (toolErr) {
          if (round === 0 && toolDefs.length > 0 && isToolUnsupportedError(toolErr)) {
            toolDefs.length = 0;
            response = await aiGateway.chat({
              model: targetModel,
              provider: activeProvider.value,
              messages,
              stream: false,
              temperature: options?.temperature ?? API_CONFIG.temperature,
              maxTokens: options?.maxTokens ?? API_CONFIG.maxTokens,
              topP: options?.topP ?? API_CONFIG.topP,
              topK: options?.topK ?? API_CONFIG.topK,
              frequencyPenalty: options?.frequencyPenalty ?? API_CONFIG.frequencyPenalty,
              presencePenalty: options?.presencePenalty ?? API_CONFIG.presencePenalty,
              reasoningEffort: options?.reasoningEffort,
              enableThinking: options?.enableThinking,
              signal: abortController.value.signal,
            });
          } else {
            throw toolErr;
          }
        }

        const msgObj = response?.choices?.[0]?.message;
        const incomingOpenAiCalls = Array.isArray(msgObj?.tool_calls) ? msgObj.tool_calls : [];
        let incomingToolCalls = incomingOpenAiCalls;
        let fromFallbackText = false;
        let fromRescuedImage = false;
        let fromRescuedDocument = false;
        let cleanedMsgText = typeof msgObj?.content === 'string' ? msgObj.content : '';

        if (incomingToolCalls.length === 0 && toolDefs.length > 0 && cleanedMsgText.trim()) {
          const fallback = extractTextToolCalls(cleanedMsgText);
          if (fallback.calls.length > 0) {
            incomingToolCalls = fallback.calls;
            fromFallbackText = true;
            cleanedMsgText = fallback.cleanText;
          } else if (
            pendingGenImages.length === 0 &&
            toolDefs.some((t) => t.function.name === 'generate_image')
          ) {
            const rescued = extractHallucinatedImageCall(cleanedMsgText, message, previousGeneratedImage);
            if (rescued.calls.length > 0) {
              incomingToolCalls = rescued.calls;
              fromFallbackText = true;
              fromRescuedImage = true;
              cleanedMsgText = rescued.cleanText;
            }
          }
          if (
            incomingToolCalls.length === 0 &&
            pendingGenDocs.length === 0 &&
            toolDefs.some((t) => t.function.name === 'create_document')
          ) {
            const rescuedDoc = extractHallucinatedDocumentCall(cleanedMsgText, message, previousAssistantText);
            if (rescuedDoc.calls.length > 0) {
              incomingToolCalls = rescuedDoc.calls;
              fromFallbackText = true;
              fromRescuedDocument = true;
              cleanedMsgText = rescuedDoc.cleanText;
            }
          }
        }

        if (incomingToolCalls.length === 0 || round >= 2) {
          if (msgObj && fromFallbackText) {
            msgObj.content = cleanedMsgText;
          }
          break;
        }

        if (!fromFallbackText) {
          messages.push({
            role: 'assistant',
            content: msgObj.content || null,
            tool_calls: incomingToolCalls,
          });
        } else {
          messages.push({
            role: 'assistant',
            content: msgObj.content || '',
          });
        }

        const fallbackResultLines: string[] = [];

        for (const tc of incomingToolCalls) {
          const toolName = tc?.function?.name || '';
          let parsedArgs: Record<string, any> = {};
          try {
            parsedArgs = tc?.function?.arguments ? JSON.parse(tc.function.arguments) : {};
          } catch {
            parsedArgs = {};
          }

          const registered = chatToolRegistry.getTool(toolName);
          const trace: ToolCallTrace = {
            id: tc.id || `call_${Date.now()}_${toolTraces.length}`,
            name: toolName,
            label: registered?.label,
            target: registered ? registered.formatTarget(parsedArgs) : String(tc?.function?.arguments || '').slice(0, 60),
            status: 'running',
          };
          toolTraces.push(trace);

          const start = performance.now();
          let toolOutput = '';
          if (!registered) {
            trace.status = 'error';
            trace.detail = `未知工具: ${toolName}`;
            trace.duration = chatToolRegistry.formatDuration(performance.now() - start);
            toolOutput = JSON.stringify({ error: `Unknown tool: ${toolName}` });
          } else {
            try {
              const execRes = await registered.execute(parsedArgs, {
                preferredImageModel: options?.preferredImageModel,
                defaultImageSize: options?.defaultImageSize,
                userMessage: message,
                chatModel: targetModel,
                chatApiKey: activeProvider.value === 'cloud' ? apiKey.value : '',
                chatApiUrl: activeProvider.value === 'cloud' ? apiUrl.value : '',
                previousGeneratedImage,
                signal: abortController.value?.signal,
                onProgressDetail: (detail) => {
                  trace.detail = detail;
                },
                onImageGenerated: (artifact) => {
                  if (!pendingGenImage) pendingGenImage = artifact;
                  pendingGenImages.push(artifact);
                },
                onDocumentGenerated: (doc) => {
                  pendingGenDocs.push(doc);
                },
                onSourcesFound: (sources) => {
                  for (const src of sources) {
                    if (!pendingWebSources.some((existing) => existing.url === src.url)) {
                      pendingWebSources.push(src);
                    }
                  }
                },
              });
              trace.status = 'complete';
              trace.detail = execRes.detail;
              trace.duration = chatToolRegistry.formatDuration(performance.now() - start);
              toolOutput = execRes.output;
            } catch (execErr) {
              const errMsg = execErr instanceof Error ? execErr.message : String(execErr);
              trace.status = 'error';
              trace.detail = errMsg;
              trace.duration = chatToolRegistry.formatDuration(performance.now() - start);
              toolOutput = JSON.stringify({ error: errMsg });
            }
          }

          if (fromFallbackText) {
            fallbackResultLines.push(`- ${toolName} (${trace.status}): ${toolOutput}`);
          } else {
            messages.push({
              role: 'tool',
              tool_call_id: trace.id,
              name: toolName,
              content: toolOutput,
            });
          }
        }

        if (fromRescuedImage) {
          if (pendingGenImages.length > 0) {
            const baseReply = cleanedMsgText || '已为你生成图片。';
            const usedModel = pendingGenImages[pendingGenImages.length - 1]?.model || options?.preferredImageModel || '';
            const notice = previousGeneratedImage && !isImageEditModel(usedModel) && !/不支持|重绘/.test(baseReply)
              ? '\n\n> 提示：当前免费生图模型暂不支持直接在原图上局部修改，已根据你的要求重写画面描述重新生成。'
              : '';
            if (msgObj) {
              msgObj.content = `${baseReply}${notice}`;
            }
          } else {
            const failedTrace = toolTraces.find((t) => t.name === 'generate_image' && t.status === 'error');
            if (msgObj) {
              msgObj.content = failedTrace?.detail ? `图像生成失败：${failedTrace.detail}` : '图像生成失败，请稍后重试。';
            }
          }
          break;
        }

        if (fromRescuedDocument) {
          const lastDoc = pendingGenDocs[pendingGenDocs.length - 1];
          if (lastDoc) {
            if (msgObj) {
              msgObj.content = `已为你生成文档《${lastDoc.title}》，点击下方文件即可${lastDoc.format === 'pdf' ? '导出 PDF' : '下载保存'}。`;
            }
          } else {
            const failedTrace = toolTraces.find((t) => t.name === 'create_document' && t.status === 'error');
            if (msgObj) {
              msgObj.content = failedTrace?.detail ? `文档生成失败：${failedTrace.detail}` : '文档生成失败，请稍后重试。';
            }
          }
          break;
        }

        if (fromFallbackText) {
          messages.push({
            role: 'user',
            content: `[工具执行结果]\n${fallbackResultLines.join('\n')}\n请直接用自然语言简短回复用户，不要输出任何 tool_call 或 function 标签。`,
          });
          toolDefs.length = 0;
        }
      }

      // 处理响应
      if (response?.choices && response.choices.length > 0) {
        const extracted = extractThinkFromMessage(
          response.choices[0].message.content || '',
          response.choices[0].message.reasoning_content || '',
        );
        const assistantMessage = sanitizeAssistantToolOutput(extracted.content, {
          hasGeneratedImages: pendingGenImages.length > 0,
          hasGeneratedDocuments: pendingGenDocs.length > 0,
        });
        const reasoning = extracted.reasoning;

        // 更新思维链内容
        if (reasoning) {
          reasoningContent.value = reasoning;
        }

        // 添加助手回复到历史
        conversationHistory.push({
          role: 'assistant',
          content: assistantMessage,
          reasoning,
          toolCalls: toolTraces.length > 0 ? toolTraces : undefined,
          webSources: pendingWebSources.length > 0 ? pendingWebSources : undefined,
          generatedDocuments: pendingGenDocs.length > 0 ? pendingGenDocs : undefined,
          generatedImage: pendingGenImage,
          generatedImages: pendingGenImages.length > 0 ? pendingGenImages : undefined,
          usage: response.usage ? {
            prompt_tokens: response.usage.prompt_tokens || 0,
            completion_tokens: response.usage.completion_tokens || 0,
            total_tokens: response.usage.total_tokens || 0,
            cache_hit_tokens: response.usage.prompt_cache_hit_tokens ?? response.usage.cache_hit_tokens
          } : undefined
        });

        return {
          content: assistantMessage,
          reasoning
        };
      }

      return null;
    } catch (err: any) {
      const errMsg = err?.message || String(err);
      const isBalance = errMsg.includes('402') || errMsg.includes('30001') || errMsg.toLowerCase().includes('balance');
      const isAuth = errMsg.includes('401') || errMsg.toLowerCase().includes('unauthorized') || errMsg.toLowerCase().includes('invalid_api_key');
      const isRateLimit = errMsg.includes('429') || errMsg.toLowerCase().includes('rate');
      const errorCode = isBalance ? '402' : isAuth ? '401' : isRateLimit ? '429' : '500';

      if (err?.name === 'AbortError') {
        return null;
      }

      if (errorCode !== '500') {
        conversationHistory.push({
          role: 'assistant',
          content: '',
          isError: true,
          errorCode,
          error: errMsg
        });
      }

      error.value = err?.message || '请求失败';
      console.error('API请求失败:', err);
      return null;
    } finally {
      abortController.value = null;
      isProcessing.value = false;
      isThinking.value = false;
    }
  };

  const stopGeneration = () => {
    clearCompleteTimer();
    if (isProcessing.value) {
      isProcessing.value = false;

      aiGateway.interrupt();

      if (abortController.value) {
        abortController.value.abort();
        abortController.value = null;
      }

      const lastMsg = conversationHistory[conversationHistory.length - 1];
      if (lastMsg && lastMsg.role === 'assistant') {
        lastMsg.isGeneratingImage = false;
        if (Array.isArray(lastMsg.toolCalls)) {
          for (const tc of lastMsg.toolCalls) {
            if (tc.status === 'running') {
              tc.status = 'error';
              tc.detail = '已手动停止';
            }
          }
        }
      }

      isThinking.value = false;
    }
  };

  // 发送聊天消息（流式）
  const streamChatMessage = async (
    message: string,
    callbacks?: {
      onContent?: (content: string) => void;
      onReasoning?: (reasoning: string) => void;
      onError?: (error: any) => void;
      onComplete?: () => void;
    },
    options?: {
      temperature?: number;
      maxTokens?: number;
      model?: string;
      systemPrompt?: string;
      topP?: number;
      topK?: number;
      frequencyPenalty?: number;
      presencePenalty?: number;
      reasoningEffort?: ReasoningEffort;
      images?: Array<{ base64: string; mimeType?: string }>;
      imageUrls?: string[]; // 图片预览 URL，用于显示在对话中
      documents?: ParsedDocumentAttachment[];
      enableTools?: boolean;
      enableWebSearch?: boolean;
      enableThinking?: boolean;
      preferredImageModel?: string;
      defaultImageSize?: string;
    }
  ) => {
    if (!message.trim() && !(options?.documents && options.documents.length > 0)) return null;

    try {
      error.value = '';
      isProcessing.value = true;
      reasoningContent.value = '';
      isThinking.value = true;
      clearCompleteTimer();

      abortController.value = new AbortController();

      const docMetas: DocumentAttachmentMeta[] | undefined =
        options?.documents && options.documents.length > 0
          ? options.documents.map(({ content: _content, ...meta }) => meta)
          : undefined;

      // 添加用户消息到历史（可见气泡仅存干净文本 + 文档元数据）
      const userMsgIndex = conversationHistory.length;
      conversationHistory.push({
        role: 'user',
        content: message,
        images: options?.imageUrls,
        documents: docMetas,
      });

      // 添加AI响应占位（长文档 RAG 检索时先展示实时进度工具行）
      const aiResponseIndex = conversationHistory.length;
      conversationHistory.push({
        role: 'assistant',
        content: '',
        reasoning: ''
      });

      let documentContext: string | undefined;
      if (options?.documents && options.documents.length > 0) {
        const totalDocChars = options.documents.reduce((sum, d) => sum + (d.content?.length || 0), 0);
        const shouldShowRagTrace = totalDocChars > getRagCharThreshold(activeProvider.value);
        let ragTrace: ToolCallTrace | null = null;
        const ragStart = performance.now();
        if (shouldShowRagTrace) {
          isThinking.value = false;
          ragTrace = {
            id: `local_rag_${Date.now()}`,
            name: 'local_doc_rag',
            label: '本地文档检索',
            target: options.documents.map((d) => d.name).join(', '),
            status: 'running',
            detail: '准备本地向量检索…',
          };
          conversationHistory[aiResponseIndex].toolCalls = [ragTrace];
        }
        const ragRes = await buildRagDocumentContext(options.documents, message, {
          provider: activeProvider.value,
          onProgress: (detail) => {
            if (ragTrace) {
              ragTrace.detail = detail;
            }
          },
        });
        documentContext = ragRes.contextBlock;
        conversationHistory[userMsgIndex].documentContext = documentContext;
        if (ragTrace) {
          if (ragRes.usedRag) {
            ragTrace.status = 'complete';
            ragTrace.duration = chatToolRegistry.formatDuration(performance.now() - ragStart);
            ragTrace.detail = `${ragRes.mode === 'semantic' ? '语义检索' : '关键词检索'} · 精选 ${ragRes.selectedChunks}/${ragRes.totalChunks} 段`;
          } else {
            conversationHistory[aiResponseIndex].toolCalls = undefined;
          }
          isThinking.value = true;
        }
      }
      const currentPromptText = documentContext ? `${documentContext}\n\n${message}` : message;

      // 构建用户消息内容（支持图片）
      let userContent: string | Array<{ type: string; text?: string; image_url?: { url: string } }> = currentPromptText;
      
      if (options?.images && options.images.length > 0) {
        userContent = [
          ...options.images.map(img => ({
            type: 'image_url' as const,
            image_url: {
              url: `data:${img.mimeType || 'image/jpeg'};base64,${img.base64}`
            }
          })),
          { type: 'text' as const, text: currentPromptText }
        ];
      }

      // 准备消息列表（过滤掉历史中错误的记录，并为历史带文档/出图的消息补回上下文）
      const previousSlice = conversationHistory.slice(0, -2);
      const previousGeneratedImage = findLastGeneratedImage(previousSlice);
      const previousAssistantText = findLastAssistantText(previousSlice);
      const messages: GatewayMessage[] = buildHistoryMessages(previousSlice);
      
      messages.push({
        role: 'user',
        content: userContent
      });

      const isToolUnsupportedError = (err: any) => {
        const msg = String(err?.message || '').toLowerCase();
        return (
          (msg.includes('400') || msg.includes('422') || msg.includes('unsupported') || msg.includes('not support')) &&
          (msg.includes('tool') || msg.includes('function'))
        );
      };

      // 通过统一 aiGateway 发起流式请求（支持云端工具调用多轮循环 + 不支持时无感降级）
      const provider = activeProvider.value;
      const targetModel = options?.model ?? API_CONFIG.model;
      const canUseTools =
        provider === 'cloud' &&
        Boolean(options?.enableTools) &&
        resolveModelProfile(targetModel, provider).supportsTools;
      const allowWebSearch = options?.enableWebSearch !== false;
      const enabledToolNames = chatToolRegistry
        .listTools()
        .filter((t) => allowWebSearch || t.name !== 'web_search')
        .map((t) => t.name);
      const activeToolDefs = canUseTools ? chatToolRegistry.getOpenAiTools(enabledToolNames) : [];

      messages.unshift({
        role: 'system',
        content: buildEffectiveSystemPrompt({
          provider,
          customPrompt: options?.systemPrompt,
          canUseTools,
          allowWebSearch,
          previousImage: previousGeneratedImage,
        }),
      });

      let committedContent = '';
      let rawContent = '';
      let fullContent = '';
      let fullReasoning = '';
      let hasExplicitReasoning = false;
      let isFirstContent = true;
      let hasTurnGeneratedImages = false;
      let hasTurnGeneratedDocs = false;

      for (let round = 0; round < 3; round++) {
        const roundTools = round < 2 ? activeToolDefs : [];
        let stream: AsyncIterable<any> | null = null;
        try {
          stream = await aiGateway.chat({
            model: targetModel,
            provider,
            messages,
            stream: true,
            includeUsage: provider === 'cloud',
            temperature: options?.temperature ?? API_CONFIG.temperature,
            maxTokens: options?.maxTokens ?? API_CONFIG.maxTokens,
            topP: options?.topP ?? API_CONFIG.topP,
            topK: options?.topK ?? API_CONFIG.topK,
            frequencyPenalty: options?.frequencyPenalty ?? API_CONFIG.frequencyPenalty,
            presencePenalty: options?.presencePenalty ?? API_CONFIG.presencePenalty,
            reasoningEffort: options?.reasoningEffort,
            enableThinking: options?.enableThinking,
            ...(roundTools.length > 0 ? { tools: roundTools, toolChoice: 'auto' as const } : {}),
            signal: abortController.value.signal,
          });
        } catch (toolErr) {
          if (round === 0 && activeToolDefs.length > 0 && isToolUnsupportedError(toolErr)) {
            activeToolDefs.length = 0;
            stream = await aiGateway.chat({
              model: targetModel,
              provider,
              messages,
              stream: true,
              includeUsage: provider === 'cloud',
              temperature: options?.temperature ?? API_CONFIG.temperature,
              maxTokens: options?.maxTokens ?? API_CONFIG.maxTokens,
              topP: options?.topP ?? API_CONFIG.topP,
              topK: options?.topK ?? API_CONFIG.topK,
              frequencyPenalty: options?.frequencyPenalty ?? API_CONFIG.frequencyPenalty,
              presencePenalty: options?.presencePenalty ?? API_CONFIG.presencePenalty,
              reasoningEffort: options?.reasoningEffort,
              enableThinking: options?.enableThinking,
              signal: abortController.value.signal,
            });
          } else {
            throw toolErr;
          }
        }

        const pendingToolMap = new Map<number, { id: string; name: string; arguments: string }>();
        const streamingTraceMap = new Map<number, ToolCallTrace>();
        let roundRawContent = '';
        let prevVisibleLen = 0;

        if (stream) {
          for await (const chunk of stream) {
            if (!isProcessing.value) break;

            const delta = chunk.choices?.[0]?.delta;
            const contentDelta = delta?.content || '';
            const reasoningDelta = delta?.reasoning_content || '';
            const toolCallDeltas = delta?.tool_calls;

            // 0. 增量收集工具调用参数（首个 name chunk 到达即立刻展示运行中工具行，避免空白等待期误显“正在思考”）
            if (Array.isArray(toolCallDeltas)) {
              for (const tc of toolCallDeltas) {
                const idx = typeof tc.index === 'number' ? tc.index : 0;
                const existing = pendingToolMap.get(idx) || { id: '', name: '', arguments: '' };
                if (tc.id) existing.id = tc.id;
                if (tc.function?.name) existing.name += tc.function.name;
                if (tc.function?.arguments) existing.arguments += tc.function.arguments;
                pendingToolMap.set(idx, existing);

                if (existing.name) {
                  isThinking.value = false;
                  const registered = chatToolRegistry.getTool(existing.name);
                  let traceRef = streamingTraceMap.get(idx);
                  if (!traceRef) {
                    if (!conversationHistory[aiResponseIndex].toolCalls) {
                      conversationHistory[aiResponseIndex].toolCalls = [];
                    }
                    const traceId = existing.id || `call_${Date.now()}_${idx}`;
                    existing.id = traceId;
                    const trace: ToolCallTrace = {
                      id: traceId,
                      name: existing.name,
                      label: registered?.label,
                      target: '正在准备参数…',
                      status: 'running',
                    };
                    conversationHistory[aiResponseIndex].toolCalls!.push(trace);
                    traceRef = conversationHistory[aiResponseIndex].toolCalls![
                      conversationHistory[aiResponseIndex].toolCalls!.length - 1
                    ];
                    streamingTraceMap.set(idx, traceRef);
                  } else {
                    if (existing.id && traceRef.id !== existing.id) {
                      traceRef.id = existing.id;
                    }
                    traceRef.name = existing.name;
                    traceRef.label = registered?.label;
                  }
                }
              }
            }

            // 1. 显式 reasoning_content 字段（SiliconFlow DeepSeek-R1 / OpenAI 兼容推理接口）
            if (reasoningDelta) {
              hasExplicitReasoning = true;
              fullReasoning += reasoningDelta;
              reasoningContent.value = fullReasoning;
              conversationHistory[aiResponseIndex].reasoning = fullReasoning;

              if (callbacks?.onReasoning) {
                callbacks.onReasoning(reasoningDelta);
              }
            }

            // 2. 正文增量（实时屏蔽裸露工具 XML 标签/泄露闭合标签/假 base64，并在无显式 reasoning_content 时拆解内联 <think> 标签）
            if (contentDelta) {
              roundRawContent += contentDelta;
              const visibleRound = sanitizeAssistantToolOutput(
                activeToolDefs.length > 0 ? stripStreamingToolMarkup(roundRawContent) : roundRawContent,
                {
                  hasGeneratedImages: hasTurnGeneratedImages,
                  hasGeneratedDocuments: hasTurnGeneratedDocs,
                  streaming: true,
                },
              );
              const hasVisibleText = visibleRound.trim().length > 0;
              const combinedRaw = committedContent + visibleRound;
              rawContent = combinedRaw;

              if (!hasExplicitReasoning) {
                const split = splitInlineThinkTags(combinedRaw);
                if (split) {
                  const prevReasoningLen = fullReasoning.length;
                  const prevContentLen = fullContent.length;
                  fullReasoning = split.reasoning;
                  fullContent = split.content;
                  reasoningContent.value = fullReasoning;
                  conversationHistory[aiResponseIndex].reasoning = fullReasoning;
                  conversationHistory[aiResponseIndex].content = fullContent;

                  if (fullReasoning.length > prevReasoningLen && callbacks?.onReasoning) {
                    callbacks.onReasoning(fullReasoning.slice(prevReasoningLen));
                  }
                  if (fullContent.length > prevContentLen) {
                    if (isFirstContent && split.content.trim().length > 0) {
                      isFirstContent = false;
                      isThinking.value = false;
                    }
                    if (callbacks?.onContent) {
                      callbacks.onContent(fullContent.slice(prevContentLen));
                    }
                  }
                } else if (visibleRound.length > prevVisibleLen) {
                  const deltaVisible = visibleRound.slice(prevVisibleLen);
                  if (isFirstContent && hasVisibleText) {
                    isFirstContent = false;
                    isThinking.value = false;
                  }
                  fullContent = combinedRaw;
                  conversationHistory[aiResponseIndex].content = fullContent;
                  if (callbacks?.onContent) {
                    callbacks.onContent(deltaVisible);
                  }
                } else {
                  fullContent = combinedRaw;
                  conversationHistory[aiResponseIndex].content = fullContent;
                }
              } else if (visibleRound.length > prevVisibleLen) {
                const deltaVisible = visibleRound.slice(prevVisibleLen);
                if (isFirstContent && hasVisibleText) {
                  isFirstContent = false;
                  isThinking.value = false;
                }
                fullContent = combinedRaw;
                conversationHistory[aiResponseIndex].content = fullContent;
                if (callbacks?.onContent) {
                  callbacks.onContent(deltaVisible);
                }
              } else {
                fullContent = combinedRaw;
                conversationHistory[aiResponseIndex].content = fullContent;
              }
              prevVisibleLen = visibleRound.length;
            }

            if (chunk.usage) {
              conversationHistory[aiResponseIndex].usage = {
                prompt_tokens: chunk.usage.prompt_tokens || 0,
                completion_tokens: chunk.usage.completion_tokens || 0,
                total_tokens: chunk.usage.total_tokens || 0,
                cache_hit_tokens: chunk.usage.prompt_cache_hit_tokens ?? chunk.usage.cache_hit_tokens
              };
            }
          }
        }

        let assembledCalls = Array.from(pendingToolMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([idx, val]) => ({
            id: val.id || streamingTraceMap.get(idx)?.id || `call_${Date.now()}_${idx}`,
            type: 'function' as const,
            function: {
              name: val.name,
              arguments: val.arguments || '{}',
            },
          }))
          .filter((tc) => Boolean(tc.function.name));

        let fromFallbackText = false;
        let fromRescuedImage = false;
        let fromRescuedDocument = false;
        let cleanedRoundText = roundRawContent;
        if (assembledCalls.length === 0 && activeToolDefs.length > 0 && roundRawContent.trim()) {
          const fallback = extractTextToolCalls(roundRawContent);
          if (fallback.calls.length > 0) {
            assembledCalls = fallback.calls;
            fromFallbackText = true;
            cleanedRoundText = fallback.cleanText;
          } else if (
            !hasTurnGeneratedImages &&
            activeToolDefs.some((t) => t.function.name === 'generate_image')
          ) {
            const rescued = extractHallucinatedImageCall(roundRawContent, message, previousGeneratedImage);
            if (rescued.calls.length > 0) {
              assembledCalls = rescued.calls;
              fromFallbackText = true;
              fromRescuedImage = true;
              cleanedRoundText = rescued.cleanText;
            }
          }
          if (
            assembledCalls.length === 0 &&
            !hasTurnGeneratedDocs &&
            activeToolDefs.some((t) => t.function.name === 'create_document')
          ) {
            const rescuedDoc = extractHallucinatedDocumentCall(roundRawContent, message, previousAssistantText);
            if (rescuedDoc.calls.length > 0) {
              assembledCalls = rescuedDoc.calls;
              fromFallbackText = true;
              fromRescuedDocument = true;
              cleanedRoundText = rescuedDoc.cleanText;
            }
          }
        }

        if (assembledCalls.length === 0 || !isProcessing.value || round >= 2) {
          const finalCombined = sanitizeAssistantToolOutput(
            committedContent + roundRawContent,
            {
              hasGeneratedImages: hasTurnGeneratedImages,
              hasGeneratedDocuments: hasTurnGeneratedDocs,
            },
          );
          rawContent = finalCombined;
          if (!hasExplicitReasoning && finalCombined.includes('<think>')) {
            const parsed = splitInlineThinkTags(finalCombined);
            if (parsed) {
              fullReasoning = parsed.reasoning;
              fullContent = sanitizeAssistantToolOutput(parsed.content, {
                hasGeneratedImages: hasTurnGeneratedImages,
                hasGeneratedDocuments: hasTurnGeneratedDocs,
              });
              reasoningContent.value = fullReasoning;
              conversationHistory[aiResponseIndex].reasoning = fullReasoning;
              conversationHistory[aiResponseIndex].content = fullContent;
            } else {
              fullContent = finalCombined;
              conversationHistory[aiResponseIndex].content = fullContent;
            }
          } else {
            fullContent = finalCombined;
            conversationHistory[aiResponseIndex].content = fullContent;
          }
          break;
        }

        isThinking.value = false;
        cleanedRoundText = sanitizeAssistantToolOutput(cleanedRoundText, {
          hasGeneratedImages: hasTurnGeneratedImages,
          hasGeneratedDocuments: hasTurnGeneratedDocs,
        });
        committedContent = (committedContent + cleanedRoundText).trimEnd();
        rawContent = committedContent;
        fullContent = committedContent;
        conversationHistory[aiResponseIndex].content = committedContent;

        if (!fromFallbackText) {
          messages.push({
            role: 'assistant',
            content: roundRawContent || null,
            tool_calls: assembledCalls,
          });
        } else {
          messages.push({
            role: 'assistant',
            content: roundRawContent,
          });
        }

        if (!conversationHistory[aiResponseIndex].toolCalls) {
          conversationHistory[aiResponseIndex].toolCalls = [];
        }

        const fallbackResultLines: string[] = [];
        let docGeneratedThisRound = false;

        for (const tc of assembledCalls) {
          let parsedArgs: Record<string, any> = {};
          try {
            parsedArgs = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
          } catch {
            parsedArgs = {};
          }

          const registered = chatToolRegistry.getTool(tc.function.name);
          const resolvedTarget = registered ? registered.formatTarget(parsedArgs) : tc.function.arguments.slice(0, 60);
          let traceRef = conversationHistory[aiResponseIndex].toolCalls!.find((c) => c.id === tc.id);
          if (traceRef) {
            traceRef.name = tc.function.name;
            traceRef.label = registered?.label;
            traceRef.target = resolvedTarget;
            traceRef.status = 'running';
          } else {
            const trace: ToolCallTrace = {
              id: tc.id,
              name: tc.function.name,
              label: registered?.label,
              target: resolvedTarget,
              status: 'running',
            };
            conversationHistory[aiResponseIndex].toolCalls!.push(trace);
            traceRef = conversationHistory[aiResponseIndex].toolCalls![
              conversationHistory[aiResponseIndex].toolCalls!.length - 1
            ];
          }

          const start = performance.now();
          let toolOutput = '';

          if (!registered) {
            traceRef.status = 'error';
            traceRef.detail = `未知工具: ${tc.function.name}`;
            traceRef.duration = chatToolRegistry.formatDuration(performance.now() - start);
            toolOutput = JSON.stringify({ error: `Unknown tool: ${tc.function.name}` });
          } else {
            try {
              const execRes = await registered.execute(parsedArgs, {
                preferredImageModel: options?.preferredImageModel,
                defaultImageSize: options?.defaultImageSize,
                userMessage: message,
                chatModel: targetModel,
                chatApiKey: activeProvider.value === 'cloud' ? apiKey.value : '',
                chatApiUrl: activeProvider.value === 'cloud' ? apiUrl.value : '',
                previousGeneratedImage,
                signal: abortController.value?.signal,
                onProgressDetail: (detail) => {
                  traceRef.detail = detail;
                },
                onImageGenerating: (prompt, imageSize) => {
                  conversationHistory[aiResponseIndex].isGeneratingImage = true;
                  conversationHistory[aiResponseIndex].pendingImagePrompt = prompt;
                  conversationHistory[aiResponseIndex].pendingImageSize = imageSize;
                },
                onImageGenerated: (artifact) => {
                  hasTurnGeneratedImages = true;
                  conversationHistory[aiResponseIndex].isGeneratingImage = false;
                  if (!conversationHistory[aiResponseIndex].generatedImage) {
                    conversationHistory[aiResponseIndex].generatedImage = artifact;
                  }
                  if (!conversationHistory[aiResponseIndex].generatedImages) {
                    conversationHistory[aiResponseIndex].generatedImages = [];
                  }
                  conversationHistory[aiResponseIndex].generatedImages!.push(artifact);
                },
                onDocumentGenerated: (doc) => {
                  hasTurnGeneratedDocs = true;
                  docGeneratedThisRound = true;
                  if (!conversationHistory[aiResponseIndex].generatedDocuments) {
                    conversationHistory[aiResponseIndex].generatedDocuments = [];
                  }
                  conversationHistory[aiResponseIndex].generatedDocuments!.push(doc);
                },
                onSourcesFound: (sources) => {
                  if (!conversationHistory[aiResponseIndex].webSources) {
                    conversationHistory[aiResponseIndex].webSources = [];
                  }
                  const target = conversationHistory[aiResponseIndex].webSources!;
                  for (const src of sources) {
                    if (!target.some((existing) => existing.url === src.url)) {
                      target.push(src);
                    }
                  }
                },
              });
              traceRef.status = 'complete';
              traceRef.detail = execRes.detail;
              traceRef.duration = chatToolRegistry.formatDuration(performance.now() - start);
              toolOutput = execRes.output;
            } catch (execErr) {
              const errMsg = execErr instanceof Error ? execErr.message : String(execErr);
              conversationHistory[aiResponseIndex].isGeneratingImage = false;
              traceRef.status = 'error';
              traceRef.detail = errMsg;
              traceRef.duration = chatToolRegistry.formatDuration(performance.now() - start);
              toolOutput = JSON.stringify({ error: errMsg });
            }
          }

          if (fromFallbackText) {
            fallbackResultLines.push(`- ${tc.function.name} (${traceRef.status}): ${toolOutput}`);
          } else {
            messages.push({
              role: 'tool',
              tool_call_id: tc.id,
              name: tc.function.name,
              content: toolOutput,
            });
          }
        }

        if (fromRescuedImage) {
          if (hasTurnGeneratedImages) {
            const baseReply = committedContent || '已为你生成图片。';
            const imgs = conversationHistory[aiResponseIndex].generatedImages || [];
            const usedModel = imgs[imgs.length - 1]?.model || options?.preferredImageModel || '';
            const notice = previousGeneratedImage && !isImageEditModel(usedModel) && !/不支持|重绘/.test(baseReply)
              ? '\n\n> 提示：当前免费生图模型暂不支持直接在原图上局部修改，已根据你的要求重写画面描述重新生成。'
              : '';
            fullContent = `${baseReply}${notice}`;
            rawContent = fullContent;
            conversationHistory[aiResponseIndex].content = fullContent;
          } else {
            const traces = conversationHistory[aiResponseIndex].toolCalls || [];
            const failedTrace = traces.find((t) => t.name === 'generate_image' && t.status === 'error');
            fullContent = failedTrace?.detail ? `图像生成失败：${failedTrace.detail}` : '图像生成失败，请稍后重试。';
            rawContent = fullContent;
            conversationHistory[aiResponseIndex].content = fullContent;
          }
          break;
        }

        if (fromRescuedDocument) {
          const docs = conversationHistory[aiResponseIndex].generatedDocuments || [];
          const lastDoc = docs[docs.length - 1];
          if (lastDoc) {
            fullContent = `已为你生成文档《${lastDoc.title}》，点击下方文件即可${lastDoc.format === 'pdf' ? '导出 PDF' : '下载保存'}。`;
          } else {
            const traces = conversationHistory[aiResponseIndex].toolCalls || [];
            const failedTrace = traces.find((t) => t.name === 'create_document' && t.status === 'error');
            fullContent = failedTrace?.detail ? `文档生成失败：${failedTrace.detail}` : '文档生成失败，请稍后重试。';
          }
          rawContent = fullContent;
          conversationHistory[aiResponseIndex].content = fullContent;
          break;
        }

        // Clean redundant pre-tool markdown blocks / filler sentences when create_document succeeded
        if (
          docGeneratedThisRound &&
          (round === 0 || /(?:```|请稍等|稍候|正在为您?(?:创建|生成)|我将为您?(?:生成|创建)|点击这里|\[这里\]|以下是[^\r\n]{0,20}(?:内容)?示例)/i.test(committedContent))
        ) {
          committedContent = '';
          rawContent = '';
          fullContent = '';
          conversationHistory[aiResponseIndex].content = '';
        }

        if (fromFallbackText) {
          messages.push({
            role: 'user',
            content: `[系统已自动执行工具调用结果]\n${fallbackResultLines.join('\n')}\n请直接用自然语言简短回复用户，不要再输出任何 tool_call 或 function 标签。`,
          });
          activeToolDefs.length = 0;
        }

        // If assistant had already printed text before invoking tools, add spacing before follow-up reply
        if (committedContent && !committedContent.endsWith('\n')) {
          committedContent += '\n\n';
          rawContent = committedContent;
        }
      }

      // Clean up any ghost 'running' tool traces left behind if a final round stopped early
      const finalTraces = conversationHistory[aiResponseIndex].toolCalls;
      if (Array.isArray(finalTraces) && finalTraces.some((c) => c.status === 'running')) {
        const cleanedTraces = finalTraces.filter((c) => c.status !== 'running');
        conversationHistory[aiResponseIndex].toolCalls = cleanedTraces.length > 0 ? cleanedTraces : undefined;
      }

      // 兜底提取 <think> 标签
      if (!fullReasoning && rawContent.includes('<think>')) {
        const parsed = splitInlineThinkTags(rawContent);
        if (parsed) {
          fullReasoning = parsed.reasoning;
          fullContent = sanitizeAssistantToolOutput(parsed.content, {
            hasGeneratedImages: hasTurnGeneratedImages,
          });
          reasoningContent.value = fullReasoning;
          conversationHistory[aiResponseIndex].reasoning = fullReasoning;
          conversationHistory[aiResponseIndex].content = fullContent;
        }
      }

      isProcessing.value = false;
      isThinking.value = false;

      if (callbacks?.onComplete) {
        if (fullReasoning && fullReasoning.length > 0) {
          completeTimerId = window.setTimeout(() => {
            completeTimerId = null;
            callbacks.onComplete?.();
          }, 500);
        } else {
          callbacks.onComplete();
        }
      }

      return {
        content: fullContent,
        reasoning: fullReasoning
      };
    } catch (err: any) {
      const errMsg = err?.message || String(err);
      const isBalance = errMsg.includes('402') || errMsg.includes('30001') || errMsg.toLowerCase().includes('balance') || errMsg.includes('insufficient');
      const isAuth = errMsg.includes('401') || errMsg.toLowerCase().includes('unauthorized') || errMsg.toLowerCase().includes('invalid_api_key');
      const isRateLimit = errMsg.includes('429') || errMsg.toLowerCase().includes('rate');
      const errorCode = isBalance ? '402' : isAuth ? '401' : isRateLimit ? '429' : '500';

      const lastMsg = conversationHistory[conversationHistory.length - 1];
      if (lastMsg && lastMsg.role === 'assistant' && !lastMsg.content && !lastMsg.reasoning) {
        if (err.name === 'AbortError' || errorCode === '500') {
          conversationHistory.pop();
        } else {
          lastMsg.isError = true;
          lastMsg.errorCode = errorCode;
          lastMsg.error = errMsg;
        }
      }

      if (err.name !== 'AbortError') {
        console.error('Stream请求出错:', err);
        error.value = `请求失败: ${errMsg}`;

        if (callbacks?.onError) {
          callbacks.onError(err);
        }
      }

      isProcessing.value = false;
      isThinking.value = false;
      return null;
    } finally {
      abortController.value = null;
    }
  };

  // 清空历史
  const clearHistory = () => {
    clearCompleteTimer();
    conversationHistory.splice(0, conversationHistory.length);
    reasoningContent.value = '';
    error.value = '';
  };

  return {
    apiKey,
    apiUrl,
    isProcessing,
    error,
    isThinking,
    conversationHistory,
    reasoningContent,
    sendChatMessage: chatMessage,
    streamChatMessage,
    stopGeneration,
    clearHistory
  };
}
