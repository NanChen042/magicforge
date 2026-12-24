import { ref, nextTick, onUnmounted } from 'vue';
import { debounce } from '@/utils/debounce';

/**
 * 滚动管理
 */
export function useScroll() {
  const shouldAutoScroll = ref(true);
  const isUserScrolling = ref(false);
  let scrollTimer: number | null = null;
  let innerTimerA: number | null = null;
  let innerTimerB: number | null = null;

  const clearTimers = () => {
    if (scrollTimer !== null) { clearTimeout(scrollTimer); scrollTimer = null; }
    if (innerTimerA !== null) { clearTimeout(innerTimerA); innerTimerA = null; }
    if (innerTimerB !== null) { clearTimeout(innerTimerB); innerTimerB = null; }
  };

  onUnmounted(clearTimers);

  const handleScroll = (event: Event) => {
    const container = event.target as HTMLElement;
    const scrollOffset = container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScroll.value = scrollOffset < 50;

    isUserScrolling.value = true;
    if (scrollTimer !== null) clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      isUserScrolling.value = false;
      scrollTimer = null;
    }, 1000);
  };

  const debouncedScrollToBottom = debounce((container: HTMLElement | null, forceScroll = false) => {
    if (!container) return;
    const shouldScroll = forceScroll || (shouldAutoScroll.value && !isUserScrolling.value);

    if (shouldScroll) {
      container.style.scrollBehavior = 'smooth';
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;

      if (!isNearBottom) {
        container.style.scrollBehavior = 'auto';
        container.scrollTop = container.scrollHeight - container.clientHeight - 100;

        if (innerTimerA !== null) clearTimeout(innerTimerA);
        innerTimerA = window.setTimeout(() => {
          innerTimerA = null;
          container.style.scrollBehavior = 'smooth';
          container.scrollTop = container.scrollHeight;
        }, 10);
      } else {
        container.scrollTop = container.scrollHeight;
      }

      if (innerTimerB !== null) clearTimeout(innerTimerB);
      innerTimerB = window.setTimeout(() => {
        innerTimerB = null;
        if (container) {
          container.style.scrollBehavior = 'auto';
        }
      }, 500);
    }
  }, 50);

  const scrollToBottom = (container: HTMLElement | null, forceScroll = false) => {
    nextTick(() => {
      debouncedScrollToBottom(container, forceScroll);
    });
  };

  const resetAutoScroll = () => {
    shouldAutoScroll.value = true;
    isUserScrolling.value = false;
  };

  return {
    shouldAutoScroll,
    handleScroll,
    scrollToBottom,
    resetAutoScroll
  };
}
