# nga-promax

Chrome 扩展：给 NGA 的版面列表、合集列表和帖子盖一层浅色办公文档阅读壳。

覆盖 `thread.php?fid=`、`thread.php?stid=`、`read.php?tid=`。支持 `bbs.nga.cn`、`nga.178.com`、`ngabbs.com`、`g.nga.cn` 等域名。

## 安装

1. 安装 [Chrome](https://www.google.com/chrome/)（或同内核的 Edge）。
2. 获取源码，任选一种：
   - 克隆本仓库：`git clone https://gitlab.papegames.com/xiamu/nga-promax.git`
   - 或在仓库页下载 ZIP，解压到任意目录。
3. 打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
4. 打开右上角 **开发者模式**。
5. 点 **加载已解压的扩展程序**，选中本仓库根目录（里面有 `manifest.json` 的那一层，不要选 `src`）。
6. 用已登录的账号打开 NGA 版面或帖子。首次可能提示允许访问 NGA 域名，请允许。

装完默认全开。点工具栏图标可进设置；关掉「启用换壳」后刷新，会回到原版 NGA。

## 更新代码后

每次改完扩展文件，都要到 `chrome://extensions` 里点本扩展的 **刷新**，再刷新 NGA 页面。只刷新论坛页不够。

## 使用

- 列表：标题、所有者、最近更新；置顶单独一组。
- 帖子：1 楼当正文，后续楼连续往下排；图默认收成「N 张图」。
- 长帖下滚加载下一页，顶栏可暂停。
- 底部可纯文本回复、引用楼层。
- 作者旁可拉黑；关键词在设置页维护。
- 顶栏可切换浅色 / 深色。
