## Summary

1. **先修测量。** 当前 FPS 用游戏时间计算，慢动作和卡顿都会把数字抬高。按设备、画质、视角对比真实帧间隔，逐项守住 Low 零回退、High 最多 +10%。
2. **先让地图响应。** 开地图会同步构建两张网格。隔离测试中这一步合计中位数 48.4 ms。先显示地图，再按需建图，四种模式串行共用 A* 工作区可少占约 14.9 MiB。
3. **先查手机上的近景车。** 10 个车位最多对应 50 个批内实例。缺少 `WEBGL_multi_draw` 时，发布包会逐项提交。按设备实测后再决定是否合并车轮。
4. **减少空槽和重复生成。** 先把司机手臂实例连续写入有效槽位，保留实体编号。五种近景车的车身、车轮只需各造一次，尺寸、容量和入批都可复用。
5. **Low 也在准备 High 的阴影代理。** 先测延迟构建的收益，同时检查首次切档和高处投影。保留现有分区、阴影瓦片和单采样后处理。
6. **先拆依赖，再试新后端。** 优先提取纯寻路与桥面数据。Worker 只试导航，WebGPU、全量 ECS 和整城流式加载暂缓。
7. **评审范围。** R-001，`main@71035367`。已核对源码、测试、发布包并独立运行了导航模块。浏览器未能启动，以下不把历史数据或静态估算当成本次设备实测。

## 渲染与负载

### 怎样判断一次改动值不值得合并

**统一口径。** 后续实现分支用同一台设备、相同分辨率和相同画质比较改动前后。建议每个视角预热至画质、天气和人车数稳定，交替跑基线与候选各 3 轮，每轮采 300 个有效帧。记录每轮帧间隔 p50、p95，再取各轮中位数。每个视角分别算 `候选耗时 / 基线耗时 − 1`，建议两项均满足 Low ≤ 0%、High ≤ +10%。边界结果先复测，不能用其他视角的提升抵消，也不能靠降低分辨率达标。桌面键鼠和触屏真机各跑两档，另查横竖屏、切后台和恢复。软件渲染适合回归检查，不能代替手机验收。

| 复测场景 | 如何复现 | 主要观察 |
| --- | --- | --- |
| 老城早高峰、雨夜 | 新游戏起点，`debug.time(8)` 或 `debug.time(21)`，`env.setWeather('clear')` 或 `env.setWeather('rain')`。另加 `tests/herotest.py:13–24` 的五车队列 | 实例数、车灯、车轮、CPU、后处理 |
| 桥面和桥下 | `tests/bridgetest.py` 的行车路线，另在桥顶站定，`debug.shot([-390,14,58,-440,6,57])` | 两区同时可见、桥面高度、阴影、车船分层 |
| 公园与室内 | `tests/parktest.py` 的哨塔和码头，再测泉眼、普通室内及能看到城市的住宅 | 远景、植被、首次出现的材质、窗外第二次绘制、房间回收 |

用 `tests/common.py:9–23 boot(p, query='debug&perf')` 或打开 `?debug&perf`，也可按 P/F3。上表的 `debug`、`env` 均取自 `window.__neon`。测试可设 `env.speed=0` 固定钟点，镜头和玩家要一起定位，单独移动镜头会改变 LOD 却不会把人流带过来。每档用独立页面，在加载前设置 `neon-coast-gfx` 为 `low` 或 `high`，因为 `src/core/quality.js:9–13 texScale()` 和 `src/world/parkWorld.js:766` 的雾粒子数取决于启动状态。固定分辨率时设 `__neon.adaptive.enabled=false` 并调用 `__neon.adaptive.set(1)`，用 `debug.adaptive()` 核对，再开自适应补测。

**先修两个统计盲点。收益高（验收可信度），约 1 天，风险低。**

- `src/app/loop.js:31–38,183–192,212–232 frame()/SYSTEMS` 把截到 50 ms 且受慢动作缩放的 `dt` 交给 `src/ui/hud.js:125,167–184 createHud().update`。真实每帧 100 ms 时，正常速度下会显示约 20 FPS，实际只有 10。改用相邻 rAF 时间戳，暂停、恢复时重置采样窗口，别改变小地图刷新节奏。用 100 ms 间隔和半速各测一次，显示值应与外部计时一致。
- `src/app/perf.js:15–28 add/end` 做平滑，`frame` 还把 `raw` 限到 500 ms。测试页在同一 rAF 回调内复制 `__neon.perf.last`、`renderer.info.render` 和 `debug.gfx()`，另存未经截断的时间差。`draw` 是提交耗时，帧间隔还受刷新率和调度影响。`src/app/renderer.js:125–146 draw` 在 `light` 之后清零计数，环境贴图重建的绘制会漏掉。用 `envBuilds` 增量标记尖峰，分别统计重建帧和普通帧，保留总体 p95。HUD 读数早于当帧绘制，不能直接和当帧 CPU 峰值配对。

