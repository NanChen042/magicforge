import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
      meta: { title: '首页' }
    },
    {
      path: '/api-demo',
      name: 'api-demo',
      component: () => import('../views/ApiDemoView.vue'),
      meta: { title: 'API演示' }
    },
    {
      path: '/ai-image',
      name: 'ai-image',
      component: () => import('../views/AIImageView.vue'),
      meta: { title: 'AI图像生成' }
    },
    {
      path: '/workflow',
      name: 'workflow',
      component: () => import('../views/WorkflowView.vue'),
      meta: { title: '多模态工作流' }
    },
    {
      path: '/ai-audio',
      name: 'ai-audio',
      component: () => import('../views/AIAudioView.vue'),
      meta: { title: 'AI Audio' }
    },
    {
      path: '/game',
      name: 'game',
      component: () => import('../views/GameView.vue'),
      meta: { title: '游戏演示' }
    },
    {
      path: '/prompt-library',
      name: 'prompt-library',
      component: () => import('../views/PromptLibraryView.vue'),
      meta: { title: '提示库' }
    },
    {
      path: '/scenario',
      name: 'scenario',
      component: () => import('../views/ScenarioView.vue'),
      meta: { title: '第13号列车' }
    },
    {
      path: '/docs',
      name: 'docs',
      component: () => import('../views/DocsView.vue'),
      meta: { title: '帮助中心与使用指南' }
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('../views/PrivacyPolicyView.vue'),
      meta: { title: '隐私政策' }
    },

    // 捕获所有未匹配路由，重定向到首页
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ],
})

// 设置页面标题
router.beforeEach((to, from, next) => {
  const title = to.meta.title ? `${to.meta.title} - MagicForge` : 'MagicForge - 多模态智能工坊'
  document.title = title
  next()
})

export default router
