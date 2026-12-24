<template>
  <div class="w-full font-sans text-slate-800 space-y-3.5">
    <div class="flex flex-wrap items-center justify-between gap-2 px-0.5">
      <div class="flex items-center gap-2">
        <span class="text-xs font-semibold text-slate-700">精选风格模板</span>
        <span class="text-[11px] font-mono text-slate-400">{{ inspirationPresets.length }} 种风格</span>
      </div>
      <span class="hidden sm:inline text-xs text-slate-400">悬停预览参数 · 点击「载入」或直接「入画布」对比衍生</span>
      <span class="sm:hidden text-[11px] text-slate-400">点击「载入」或「入画布」</span>
    </div>

    <!-- 一行五个纯视觉瀑布流（移动端 2 列 -> 桌面 xl 5 列错落瀑布流） -->
    <div class="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-3">
      <div
        v-for="card in inspirationPresets"
        :key="card.title"
        @click="selectInspiration(card)"
        role="button"
        tabindex="0"
        @keydown.enter.prevent="selectInspiration(card)"
        class="group relative w-full break-inside-avoid mb-3 block text-left rounded-lg overflow-hidden border border-slate-200/80 bg-slate-100 shadow-[0_6px_18px_-14px_rgba(15,23,42,0.18)] hover:border-blue-400/85 hover:shadow-[0_14px_30px_-14px_rgba(37,99,235,0.22)] transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <div :class="['relative w-full overflow-hidden', card.aspectClass, card.gradient]">
          <img
            :src="card.image"
            :alt="card.title"
            class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            crossorigin="anonymous"
            loading="lazy"
            @error="(e: Event) => { const el = e.target as HTMLImageElement | null; if (el) el.style.display = 'none'; }"
          />

          <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-black/15 group-hover:from-slate-950/90 group-hover:via-slate-950/40 transition-colors duration-300 pointer-events-none" />

          <!-- 顶部风格类别与比例标签 -->
          <div class="absolute top-2 inset-x-2 z-10 flex items-center justify-between gap-1.5">
            <span class="text-[10px] font-medium text-white/95 px-1.5 py-0.5 rounded-md bg-black/40 backdrop-blur-md border border-white/15 truncate">
              {{ card.styleLabel }}
            </span>
            <span class="text-[10px] font-mono tabular-nums text-white/90 px-1.5 py-0.5 rounded-md bg-black/40 backdrop-blur-md border border-white/15 shrink-0">
              {{ card.ratio }}
            </span>
          </div>

          <!-- 底部常态仅标题 + 悬停展开简介与双动作 -->
          <div class="absolute inset-x-0 bottom-0 z-10 p-3 text-white">
            <div class="text-xs sm:text-[13px] font-semibold tracking-tight text-white drop-shadow-xs truncate">
              {{ card.title }}
            </div>

            <div class="grid grid-rows-[1fr] sm:grid-rows-[0fr] sm:group-hover:grid-rows-[1fr] transition-[grid-template-rows] duration-250 ease-out">
              <div class="overflow-hidden">
                <p class="pt-1 text-[11px] text-white/80 leading-relaxed line-clamp-2">
                  {{ card.desc }}
                </p>
                <div class="pt-2 flex items-center justify-between gap-1.5">
                  <span class="text-[10px] font-mono tabular-nums text-white/65">
                    CFG {{ card.cfg }}
                  </span>
                  <div class="flex items-center gap-1">
                    <button
                      type="button"
                      @click.stop="pinInspiration(card)"
                      class="px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/20 text-white text-[10px] font-medium backdrop-blur-md transition-colors cursor-pointer"
                      title="将该模板作为参考底图放入无限画布"
                    >
                      入画布
                    </button>
                    <span class="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-medium shadow-sm">
                      载入 →
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface InspirationPreset {
  type: string;
  title: string;
  styleLabel: string;
  aspectClass: string;
  desc: string;
  prompt: string;
  negative: string;
  gradient: string;
  image: string;
  ratio: string;
  cfg: number;
  steps: number;
}