### 渲染成本

**1. Draw call 先按扩展能力分组。收益高（无扩展且近车多时），约 1–2 天，风险中。** `src/vehicles/heroCars.js:13,37–48,55–80,85–103 createHeroLayer/assign/place` 给每个槽分配一个车身和四个车轮。`src/vehicles/vehicles.js:168–186 createVehicles` 已开启批内逐物体剔除。`dist/index.html:4807` 的 `isBatchedMesh` 分支在没有 `WEBGL_multi_draw` 时循环调用 `render`。50 是满池的实例上限，实际提交数还取决于可见性、被替换的普通车和阴影。先记录 `renderer.extensions.has('WEBGL_multi_draw')`、`vehicles.heroStats().used` 和 P 的 calls。在同一镜头比较 0、5、10 辆，分别覆盖有无扩展的设备。若回退机型确实受提交限制，先试把同型车轮跨车实例化，保留转向、滚动、颜色与第一人称隐藏。扩展可用时保留现路径，防止拆批后反而增加调用。

**2. 三角面先减空槽，再试静态分块。收益中至高，约 2–3 天，风险中。** `src/actors/peds.js:15,81–121,180–188,836–869 createPeds/update` 为司机预留 110 个头和 440 段手臂，空位用零缩放隐藏。`src/vehicles/vehicles.js:110–115,732–746,782–799,846–849 update` 也按车队长度提交普通车和玻璃。零缩放仍占实例数。先只把有司机的手臂连续写入前 N 槽并设置 `arms.count`，同步搬运袖色、肤色等属性，保留 `c.idx`。验证时比 P 的 triangles、crowds、draw 和手臂槽数，测试上下车、换车型、第一人称与夜间空车。若 CPU 拷贝开销抵消收益就停止扩展。

桥上另测静态面数。`src/world/districts.js:27–40 update` 以 230/250 m 乘视距系数切换整区，`src/world/city.js:372–416 buildCity` 和 `src/world/keyCity.js:597–602 buildKey` 仍有整区合并网格。T-003 交接记录中桥景为 Low 770k、High 857k 面，T-004 的街景为 617k、700k，均是历史值，不能跨视角相减。先给一组窗户做保守分块，保留 `aSeed`，对着街道、背向街道和俯瞰各测一次。若面数降而 calls、帧时上升，保留原合批。**收益中，约 2 天，风险中**，尤其注意住宅窗外视角。

**3. 阴影先省 Low 启动开销。收益中，约 1–2 天，风险中。** `src/main.js:358 boot` 无条件调用 `gpu.tagScene`。`src/world/shadows.js:31–59,106–140 tileProxies/tagScene` 在 Low 也会消耗 `statics` 队列、按 48 m 分桶、建索引和实例代理。`update:142–170` 虽然会提前返回，准备工作已做完。把材质标记与代理创建分开，Low 保留待处理队列，第一次启用 High 时只构建一次，兼顾先选 High 再注册场景的顺序。比较冷启动、首次切档最长帧、连续切换五次后的代理数及 `debug.gfx().shadowMaps` 增量。Low 应为零，High 白天增长，入夜或进屋淡出后停止。别只看面板几何体数，未上传的数组也占内存。

另有一处高差风险。`refreshInstances:78–99` 用 `dy = _p.y`，而 `update:157–166` 只传入中心 x/z，`src/app/renderer.js:153–165 light` 的中心高度可随桥顶和屋顶改变。先在高处把代理名单与完整光空间测试对照，若发现漏投，再传入中心 y，并把高度变化计入静态刷新条件。**收益低（画面正确性），约半天，风险低**。对照平地、9.5 m 桥顶和高层屋顶的晨昏阴影，检查 P 的 lighting 和 triangles。

**4. 后处理先测弱光晕时能否少画两遍。收益中（High），约 1 天，风险中。** `src/app/renderer.js:53,125–146 createRenderer/draw` 已关闭离屏 MSAA。`src/world/post.js:55–80,120–143,156–178 createPost/ensure/end` 用半宽高提亮、四分之一宽高横向模糊，最后合成纵向模糊、FXAA 和色调映射。在 night、glare 都为 0–1 时，gain 最小为 0.015，仍高于 0.004 的分支阈值。用实验开关只跳过前两遍并令合成增益为零，保留最终输出。对比正午、日落、雨夜、住宅窗景的 P 帧时、calls 与高光边缘。`bloomPasses` 在每次 `end` 只加一，不能当作实际 pass 数。只有在几乎看不出变化且帧时改善时才调整弱光晕阈值，避免亮度突跳。

