# 演示截图与验收记录

本地全栈演示版的第二轮截图和自动验收结果。运行方式、账号与上线说明见根目录 [README.md](../../README.md) 和 [server/README.md](../../server/README.md)。

## 自动化验收

- 全栈演示：`server/scripts/demo-qa.mjs` —— **184/184 通过，控制台错误/警告 0**；报告：[qa-report.json](qa-report.json)
- 原 3D 工房回归：`site/scripts/final-qa.mjs` —— **77/77 通过，控制台错误/警告 0**
- 运行时间：2026-12-29；QA 使用独立数据目录与独立端口，不会改动 `server/data/` 里的演示数据。
- 覆盖：3D 首页/场景切换、文章/留言、自动翻译、历史版本/回收站、站点内容、密保设置与找回、合集 CRUD、文章搜索/合集筛选/分页、后台搜索/合集选择/分页、已发布/在研项目增删改与 3D 联动、项目过多折叠、清空回收站、留言列表快捷删除、概览两栏对齐、页脚与线条清理、移动端等。代码块复制按钮在已发布示例文章上人工验证（中英文页、复制到剪贴板）。

## 截图索引（`screenshots/`）

| 文件 | 内容 |
|---|---|
| `final-round2-journal-live.png` | 工房日志：搜索框、合集筛选、分页、精简页脚 |
| `qa-17-journal-search.png` | 日志页搜索/筛选界面（QA） |
| `qa-18-journal-search-results.png` | 搜索结果页（QA） |
| `qa-19-archive-new-project.png` | 3D 作品档案：后台新增的已发布项目（无右侧线/大编号） |
| `final-round2-archive-readable.png` | 作品档案：卡片、状态标签放大后可读性 |
| `qa-20-archive-many.png` | 项目很多时展开全部 + 面板紧凑版权/备案行 |
| `final-round2-detail-clean.png` | 项目详情：去掉 B 站副链接行、底部返回按钮与「工房存档」红章 |
| `final-round2-en-sign.png` | 英文首页：墙面红章为「DIY」（放大图 `final-round2-en-sign-zoom.png`） |
| `final-round2-editor-zh-first.png` | 文章编辑器：H2/H3 工具栏与「英文（可选）」说明 |
| `round2-forgot-password.png` | 登录页「忘记密码」——显示密保问题并重设密码 |
| `round2-admin-security.png` | 「账号与安全」密保问题设置 |
| `round2-admin-collections.png` | 后台「合集管理」 |
| `round2-admin-released.png` | 后台「站点内容 → 已发布项目」编辑 |
| `qa-21-dashboard-balanced.png` | 后台概览：左栏 3 条留言 + 私密提示，右栏 3 篇文章 + 快捷操作，底部对齐 |
| `final-round2-inbox-quick-delete.png` | 留言收件箱：每行右上角一键删除 |
| `final-round2-code-copy-zh.png` / `final-round2-code-copy-en.png` | 代码块右上角一键复制（复制后显示「已复制 / Copied」） |
| `final-round2-published-article-zh.png` / `final-round2-published-article-en.png` | 用后台工具栏发布的示例文章（H2/H3、加粗、斜体、引用、代码块、链接、上传图片、站内视频；英文自动翻译） |

> 更早的开发/QA 截图和参考归档只保留在本地，不随 Git 仓库提交；仓库只跟踪第二轮精选截图、`README.md` 与 `qa-report.json`。