const emit = defineEmits<{
  applyInspiration: [prompt: string, negative?: string, cfg?: number, steps?: number];
  pinToCanvas: [card: InspirationPreset];
}>();

const inspirationPresets: InspirationPreset[] = [
  {
    type: "cyberpunk",
    title: "赛博东方霓虹夜市",
    styleLabel: "赛博光影",
    aspectClass: "aspect-[3/4]",
    desc: "未来科技都市雨夜，全息广告与湿润路面反射，电影级景深与光影。",
    prompt: "A futuristic cyberpunk oriental night market, neon reflections on wet asphalt, holographic dragons, volumetric fog, cinematic lighting, 8k resolution, Unreal Engine 5 render",
    negative: "blurry, low quality, distorted, extra limbs",
    gradient: "bg-gradient-to-br from-indigo-950 via-purple-950 to-pink-900",
    image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800&auto=format&fit=crop",
    ratio: "3:4",
    cfg: 7.5,
    steps: 30,
  },
  {
    type: "anime",
    title: "新海诚风光晕云海",
    styleLabel: "日系动画",
    aspectClass: "aspect-[16/10]",
    desc: "温暖灿烂的黄昏光晕，积雨云与星海倒影，唯美动画美学。",
    prompt: "Makoto Shinkai style, breathtaking cumulonimbus clouds, warm golden hour sunlight, railway crossing, cinematic anime aesthetic, ultra-detailed masterpiece",
    negative: "ugly, deformed, photorealistic, noise",
    gradient: "bg-gradient-to-br from-sky-600 via-blue-600 to-amber-500",
    image: "https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800&auto=format&fit=crop",
    ratio: "16:9",
    cfg: 8.0,
    steps: 28,
  },
  {
    type: "ink",
    title: "写意新国风水墨",
    styleLabel: "东方水墨",
    aspectClass: "aspect-[4/5]",
    desc: "极简写意山水，浓淡干湿水墨交融，晨雾弥漫，留白意境深远。",
    prompt: "Traditional Chinese ink wash painting, ethereal mountain landscape in morning mist, minimalist aesthetic, poetic atmosphere, elegant brush strokes, Xuan paper texture",
    negative: "western style, oil painting, 3d, saturated colors",
    gradient: "bg-gradient-to-br from-stone-900 via-neutral-800 to-zinc-700",
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=800&auto=format&fit=crop",
    ratio: "4:5",
    cfg: 6.5,
    steps: 35,
  },
  {
    type: "film",
    title: "胶片逆光微距生态",
    styleLabel: "胶片摄影",
    aspectClass: "aspect-square",
    desc: "35mm 胶片真实颗粒感，林间逆光透射与自然浅景深。",
    prompt: "Close-up macro photography, delicate dew drops on wild flora, natural soft bokeh, 35mm film grain, Hasselblad medium format camera quality, authentic colors",
    negative: "digital noise, artificial, plastic look",
    gradient: "bg-gradient-to-br from-emerald-950 via-teal-950 to-stone-950",
    image: "https://images.unsplash.com/photo-1518495973542-4542c06a5843?q=80&w=800&auto=format&fit=crop",
    ratio: "1:1",
    cfg: 7.0,
    steps: 25,
  },
  {
    type: "scifi",
    title: "超现实量子星环",
    styleLabel: "科幻空间",
    aspectClass: "aspect-[4/3]",
    desc: "近地轨道星海弧线与高精度数字几何架构，微光流转。",
    prompt: "Surreal colossal sci-fi station in low Earth orbit, glowing crystalline structures, epic cosmic sunrise horizon, hyper-detailed, 8k",
    negative: "lowres, messy, cartoon, overexposed",
    gradient: "bg-gradient-to-br from-slate-950 via-cyan-950 to-blue-950",
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800&auto=format&fit=crop",
    ratio: "4:3",
    cfg: 7.0,
    steps: 30,
  },
  {
    type: "architecture",
    title: "清水混凝土美术馆",
    styleLabel: "极简建筑",
    aspectClass: "aspect-[3/4]",
    desc: "几何光影切割极简室内空间，安藤忠雄风格静谧光墙。",
    prompt: "Minimalist architectural photography, Tadao Ando inspired concrete gallery, sharp sunlight rays slicing through geometric skylight, serene atmosphere, 8k",
    negative: "cluttered, people, blurry, oversaturated",
    gradient: "bg-gradient-to-br from-zinc-800 via-slate-800 to-neutral-900",
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=800&auto=format&fit=crop",
    ratio: "3:4",
    cfg: 7.0,
    steps: 28,
  },
  {
    type: "3d",
    title: "流体玻璃抽象雕塑",
    styleLabel: "3D 玻璃",
    aspectClass: "aspect-[4/5]",
    desc: "半透明磨砂玻璃与霓虹梯度折射，柔和影棚打光，Octane 渲染。",
    prompt: "Abstract frosted glass ribbon sculpture, smooth pastel gradient refraction, studio softbox lighting, Octane render, clean minimalist aesthetic, 8k",
    negative: "noisy, flat, pixelated, dark",
    gradient: "bg-gradient-to-br from-pink-600 via-rose-500 to-amber-400",
    image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop",
    ratio: "4:5",
    cfg: 7.5,
    steps: 30,
  },
  {
    type: "portrait",
    title: "电影感双色轮廓人像",
    styleLabel: "写实人像",
    aspectClass: "aspect-[3/4]",
    desc: "中画幅影棚人像布光，蓝橙撞色轮廓与细腻发丝细节。",
    prompt: "Cinematic editorial portrait photography, subtle teal and orange rim lighting, crisp eyes focus, shallow depth of field, Hasselblad 80mm f/1.9, photorealistic",
    negative: "plastic skin, uncanny, distorted face, extra fingers",
    gradient: "bg-gradient-to-br from-slate-900 via-blue-950 to-amber-900",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=800&auto=format&fit=crop",
    ratio: "3:4",
    cfg: 6.5,
    steps: 28,
  },
  {
    type: "clay",
    title: "等距治愈微缩工坊",
    styleLabel: "3D 微缩",
    aspectClass: "aspect-square",
    desc: "柔和黏土光泽与全局漫反射光照，治愈系等距微缩立体空间。",
    prompt: "Cute 3D isometric miniature studio room, soft clay texture, warm desk lamp glow, pastel palette, Blender Cycles render, highly detailed",
    negative: "photorealistic, dark horror, blurry",
    gradient: "bg-gradient-to-br from-blue-900 via-indigo-900 to-sky-800",
    image: "https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?q=80&w=800&auto=format&fit=crop",
    ratio: "1:1",
    cfg: 7.5,
    steps: 30,
  },
  {
    type: "product",
    title: "黑金工业风奢品静物",
    styleLabel: "商业摄影",
    aspectClass: "aspect-[4/3]",
    desc: "精密哑光金属与冷调轮廓高光，高级暗调商业棚拍质感。",
    prompt: "Luxury minimalist product photography, matte anodized titanium industrial device on dark basalt slab, crisp rim lighting, ultra-sharp commercial studio shot, 8k",
    negative: "clutter, cheap plastic, washed out, text watermark",
    gradient: "bg-gradient-to-br from-neutral-950 via-zinc-900 to-stone-800",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop",
    ratio: "4:3",
    cfg: 7.5,
    steps: 32,
  },
  {
    type: "dunhuang",
    title: "敦煌岩彩壁画神韵",
    styleLabel: "新中式岩彩",
    aspectClass: "aspect-[4/5]",
    desc: "青金石蓝与朱砂金箔矿物颜料质感，盛唐壁画飞天流云线条。",
    prompt: "Dunhuang mineral pigment mural art style, lapis lazuli blue and cinnabar gold leaf foil, flowing celestial ribbons, rich textured fresco canvas, masterpiece",
    negative: "modern 3d, neon cyberpunk, lowres, blurred",
    gradient: "bg-gradient-to-br from-amber-900 via-teal-900 to-stone-900",
    image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?q=80&w=800&auto=format&fit=crop",
    ratio: "4:5",
    cfg: 7.8,
    steps: 32,
  },
  {
    type: "vaporwave",
    title: "千禧复古蒸汽波落日",
    styleLabel: "复古未来",
    aspectClass: "aspect-[16/10]",
    desc: "洋红青蓝撞色网格地平线，80 年代模拟磁带复古科幻质感。",
    prompt: "Retro-futuristic synthwave horizon, glowing magenta sunset grid, chrome geometric monolith, analog VHS glow, nostalgic 1980s aesthetic, 8k",
    negative: "muddy colors, medieval, plain white background",
    gradient: "bg-gradient-to-br from-fuchsia-950 via-violet-900 to-cyan-900",
    image: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=800&auto=format&fit=crop",
    ratio: "16:9",
    cfg: 7.5,
    steps: 28,
  },
  {
    type: "watercolor",
    title: "手绘水彩绘本插画",
    styleLabel: "绘本插画",
    aspectClass: "aspect-square",
    desc: "棉浆水彩纸晕染笔触与温暖午后色温，轻盈童话绘本质感。",
    prompt: "Delicate watercolor book illustration on cold-pressed cotton paper, whimsical sunlit botanical conservatory, soft pastel washes, hand-drawn ink outlines",
    negative: "3d render, glossy plastic, heavy contrast, photograph",
    gradient: "bg-gradient-to-br from-amber-700 via-rose-800 to-teal-900",
    image: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=800&auto=format&fit=crop",
    ratio: "1:1",
    cfg: 7.0,
    steps: 26,
  },
  {
    type: "monochrome",
    title: "徕卡黑白雨夜街拍",
    styleLabel: "黑白纪实",
    aspectClass: "aspect-[3/4]",
    desc: "高反差银盐颗粒黑白影调，雨伞剪影与湿润街面光斑构图。",
    prompt: "Leica M Monochrom black and white street photography, rainy Tokyo crosswalk reflections, dramatic high-contrast chiaroscuro shadows, authentic silver halide grain",
    negative: "color, oversaturated, cartoon, smooth airbrushed",
    gradient: "bg-gradient-to-br from-zinc-950 via-neutral-800 to-stone-900",
    image: "https://images.unsplash.com/photo-1514565131-fce0801e5785?q=80&w=800&auto=format&fit=crop",
    ratio: "3:4",
    cfg: 6.5,
    steps: 28,
  },
  {
    type: "aurora",
    title: "极地冰川极光夜空",
    styleLabel: "自然奇观",
    aspectClass: "aspect-[16/10]",
    desc: "翠绿极光舞动在镜面黑沙滩与幽蓝冰川之上，长曝光星轨质感。",
    prompt: "Breathtaking emerald aurora borealis dancing over Icelandic black sand beach and translucent glacier ice, mirror reflection, long exposure astrophotography, 8k",
    negative: "daylight, urban buildings, blurry, low contrast",
    gradient: "bg-gradient-to-br from-emerald-950 via-slate-950 to-indigo-950",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?q=80&w=800&auto=format&fit=crop",
    ratio: "16:9",
    cfg: 7.2,
    steps: 30,
  },
];

const selectInspiration = (card: InspirationPreset) => {
  emit('applyInspiration', card.prompt, card.negative, card.cfg, card.steps);
};

const pinInspiration = (card: InspirationPreset) => {
  emit('pinToCanvas', card);
};
</script>