**5. 分开统计材质和着色器程序。收益中（首次出现时），约 1 天，风险低。** 在该提交 127 个 `src/**/*.js`（含入口）中，去掉注释后按 `new THREE.*Material(` 统计到 155 处构造表达式，其中 49 处为 `ShaderMaterial`，另有 21 处 `onBeforeCompile` 赋值。工厂可多次调用，材质也会共享程序。`src/actors/blocky.js:288–322 blockyMaterial` 已按特性区分缓存键。`src/world/sky.js:267–279 createOcean/hole` 首次到泉眼才创建带 `SPRING_HOLE` 的材质。先用测试页遍历 `__neon.scene`，按材质 UUID 去重，另记 `renderer.info.programs?.length` 和首次进入时的最长帧。场景遍历不含独立后处理场景。仅当进泉眼稳定卡顿时才择时预热该变体，保留普通海面的快速路径。往返泉眼、室内、室外并切档，确认程序数趋稳且头发、海面和车漆无误。

### 每帧 CPU、内存与启动

**6. 交通先复用路线，保留现有降频。收益中，约 1 天，风险低。** `src/actors/traffic.js:23–35,103–110,206–217,224–250,290–293 setPath/chooseExit/step/density` 已把远车错开到每三帧一次。过路口仍会调用 `src/world/roads.js:73–82 connector` 新建 9 个点，再算累计长度。按有向入口边和出口边缓存只读折线、累计长度和总长，车辆各自保留进度。不要缓存选路结果，避免所有车走同一条路。测早晚高峰的 `perf.last.vehicles`、分配次数、路口等待及过桥高度。`tests/bridgetest.py:34–35` 即使没有车经过也可能通过，应额外断言至少观察到一辆 AI 车。

**7. 行人先减无效写入。收益中，约 1 天，风险中。** `src/actors/peds.js:335–347,632–636,836–869 nearCars/despawn/update` 已用邻域查询，90 m 外每四帧更新，但仍逐车重写空司机位，并把八组矩阵全部标脏。对保留固定槽的部件，只有从占用变为空时才清零，只有发生写入才上传。清空时必须覆盖最后一个实例离开的情况。比较 P 的 crowds、活跃行人数和矩阵上传量，另测下雨收伞、海滩换班和玩家上下车。`src/app/loop.js:84–115` 把多套系统合在 vehicles 和 crowds 内，先用测试页分别计时 `traffic.update`、`vehicles.update`、`peds.update`，避免把动物或船只的耗时算给行人。

**8. 碰撞优先缩小静态候选集。收益中，约 2 天，风险高。** `src/vehicles/vehicles.js:345–369,439–442,573–609,707–711 hitSolids/updateCar/collidePairs` 已跳过轨道车和静止车的部分物理计算，但每个进入 `hitSolids` 的车体圆都遍历全部建筑盒。单独运行 `makeLayout()` 得到 143 个盒，三圆车一次最多走 429 次循环。复用 `src/core/util.js:113–131,180–195 solidGrid/pushOutSolids` 的有序候选遍历，保留高度过滤、法线、反弹和每次推出后重新查询。`src/world/props.js:49 collide` 已处理街具，保持独立。

车车检测的双循环上限为 n(n−1)/2，已有高度、轨道和半径早退。先计数再决定是否换网格。`src/app/loop.js:63–70` 建的网格早于车辆移动，直接用它会漏掉跨格车辆。若实测值得做，在移动后建专用索引，按原顺序去重，处理解碰撞引起的再次跨格。用固定输入比较候选数、接触对、最终位置和速度，覆盖墙角、长车、桥上桥下及连续挤压，重跑桥梁和公园脚本。仅减少循环次数不足以通过，P 的 vehicles 也要改善。

**9. 导航卡顿主要看第一次打开地图。收益高，约 2–3 天，风险中。** `src/ui/bigmap.js:391–401 open_` 暂停后同步调用 `src/game/gps.js:209–211 warm` 建车行、步行两张网格。`src/game/gps.js:59–68,101–137 calc/update` 平时只查当前线段附近，换模式、移动目标和偏航才会触发相应重算。`src/game/nav.js:46–103,131–169,203–223 makeGrid/navGrid/astar/route` 按模式缓存网格。先画地图，再按当前模式准备数据，用分片或 Worker 避免下一帧又长时间阻塞。

下表来自 7 个全新 Node 24.24.0 进程。加载原模块，以空的颜色和向量类满足未使用的渲染依赖，未调用几何合并。每轮执行 `makeLayout()`，先读 `PARK_GRID.bed`，再按表序执行 `navGrid` 和一次 `route`。时间是各自的中位数，路径时间不含建图。坐标为 (x,z)，四条路径均成功且没有离网尾段。结果用于区分建图与查路的量级，手机延迟仍待实测。

