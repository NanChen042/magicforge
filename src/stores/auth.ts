import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';
import { sanitizeMessagesForPersistence, workspaceStorage } from '@/core/storage/repository';
import { setCloudSyncUser, syncWorkspaceWithCloud } from '@/core/storage/cloudSync';
import { ElMessage } from 'element-plus';

export const useAuthStore = defineStore('auth', () => {
  const session = ref<Session | null>(null);
  const user = ref<User | null>(null);
  const isLoading = ref(false);
  const isSyncing = ref(false);
  const lastSyncedAt = ref<number | null>(null);
  const syncError = ref('');
  const initialized = ref(false);

  const isAuthenticated = computed(() => Boolean(user.value?.id));
  const displayName = computed(() => {
    const meta = user.value?.user_metadata || {};
    return (
      String(meta.full_name || meta.name || meta.user_name || meta.preferred_username || '').trim() ||
      user.value?.email?.split('@')[0] ||
      '已登录用户'
    );
  });
  const avatarUrl = computed(() => {
    const meta = user.value?.user_metadata || {};
    const direct = meta.avatar_url || meta.picture;
    if (typeof direct === 'string' && direct.trim()) return direct.trim();
    const firstIdentity = user.value?.identities?.[0]?.identity_data;
    const fromIdentity = firstIdentity?.avatar_url || firstIdentity?.picture;
    return typeof fromIdentity === 'string' ? fromIdentity.trim() : '';
  });
  const providerLabel = computed(() => {
    const provider = String(user.value?.app_metadata?.provider || '').toLowerCase();
    if (provider === 'google') return 'Google 账号';
    if (provider === 'github') return 'GitHub 账号';
    return '云端账号';
  });

  const syncNow = async (silent = false) => {
    if (!user.value?.id || isSyncing.value) return;
    isSyncing.value = true;
    syncError.value = '';
    try {
      const res = await syncWorkspaceWithCloud(user.value.id, {
        exportLocal: () => workspaceStorage.exportWorkspaceJson(),
        importLocal: (bundle) => workspaceStorage.importWorkspaceJson(bundle),
        sanitizeMessages: sanitizeMessagesForPersistence,
      });
      lastSyncedAt.value = res.syncedAt;
      if (!silent) {
        if (res.downloaded > 0 || res.uploaded > 0) {
          ElMessage.success(`云端同步完成（拉取 ${res.downloaded} 项 · 上传 ${res.uploaded} 项）`);
        } else {
          ElMessage.success('已是最新状态');
        }
      }
    } catch (err: any) {
      const msg = String(err?.message || '云端同步失败');
      syncError.value = msg;
      console.warn('MagicForge 云同步异常:', msg);
      if (!silent) {
        ElMessage.error(`云端同步失败：${msg}`);
      }
    } finally {
      isSyncing.value = false;
    }
  };

  const applySession = (nextSession: Session | null) => {
    const prevId = user.value?.id || '';
    session.value = nextSession;
    user.value = nextSession?.user || null;
    const nextId = user.value?.id || '';
    setCloudSyncUser(nextId);
    if (nextId && nextId !== prevId) {
      void syncNow(true);
    }
    if (!nextId) {
      lastSyncedAt.value = null;
      syncError.value = '';
    }
  };

  let authSubBound = false;

  const init = async () => {
    if (initialized.value || !isSupabaseConfigured) {
      initialized.value = true;
      return;
    }
    isLoading.value = true;
    try {
      const { data } = await supabase.auth.getSession();
      applySession(data.session);

      if (!authSubBound) {
        authSubBound = true;
        supabase.auth.onAuthStateChange((_event, nextSession) => {
          applySession(nextSession);
        });
      }
    } catch (err) {
      console.warn('Supabase Auth 初始化跳过:', err);
    } finally {
      isLoading.value = false;
      initialized.value = true;
    }
  };

  const signInWithOAuthProvider = async (provider: 'github' | 'google') => {
    if (!isSupabaseConfigured) {
      ElMessage.warning('尚未配置 Supabase 项目信息');
      return;
    }
    const label = provider === 'google' ? 'Google' : 'GitHub';
    isLoading.value = true;
    try {
      const redirectTo = `${window.location.origin}${import.meta.env.BASE_URL}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          ...(provider === 'google' ? { queryParams: { prompt: 'select_account' } } : {}),
        },
      });
      if (error) throw error;
    } catch (err: any) {
      ElMessage.error(`${label} 登录失败：${err?.message || `请确认 Supabase ${label} OAuth 已启用`}`);
    } finally {
      isLoading.value = false;
    }
  };

  const signInWithGitHub = () => signInWithOAuthProvider('github');
  const signInWithGoogle = () => signInWithOAuthProvider('google');

  const signOut = async () => {
    isLoading.value = true;
    try {
      await supabase.auth.signOut();
      applySession(null);
      ElMessage.success('已退出登录（本地数据仍保留）');
    } catch (err: any) {
      ElMessage.error(`退出失败：${err?.message || '未知错误'}`);
    } finally {
      isLoading.value = false;
    }
  };

  return {
    session,
    user,
    isLoading,
    isSyncing,
    lastSyncedAt,
    syncError,
    initialized,
    isAuthenticated,
    displayName,
    avatarUrl,
    providerLabel,
    init,
    syncNow,
    signInWithGitHub,
    signInWithGoogle,
    signOut,
  };
});
