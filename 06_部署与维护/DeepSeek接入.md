# 仙电造物 0.5 · DeepSeek 首次接入

## 第一次使用

1. 在 [DeepSeek 开放平台](https://platform.deepseek.com/) 注册或登录，查看可用余额。按需小额充值即可，300 元是应用月限额，无需一次充满。请给仙电造物单独创建 [API Key](https://platform.deepseek.com/api_keys)，妥善保存在个人密码管理器内。不要发给聊天助手或粘到需求框。
2. 双击项目根目录的 **启动仙电造物.cmd**。窗口提示 API Key 时粘贴密钥再回车，输入不回显。每次启动单独输入，不写入项目或浏览器。直接回车以无密钥模式启动。若已设置 DEEPSEEK_API_KEY 环境变量，将直接使用该值。
3. 保持窗口运行，在浏览器打开 [仙电造物](http://127.0.0.1:8765)。不要直接打开 index.html 来联机。原 file 页面与本机 HTTP 页的浏览器存储分开，原任务仍留在旧页面。
4. 点击输入框下方的「本地规则 · 切换 AI」，或头像 → AI 模式与用量。确认数据范围后点击「启用 DeepSeek」。刷新页面恢复本地规则。加载密钥时不发付费请求，首次点击发送才会调用模型。
5. 试发「做两件白色 PLA 桌面名片架，下周用」。再发「改成三件，颜色换成黑色」。核对需求单，点击预览推荐工艺表，检查草案来源和工序。修改表单后来源变为本地规则时，可再发一条请模型按新需求更新。每次响应完整返回后才显示。
6. 用量面板可查看请求次数、输入输出 token、预留与估算金额，核对 [平台账单](https://platform.deepseek.com/)。窗口按 Ctrl+C 停止。换密钥要重启服务。

## 预算与数据

- 本项目只有 DeepSeek 供应商已实现。默认 deepseek-flash，支持用环境变量 XD_MODEL 选择 deepseek-v4-pro。模型切换需重启，账本共用。正式扩展其他服务须另配供应商地址、专有密钥、适配参数、返回格式和费率。
- 使用 Node.js 24 内置 HTTP 和 SQLite。脚本优先使用系统 Node，再查找 Codex 运行环境。若缺少运行时可安装 [Node.js 24](https://nodejs.org/)。也可在项目根目录执行 node 03_平台源码/server.cjs。
- 默认 XD_BUDGET 为 300，可通过环境变量下调至 0 到 300 之间的金额。按北京时间自然月在 .xdfab/usage.sqlite 记账。数据库不保存密钥、对话或文件。勿删除或复制账本来计费。多台机器、其他程序和独立项目副本不共用限额。
- 按 [官方价格](https://api-docs.deepseek.com/zh-cn/quick_start/pricing) 高峰未命中价估算，每百万输入 / 输出 token，Flash 为 2 / 8 元，Pro 为 9 / 27 元。调用前按消息 UTF-8 字节数加余量和 1600 输出上限预占，超限拒绝请求。按返回的 usage 结算，超时或无 usage 保留预占。价格变动需更新 server.cjs 的 rates。本地估算不是账号扣费上限。
- 本版仅监听本机回环地址，不要映射公网。账号、角色、会签、社区等仍为单机演示。在线对话发送本轮文字、当前需求单文字、最近八条对话、工序目录与状态。不要发送敏感、未授权或涉密数据。启用在线模式后，选择并发送的原件将完整上传至 DeepSeek。每轮结束尝试删除，失败请查阅服务窗口。PDF、Word、PPT 使用图文解析，按每份最多 1.5 元计入预算，实际以官方账单为准。STEP、STL 和 ZIP 不支持在线原生三维解析。API 无效、额度不足或网络失败不会自动转发到其他模型。
- 接口基于 [DeepSeek Chat Completions](https://api-docs.deepseek.com/zh-cn/api/create-chat-completion)。ai.js 负责前端状态，server.cjs 负责请求、校验和计费。模拟测试命令为 node 05_测试与反馈/ai.cjs，加 --browser 验证 Edge 交互，需要 Playwright。真实联调须由本机持有密钥者主动启用。