| 模式与起终点 | 网格 | 数组字节 | 建图 ms | 建好后查路 ms |
| --- | ---: | ---: | ---: | ---: |
| drive (−310,57) → (−470,57) | 466 × 184 | 3,429,760 | 23.6 | 1.1 |
| walk (−309,45) → (−471,45) | 696 × 354 | 9,855,360 | 22.1 | 4.5 |
| boat (−390,80) → (−390,20) | 530 × 380 | 8,056,000 | 44.4 | 0.4 |
| air (−830,368) → (−840,440) | 530 × 380 | 8,056,000 | 28.7 | 0.1 |

每轮先相加再取中位数，前两张网格合计 48.4 ms。四张常驻数组合计 29,397,120 B，约 28.0 MiB。每格 `cost/comp` 用 8 B，其余搜索数组用 32 B。串行搜索可按最大网格共用后者，约节省 14.9 MiB。共享后要用全局查询序号，防止不同模式的 `seen/closed` 标记撞号，并处理溢出。若并发则每个执行线程独占工作区。

**验证。** 暂停分支跳过常规面板计时（`src/app/loop.js:215`），用 `tests/common.py` 的页面量 M 键或触屏点按到地图首次绘制、首次显示路线的墙钟时间。新页面分别调用 `__neon.gps.test(mode,sx,sz,ex,ez)` 两次，核对 `ok/line/tail/road/wet/ms`，另测不可达终点和跨模式交替。最后再读 `gps.gridMs()`，它本身会建齐四张网格。

**10. 内存与 GC 要分清短命对象和常驻资源。**

- **每帧分配。收益低至中，约 1 天，风险低。** `src/vehicles/vehicles.js:241–244,641,711 headlamps/all/update` 每帧筛出车辆数组，有多盏候选灯时还会复制排序。`src/vehicles/heroCars.js:55–73 assign` 即使槽位全满也会收集、排序候选。先用碰撞专属暂存数组、可复用灯光索引和满池早退，别让 `all()` 的其他调用者共享可变结果。`src/core/util.js:198–216 createGrid.clear` 每次清空所有历史格，可仅记录上帧用过的格。用 P 和浏览器分配时间线比较雨夜十分钟跨区行驶前后的 GC 停顿、grid 和 vehicles p95，检查最近灯光的顺序。
- **显存与房间回收。收益中，约 1–2 天，风险中。** `src/app/renderer.js:61–71 fit` 和 `src/world/post.js:120–143 ensure/setMax` 按基础像素比例预留目标。以 1920×1080 缓冲为例，半浮点 RGBA 三张颜色附件约 20.8 MiB，未计深度和其他缓冲。动态降分辨率通常只缩小绘制区域。保留复用策略，低内存机型若持续触底再试带滞后的缩容。`src/game/places.js:59–101 room/disposeRoom` 已有三间房 LRU，淘汰时扫描全场景找共享资源。连续轮换四间房十轮并转屏，记录 P 的 geometries、textures、`debug.gfx().allocs` 和最慢进门帧。只有资源持续增长或淘汰明显卡顿才引入所有权清单，防止误释放共享贴图。

**11. 启动先消除重复建模。收益中至高，约 1–2 天，风险低。** `src/vehicles/vehicles.js:135–151,168–186 createVehicles` 和 `src/vehicles/heroCars.js:22–39 heroBody/heroWheel/heroLength/createHeroLayer` 分别为五种车算尺寸、预估顶点容量、注册几何。仅这三处就调用车身工厂 15 次、车轮工厂 10 次，另有长度计算和 `heroWhole`。每次启动建立一份临时几何表，入批后释放多余引用。合成固定车轮时只平移副本，不能移动模板。跑 `tests/herotest.py --shot`，核对车身长度、五种配色、车轮轴心和远近切换，记录生成次数与耗时。

`src/main.js:83–117,157,331,358–374,396–397 progress/boot` 有 11 次 `pause(20)`，合计请求等待 220 ms（`src/core/util.js:81`），期间浏览器也能绘制进度条。分开计时布局、建模、代理、编译、首绘和开始按钮可用时间。优先合并相邻短阶段的等待，保留长阶段间的绘制机会。**收益中，约半天，风险低。** 在 `tests/common.py:16–19` 的自动点击之前采样，多次冷启动后再测首次过桥、进公园、入水的最大帧时，避免把预热成本推给玩家。

