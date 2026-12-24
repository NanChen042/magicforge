import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import keywordTransformService, { type TransformResult } from '@/services/keywordTransformService';
import { useApiStore } from '@/stores/api';

/**
 * 关键词转换管理
 */
export function useTransform() {
  const showTransformModal = ref(false);
  const isTransforming = ref(false);
  const transformResult = ref<TransformResult | null>(null);
  const selectedTransformMode = ref<'dialogue' | 'professional' | 'creative' | 'analytical'>('dialogue');

  const performTransform = async (
    userInput: string,
    apiKey: string,
    modelName: string
  ) => {
    if (!userInput.trim() || isTransforming.value) return;

    const apiStore = useApiStore();
    if (apiStore.activeProvider === 'cloud' && !apiKey) {
      ElMessage.warning('请先配置云端 API Key，或切换至本地/离线模型');
      return;
    }

    isTransforming.value = true;
    try {
      const result = await keywordTransformService.transformKeywords(userInput, {
        mode: selectedTransformMode.value,
        ...(apiStore.activeProvider === 'cloud' ? { apiKey, apiUrl: apiStore.apiUrl } : {}),
        model: modelName
      });

      transformResult.value = result;
    } catch (error: any) {
      console.error('转换失败:', error);
      const errorMessage = '关键词转换失败: ' + (error?.message || error?.response?.data?.error?.message || '未知错误');
      ElMessage.error(errorMessage);
    } finally {
      isTransforming.value = false;
    }
  };

  /**
   * 应用转换结果
   */
  const applyTransform = () => {
    if (transformResult.value) {
      const text = transformResult.value.transformedText;
      showTransformModal.value = false;
      transformResult.value = null;
      return text;
    }
    return null;
  };

  /**
   * 更新转换结果
   */
  const updateTransformResult = (result: TransformResult) => {
    transformResult.value = result;
  };

  /**
   * 打开转换模态框
   */
  const openTransformModal = () => {
    showTransformModal.value = true;
  };

  /**
   * 关闭转换模态框
   */
  const closeTransformModal = () => {
    showTransformModal.value = false;
    transformResult.value = null;
  };

  return {
    showTransformModal,
    isTransforming,
    transformResult,
    selectedTransformMode,
    performTransform,
    applyTransform,
    updateTransformResult,
    openTransformModal,
    closeTransformModal
  };
}
