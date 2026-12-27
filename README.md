# AI Product OS Studio

面向 AI 产品经理工作流的交互式产品工作台。将产品研究、需求分析、策略、MVP、技术架构、PRD、任务拆解与质量评审串联为可演示的交付流程。

## 在线体验

[打开交互式 Demo](https://zwwtt.github.io/AI-Product-OS-Studio/)

建议从工作台进入「电商选品分析助手」示例项目，查看工作流、交付文档和质量评审。也可以创建项目、运行本地模拟流程并导出文档。

## 项目成果

- `index.html` — 可直接部署的单文件交互式工作台
- `Product-OS-Studio-Source.zip` — 前端、Node 服务、编排引擎、测试与课程展示讲稿
- `AI_Product_OS_WorkBuddy_Skill_v2.0.0.zip` — WorkBuddy Skill 与模型编排脚本
- `AI-Product-OS-验收与复测.md` — 验收分析与复测用例

## 技术与设计

- HTML、CSS、JavaScript，适配桌面与移动端
- 本地存储项目状态，支持文档预览和导出
- 工作流覆盖八个阶段，区分预置案例与本地模拟
- 源码版包含 Node 服务及可选模型调用，需要自行配置 API 密钥并授权调用

## 演示边界

在线站点使用预置案例与本地模拟，不调用真实模型。案例内容用于展示工作流，研究数据及评分需独立核验。在线站点的数据仅存于当前浏览器。模型接口需在本地服务中配置，密钥不应提交到仓库。

## 本地运行

直接打开 `index.html` 即可体验。需要服务端功能时，解压源码包并参阅其中的使用与展示指南。

## 本地真实模型工作台

仓库根目录包含 Node.js 18+ 服务端和编排器。GitHub Pages 继续提供无需密钥的模拟演示。

1. 复制 `.env.example` 为 `.env`，填写 `DEEPSEEK_API_KEY` 和 `ZHIPUAI_API_KEY`。密钥仅由本地 Node 服务读取。
2. 运行 `node studio-server.mjs`，打开 http://127.0.0.1:4173 。
3. 新建项目，在工作流中心选择真实模型，确认资料授权后运行。模型调用可能产生费用。

可通过 `DEEPSEEK_MODEL` 和 `GLM_MODEL` 调整模型。默认示例为 deepseek-flash 和 glm-4-flash，需确认账户拥有对应权限。也可运行 `node studio-engine.mjs --demo --out .data/demo` 测试离线流程。

`.env`、运行记录和密钥文件已加入 Git 忽略列表。请勿将密钥写入前端、截图或提交至仓库。曾公开或发送到聊天的密钥应撤销并重新生成。真实运行记录保存在本地 `.data/runs`，请自行管理其中的需求资料。

## 电商选品案例

[查看八阶段案例与五份交付文档](cases/retail-case.md)。案例包含真实模型生成与评审记录、官方来源和虚构验收数据。83 分为模型评审结果，仍需用户验证。