**12. 包体积以发布文件为准。收益低（直接减包），约半天，风险低。** 该提交 `dist/index.html` 为 **2,667,779 B**，本地 gzip 级别 9 为 970,855 B，Brotli 质量 9 为 881,431 B，实际传输量另看网络面板。`README.md:781–799` 的 1.67 MB 已过时，`src/ui/hud.js:120–122 togglePerf` 读的是 DOM 字符数。`build.mjs:15–48 emit/kitsPlugin` 与 `src/world/kits.js:7–41 load/kitGeometry` 表明有内嵌二进制模型，压缩预算要把它和程序化模型代码分开。沿用构建输出的引擎、模型、游戏代码和模板四项，逐次看增量。比较默认构建与 `--debug-api=off` 的实际字节差。`query` 只控制安装条件，测试需 `on` 或 `query`。验收时打开单个 HTML，检查离线可玩、无额外必需请求，功能分支不提交产物。

## 架构创新

按建议投入顺序排列。每项先做可撤销的小实验，只有在目标设备上看见收益才扩大范围。

### 1. 模块边界与依赖方向 · 现在做

**好处。** 让布局数据和模拟能在没有渲染器的环境里独立测试。`src/game/nav.js:15–18` 经 `src/world/causewaySpan.js:10` 引入 `src/world/bridgeModels.js:28–29`，再连到车辆造型。`src/app/renderer.js:19,133` 为了一个室内高度常量 `OY` 引入整个室内构建模块。打包器能消掉部分代码，但单测和迁移仍要面对这组依赖。

**代价与风险。** 需要整理导出和初始化顺序。桥下标记航道和桥墩实际净空的边界不同，不能在抽取常量时合并。**第一步**是把 `SPAN/deckHeight/deckSlope` 提为无渲染依赖的单一数据源，原模型模块保留转导出，纯数据调用方直接引用新模块，验证两端、坡顶、斜率和船道。接着将 `OY` 放入坐标模块或由入口注入。目标依赖方向为应用层组装模拟、渲染和界面，三者读取世界数据，世界数据不引用造型或 DOM。存档只收稳定的业务字段。

### 2. Web Worker 与 OffscreenCanvas · 优先把建图移出主线程

**好处。** 地图能先响应输入，首条路线计算期间仍可缩放和平移。**代价与风险。** `nav.js` 会读取地形、水深和 `L.solids`，直接复制整个 `game` 或为每次查询复制网格都太贵。异步结果还可能覆盖新目标或清除后的路线。

**第一步**是在测试页用内嵌 Blob Worker 只构建 drive 网格，传入道路矩形、连接段及桥区边界，逐格对照原版 `cost/comp`，记录创建、通信、建图和端到端用时。通过后让同一线程持有网格并串行查路，用布局版本、模式和请求序号拒收旧结果。初始化失败、离线打开或超时都回到原路径。保留单文件且无需共享内存。`src/app/renderer.js:41–88` 与 `src/main.js:376–394` 还负责视口、上下文、暂停和音频，先保留主线程绘制。只有纯贴图绘制成为启动瓶颈时才单试 OffscreenCanvas，先比一张地面贴图的像素和生成加传输时间。

### 3. 确定性模拟 · 先让回归可复现

**好处。** 车辆穿桥、路口排队和槽位切换能用相同输入复查。`src/core/util.js:16 rng` 已有种子生成器，但 `src/actors/traffic.js:40,52–53,107`、`src/vehicles/vehicles.js:599–600` 仍取全局随机数，远处更新还依赖帧序。**代价与风险。** 固定步长可能改变操控手感，后台恢复时补算太多会再次卡顿。音乐和节奏判定依赖真实时间。

**第一步**是只在测试中给一段过桥车流固定种子、输入、时钟与 1/60 秒步长，连续两次逐步对比量化位置、车道和高度，输出首个分歧。再拆分交通与装饰随机流，按模拟步编号调度远车。上线前验证慢动作、暂停、键鼠和触屏，限制追帧，保留 `src/app/loop.js:35–38` 的独立音乐时钟。回放数据留在测试内。

### 4. 数据导向存储与 ECS · 先改渲染数据

**好处。** 用连续数组维护活跃槽能减少无效上传，实体仍可被任务和调试工具稳定引用。**代价与风险。** `src/vehicles/vehicles.js:277–309 addCar/setType` 的 `idx`、`bi`、`ki` 属于不同索引空间，`src/actors/peds.js:849–866` 又按车号找司机。搬动实体会让肤色、司机和车辆对不上。

**第一步**是只给手臂维护 `slot → car.idx` 和连续矩阵，保留原车对象，测每帧有效实例数、上传字节和 CPU。有效后再处理车灯候选等热数据。只有多个系统反复扫描同一批字段并占主要帧时，才考虑将位置、速度、标志分列存放。当前无需全量 ECS。

