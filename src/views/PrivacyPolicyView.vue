<template>
  <div class="w-full min-h-full bg-white text-slate-800">
    <article class="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div class="mb-8">
        <router-link
          to="/"
          class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors"
        >
          <span aria-hidden="true">←</span>
          <span>返回首页</span>
        </router-link>

        <h1 class="mt-5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          MagicForge 隐私政策
        </h1>
        <p class="mt-2 text-sm text-slate-500">
          Privacy Policy · 最后更新：2026 年 12 月 24 日
        </p>
      </div>

      <div class="space-y-8 text-[14.5px] leading-[1.8] text-slate-700">
        <section class="space-y-2.5">
          <h2 class="text-lg font-semibold text-slate-900">1. 适用范围（Overview）</h2>
          <p>
            本隐私政策适用于 <strong>MagicForge</strong> 多模态 AI 工作台（官方网址：
            <a
              href="https://nanchen042.github.io/magicforge/"
              class="text-blue-600 hover:underline break-all"
            >https://nanchen042.github.io/magicforge/</a>）。我们尊重并保护每一位用户的隐私权，本政策清晰说明我们在您使用登录、云端同步和本地 AI 功能时如何访问、使用、存储和保护相关数据。
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-semibold text-slate-900">2. 我们访问的账号数据（Google &amp; GitHub OAuth Data Accessed）</h2>
          <p>
            当您自愿选择通过 <strong>Google</strong> 或 <strong>GitHub</strong> 登录 MagicForge 时，我们仅请求最基础的非敏感身份权限（<code class="px-1.5 py-0.5 rounded bg-slate-100 text-[13px] font-mono text-slate-800">openid</code>、<code class="px-1.5 py-0.5 rounded bg-slate-100 text-[13px] font-mono text-slate-800">email</code>、<code class="px-1.5 py-0.5 rounded bg-slate-100 text-[13px] font-mono text-slate-800">profile</code>），读取以下基本信息：
          </p>
          <ul class="list-disc pl-5 space-y-1">
            <li>账户显示名称（Display Name）</li>
            <li>电子邮箱地址（Email Address）</li>
            <li>公开头像链接（Profile Avatar URL）</li>
            <li>由身份提供商生成的唯一账号标识（Account UID）</li>
          </ul>
          <p>
            我们<strong>不会</strong>请求访问您的 Gmail 邮件、Google Drive 云盘、Google 日历、通讯录、代码仓库内容或任何其他敏感权限。
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-semibold text-slate-900">3. 数据用途与云端同步（How We Use &amp; Sync Data）</h2>
          <p>
            上述账号信息仅用于通过 <strong>Supabase Auth</strong> 完成身份验证、在界面右上角展示您的头像与昵称，以及将您的工作区数据按账号隔离同步至受行级安全策略（RLS, Row Level Security）保护的数据库中，确保只有您本人可以读写以下数据表：
          </p>
          <ul class="list-disc pl-5 space-y-1">
            <li><code class="px-1.5 py-0.5 rounded bg-slate-100 text-[13px] font-mono text-slate-800">user_threads</code>：您主动创建的对话记录</li>
            <li><code class="px-1.5 py-0.5 rounded bg-slate-100 text-[13px] font-mono text-slate-800">user_canvases</code>：您的无限画布节点数据</li>
            <li><code class="px-1.5 py-0.5 rounded bg-slate-100 text-[13px] font-mono text-slate-800">user_assets</code>：您的媒体资产元数据</li>
            <li><code class="px-1.5 py-0.5 rounded bg-slate-100 text-[13px] font-mono text-slate-800">user_workflows</code>：您的工作流编排配置</li>
          </ul>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-semibold text-slate-900">4. 本地优先与 API 密钥安全（Local-First &amp; API Key Privacy）</h2>
          <p>
            MagicForge 采用本地优先架构。您在设置中填写的所有第三方 AI 服务 API 密钥（如 SiliconFlow、DeepSeek、OpenRouter、Tavily 等）<strong>仅保存在您当前浏览器的本地存储（localStorage）或本次会话内存中</strong>，绝不会上传至 MagicForge 或 Supabase 云端数据库。
          </p>
          <p>
            您使用本机 Ollama、LM Studio 或浏览器离线 WebGPU 模型产生的数据与推理过程均完全在您的设备本地完成，不经过我们的服务器。
          </p>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-semibold text-slate-900">5. 数据共享与 Google Limited Use 声明</h2>
          <p>
            我们<strong>不会</strong>出售、出租、交易您的个人信息或工作区数据，也不会将其用于广告投放、用户画像或训练第三方通用模型。
          </p>
          <div class="rounded-xl border border-slate-200/90 bg-slate-50/80 p-4 text-[13.5px] leading-relaxed text-slate-700 space-y-2">
            <p>
              <strong>中文声明：</strong>MagicForge 对从 Google API 获取的信息的使用及向其他应用的传输，将严格遵守
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                class="text-blue-600 hover:underline"
              >Google API 服务用户数据政策</a>，包括其中的「有限使用（Limited Use）」要求。
            </p>
            <p class="text-slate-600">
              <strong>Limited Use Disclosure:</strong> MagicForge’s use and transfer to any other app of information received from Google APIs will adhere to the
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                class="text-blue-600 hover:underline"
              >Google API Services User Data Policy</a>, including the Limited Use requirements.
            </p>
          </div>
        </section>

        <section class="space-y-2.5">
          <h2 class="text-lg font-semibold text-slate-900">6. 数据保留与删除（Data Retention &amp; Deletion）</h2>
          <p>您可以随时自主控制和管理您的数据：</p>
          <ul class="list-disc pl-5 space-y-1">
            <li>在界面右上角账号菜单中随时<strong>退出登录</strong>；</li>
            <li>在各功能页面直接删除不需要的对话、画布或工作流；</li>
            <li>通过清除浏览器缓存 / localStorage 移除本地保存的 API 密钥和离线数据；</li>
            <li>如需彻底删除您的云端账号及全部同步数据，请发送邮件至下方联系邮箱，我们将在收到请求后的 <strong>7 个工作日内</strong>完成全部删除。</li>
          </ul>
        </section>

        <section class="space-y-2.5 pt-2 border-t border-slate-200/80">
          <h2 class="text-lg font-semibold text-slate-900">7. 联系方式（Contact）</h2>
          <p>如您对本隐私政策或您的数据权利有任何疑问、建议或删除请求，请通过以下方式联系我们：</p>
          <ul class="list-disc pl-5 space-y-1">
            <li>电子邮箱：<a href="mailto:atlanticsouthernwind@gmail.com" class="text-blue-600 hover:underline">atlanticsouthernwind@gmail.com</a></li>
            <li>备用邮箱：<a href="mailto:1159063863@qq.com" class="text-blue-600 hover:underline">1159063863@qq.com</a></li>
            <li>开源仓库：<a href="https://github.com/NanChen042/magicforge" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline break-all">https://github.com/NanChen042/magicforge</a></li>
          </ul>
        </section>
      </div>
    </article>
  </div>
</template>
