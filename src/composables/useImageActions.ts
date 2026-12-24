import { ref } from "vue";
import { ElMessage } from "element-plus";
import { copyToClipboard } from "@/utils/clipboard";

export function useImageActions() {
  const previewVisible = ref<boolean>(false);
  const previewImage = ref<string>("");

  const showPreview = (image: string, _seed?: number | null): void => {
    previewImage.value = image;
    previewVisible.value = true;
  };

  const triggerDownload = async (url: string, filename: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const downloadImage = (url: string, seed: number | null, index: number) => {
    void triggerDownload(url, `generated-image-${seed || Date.now()}-${index}.png`);
  };

  const downloadCurrentPreview = (seed: number | null) => {
    if (!previewImage.value) return;
    void triggerDownload(previewImage.value, `generated-image-${seed || Date.now()}.png`);
    ElMessage.success("图片下载已开始");
  };

  const copySeedToClipboard = async (seed: number | null) => {
    if (seed === null) return;
    const ok = await copyToClipboard(seed.toString());
    if (ok) ElMessage.success(`已复制种子(${seed})到剪贴板`);
    else ElMessage.warning("复制失败，请手动复制");
  };

  const useCurrentSeedAndClose = (seed: number | null, formData: any) => {
    if (seed !== null) {
      formData.seed = seed;
      ElMessage.success(`已设置种子: ${seed}`);
      previewVisible.value = false;
    }
  };

  return {
    previewVisible,
    previewImage,
    showPreview,
    downloadImage,
    downloadCurrentPreview,
    copySeedToClipboard,
    useCurrentSeedAndClose,
  };
}