### 5. 世界分块流式加载 · 先按需生成装饰

**好处。** `src/main.js:101–115 boot` 在开局就构建全部区域，`src/world/districts.js:27–40` 只切可见性。延后纯视觉细节能缩短冷启动，单文件内按需计算也能离线使用。**代价与风险。** 高速飞行、读档传送和住宅窗景可能先看到空地，拆块还会增加调用，影响阴影代理与资源释放。

**第一步**是仿照 `src/world/parkWorld.js:646–655 phase2`，选一组不注册碰撞的远景装饰，按距离预建、滞后卸载，预算不足时继续画低模。布局、地表、道路、碰撞、导航和小地图始终可用。测试快速跨桥、转身、远处读档、反复往返十次，核对首见最长帧与常驻内存。切勿把泉眼水面开孔和泉水实体拆成异步可见的两步。

### 6. 程序化模型结果缓存 · 先内存，后 IndexedDB

**好处。** 启动期共用几何能惠及首次访问。持久化可进一步节省重复生成时间。**代价与风险。** 读库、反序列化、复制和重新上传都要时间，本地打开、隐私模式、配额和旧版本可能使缓存不可用。

**第一步**是完成近景车内存复用再测。若仍有昂贵的纯几何生成器，选一种静态模型，按生成器版本、参数、种子、画质和属性布局存 TypedArray，校验长度和内容。命中、空库、旧版本、损坏、拒绝访问各跑一次，比较读回到首绘与直接生成的总时间。失败即重建，限制容量，缓存和存档分库管理，不缓存材质、GPU 句柄或可变世界状态。热启动无收益就停在内存方案。

### 7. GPU 驱动的实例化与剔除 · 先建立 CPU 对照

**好处。** 大片植被如果受矩阵筛选和上传限制，GPU 可直接生成可见索引。`src/world/parkWorld.js:666,728–761 plantLod` 已用 32 m 分块、方向余量和移动触发，`src/world/streettrees.js:161–175 lod` 也已压紧实例。**代价与风险。** 新增计算通道、缓冲和同步。主相机看不到的树仍可能投影。小批次的调度开销可能更高。

**第一步**是对一类植被记录候选数、`debug.parkWorld().plantsDrawn`、上传字节和 P 的 culling。先测 CPU 只上传有效范围。若这部分仍是瓶颈，再在实验后端做计算剔除和间接绘制，逐视角与 CPU 名单离线比对，运行时不逐帧读回。阴影相机单独判断，WebGL 保留原方案。

### 8. WebGPU + TSL · 暂缓主线切换

**好处。** 可为计算剔除和跨后端材质表达做准备。**代价与风险。** `src/vehicles/vehicles.js:142–166` 依赖批绘制编号、凹陷纹理和着色器替换，`src/world/lamplight.js:38 lampPatch`、`src/world/post.js:93 createPost` 也绑定当前渲染路径。双后端会增加单文件体积、首编译和两档回归成本。

**第一步**是用独立实验构建只重写 `src/world/city.js:379–416` 的窗户材质，复用相同 seed、雾和昼夜参数，比日夜画面、HTML 增量、冷启动与帧时。再挑带实例颜色和阴影的物体，最后才试后处理。默认继续使用现有 `WebGLRenderer`，适配器不可用、初始化失败或设备丢失时可重建原路径，必要时重新创建画布并恢复输入。至少通过桌面、触屏、离线和双档预算再讨论随主包发布。

## 路线图

建议先合 T-008。T-009、T-010、T-011、T-012 可以分开做，T-013 等 T-010 释放 `vehicles.js`。T-014 与 T-005 约定桥面接口后再做，避免影响桥梁布局，T-015 仅在 T-009 之后且首次查路仍卡顿时启动。T-016 独立验证，T-017 在 T-013 之后用来加强回归。按 `docs/COLLAB.md` 第 4 节，T-008 独占 `loop.js` 与 `hud.js`，其他任务不动这些文件。T-006 目前列了整个 `tests/`，Lead 应先把它细分到原计划的四类脚本，再认领下面列出的新测试文件。T-007 保留公园文件。

下表按五列列出建议。现有 BOARD 用七列，Lead 录入时可将任务、执行者、涉及文件、完成标准分别放入 Task、Owner agent、Files claimed、Notes，Status 填 `todo`，Branch 待认领。表后附可直接粘贴的七列版本，均为提案。

| ID | 任务 | 建议执行者 | 涉及文件 | 完成标准 |
| --- | --- | --- | --- | --- |
| T-008 | 修正 FPS 并建立固定视角基线 | claude | `src/app/loop.js`、`src/ui/hud.js`、`tests/viewperf.py`（新） | 100 ms 帧间隔显示约 10 FPS，半速不变。输出两档各视角的 p50/p95、calls、面数、JS、DPR、扩展与环境重建标记，超预算或页面报错时返回非零 |
| T-009 | 地图先绘制，按需建图并复用搜索数组 | codex | `src/ui/bigmap.js`、`src/game/gps.js`、`src/game/nav.js`、`tests/navtest.py`（新） | 地图首绘不等待两张网格。四模式轮换路径和尾段一致，四张网格及单个工作区的数组合计 ≤ 13.2 MiB，报告首条路线延迟 |
| T-010 | 复用近景车模板并核对批绘制回退 | gemini | `src/vehicles/heroCars.js`、`src/vehicles/vehicles.js`、`src/vehicles/types.js`、`tests/heroalloc.py`（新） | 各型车身与车轮模板各生成一次，固定轮使用副本。原五车测试通过，补测满池和第一人称，按扩展能力报告 calls 和启动差值 |
| T-011 | 只提交有司机的手臂实例 | codex | `src/actors/peds.js`、`tests/driverslots.py`（新） | 实例数等于需显示的司机数乘四，空车无残影，固定车号与配色不变。低密度画面面数下降且 crowds 不回退 |
| T-012 | 延后阴影代理构建，校验高处投影 | gemini | `src/world/shadows.js`、`tests/shadowviews.py`（新） | Low 冷启无代理构建，首次 High 有且仅有一套，切档五次不增殖。桥顶及屋顶无漏影，记录切档尖峰 |
| T-013 | 车辆碰撞复用静态盒索引 | codex | `src/core/util.js`、`src/vehicles/vehicles.js`、`tests/solidpairs.py`（新） | 和全扫版逐步对照墙角、长车、跨格及桥面接触，位置速度与回调次序一致，候选数减少，桥梁、公园检查通过 |
| T-014 | 分离桥面数学和造型依赖 | claude | `src/world/spanProfile.js`（新）、`src/world/bridgeModels.js`、`src/world/causewaySpan.js`、`tests/spanprofile.mjs`（新） | 纯模块无 DOM 或渲染依赖，原导出兼容，两端 0 m、冠顶 9.5 m、坡度与航道边界不变，实测至少一辆 AI 车过桥 |
| T-015 | 比较内嵌 Worker 与主线程建图 | codex | `tools/nav-worker-lab.mjs`、`tools/nav-worker-entry.js`（均新） | 实验输出单 HTML，drive 网格逐格相同，统计通信和首路线总延迟。取消、乱序和初始化失败可恢复，无收益不接主线 |
| T-016 | 测试弱光晕下跳过两遍绘制 | gemini | `src/world/post.js`、`tests/postviews.py`（新） | 实验场景少两次提交，保留 FXAA 与色调映射，日落和住宅无亮度突跳。无稳定收益则保留原阈值 |
| T-017 | 建立固定步长车流回放 | claude | `src/actors/traffic.js`、`tests/trafficreplay.mjs`（新） | 隔离路段使用固定随机源和输入，两轮车道、位置、高度序列一致，失败打印首个分歧步。正常游戏时钟及存档不变 |

<details>
<summary>供 Lead 直接粘贴到 BOARD.md 的七列任务行</summary>

```markdown
| T-008 | 修正 FPS 并建立固定视角基线 | claude | todo | — | `src/app/loop.js`、`src/ui/hud.js`、`tests/viewperf.py`（新） | 100 ms 帧间隔显示约 10 FPS，半速不变。输出两档各视角的 p50/p95、calls、面数、JS、DPR、扩展与环境重建标记，超预算或页面报错时返回非零 |
| T-009 | 地图先绘制，按需建图并复用搜索数组 | codex | todo | — | `src/ui/bigmap.js`、`src/game/gps.js`、`src/game/nav.js`、`tests/navtest.py`（新） | 地图首绘不等待两张网格。四模式轮换路径和尾段一致，四张网格及单个工作区的数组合计 ≤ 13.2 MiB，报告首条路线延迟 |
| T-010 | 复用近景车模板并核对批绘制回退 | gemini | todo | — | `src/vehicles/heroCars.js`、`src/vehicles/vehicles.js`、`src/vehicles/types.js`、`tests/heroalloc.py`（新） | 各型车身与车轮模板各生成一次，固定轮使用副本。原五车测试通过，补测满池和第一人称，按扩展能力报告 calls 和启动差值 |
| T-011 | 只提交有司机的手臂实例 | codex | todo | — | `src/actors/peds.js`、`tests/driverslots.py`（新） | 实例数等于需显示的司机数乘四，空车无残影，固定车号与配色不变。低密度画面面数下降且 crowds 不回退 |
| T-012 | 延后阴影代理构建，校验高处投影 | gemini | todo | — | `src/world/shadows.js`、`tests/shadowviews.py`（新） | Low 冷启无代理构建，首次 High 有且仅有一套，切档五次不增殖。桥顶及屋顶无漏影，记录切档尖峰 |
| T-013 | 车辆碰撞复用静态盒索引 | codex | todo | — | `src/core/util.js`、`src/vehicles/vehicles.js`、`tests/solidpairs.py`（新） | 和全扫版逐步对照墙角、长车、跨格及桥面接触，位置速度与回调次序一致，候选数减少，桥梁、公园检查通过 |
| T-014 | 分离桥面数学和造型依赖 | claude | todo | — | `src/world/spanProfile.js`（新）、`src/world/bridgeModels.js`、`src/world/causewaySpan.js`、`tests/spanprofile.mjs`（新） | 纯模块无 DOM 或渲染依赖，原导出兼容，两端 0 m、冠顶 9.5 m、坡度与航道边界不变，实测至少一辆 AI 车过桥 |
| T-015 | 比较内嵌 Worker 与主线程建图 | codex | todo | — | `tools/nav-worker-lab.mjs`、`tools/nav-worker-entry.js`（均新） | 实验输出单 HTML，drive 网格逐格相同，统计通信和首路线总延迟。取消、乱序和初始化失败可恢复，无收益不接主线 |
| T-016 | 测试弱光晕下跳过两遍绘制 | gemini | todo | — | `src/world/post.js`、`tests/postviews.py`（新） | 实验场景少两次提交，保留 FXAA 与色调映射，日落和住宅无亮度突跳。无稳定收益则保留原阈值 |
| T-017 | 建立固定步长车流回放 | claude | todo | — | `src/actors/traffic.js`、`tests/trafficreplay.mjs`（新） | 隔离路段使用固定随机源和输入，两轮车道、位置、高度序列一致，失败打印首个分歧步。正常游戏时钟及存档不变 |
```

</details>

**共同验收。** 功能分支跑 `npm run build`，按涉及场景执行 `python3 tests/bridgetest.py`、`python3 tests/herotest.py`、`python3 tests/parktest.py`，检查每条断言和页面异常。现有脚本打印汇总，不能只看进程退出码。按 `tests/parktest.py:10–13,109–111` 确认 `debug.footprints().bad`、`debug.propsOnRoad()`、`debug.doorCheck()`、`debug.beachCheck()`、`debug.parkedCheck().bad` 都为 `[]`，另查 `debug.parkCheck()`。各任务交接附每个受影响视角的两档前后数据，保留单文件与双输入支持，由集成人员更新发布包。

所有建议只使用原创内容，不引入真实品牌，行人和动物始终不受伤，`src/game/events.js:21` 保持 `EVENTS_ON = false`。以上方案均无需修改存档。未来若必须改结构，按 `src/game/saves.js:31,133–164,357–365` 升版本并迁移，验证旧本地槽、旧导入码与继续游戏。本次只审阅，未重建发布包。尝试运行 `herotest.py` 时缺少浏览器可执行文件，三项浏览器回归及真机帧时均未验收。

## Lead's decisions

- Lead: claude · 2026-12-14 · read in full (summary and roadmap closely, the evidence where a decision rests on it).
- **Accepted, wave 1** (no shared files between them, so they run in parallel):
  - T-008 FPS fix + fixed-view baseline. Executor changed to **codex**: the lead does not build. Everything after it is measured with `tests/viewperf.py`.
  - T-009 map draws first, grids on demand. **codex**. The 48 ms hitch on opening the map is felt by players.
  - T-010 hero templates built once + a multi-draw fallback check. **antigravity** (as a builder, not a content author).
  - T-011 driver arms only for cars that have drivers. **codex**.
  - T-012 defer the shadow proxies on Low. **antigravity**.
- **Accepted, wave 2:**
  - T-013 collision via the static box index. **codex**, after T-010 (both edit `vehicles.js`).
  - T-016 skip the two bloom passes when the glow is weak. **antigravity**, after T-008, because it needs the baseline to prove the gain.
  - T-006 split into four scripts (smoke, beach, cheat, save). **codex**, after T-008.
- **Deferred:**
  - T-014 span profile split: low value until a Node-side test needs it.
  - T-015 nav Worker lab: only if T-009 still leaves the first route slow.
  - T-017 traffic replay: revisit when a flaky traffic bug shows up.
- **Not taken now:** WebGPU/TSL, full ECS and whole-world streaming, as the review itself recommends.
- **Rules for every task:** each handoff carries viewperf before/after numbers (Low ≤ 0 %, High ≤ +10 %) and the placement checks. The integrator rebuilds `dist/`.
