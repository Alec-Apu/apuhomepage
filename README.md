
<p>
<strong><h2>Alec 的个人主页</h2></strong>
简单的小主页，基于imsyy/home，全新升级。
</p>

![Alec 的个人主页](/screenshots/main.png)



### 👀 Demo

> 由于 CDN 缓存原因，查看最新效果可能需要 `Ctrl` + `F5` 强制刷新浏览器缓存

- [Alec 的个人主页](https://alecapu.com)

### 🎉 功能

- [x] 站点简介
- [x] Hitokoto 一言
- [x] 日期及时间
- [x] 实时天气
- [x] 时光进度条
- [x] 音乐播放器
- [x] 移动端适配


### ⚙️ 手动部署

- **安装** [node.js](https://nodejs.org/zh-cn/) **环境**


- 然后以 **管理员权限** 运行 `cmd` 终端，并 `cd` 到 项目根目录
- 在 `终端` 中输入：

```bash
# 安装依赖
npm install

# 预览
npm run dev

# 构建
npm run build

# 启动
npm start
```

> 构建完成后，静态资源会在 **`dist` 目录** 中生成，可将 **`dist` 文件夹下的文件**上传至服务器，也可使用 `Vercel` 等托管平台一键导入并自动部署




### 音乐与天气

- 音乐源使用自己部署的 [QQMusicApi](https://github.com/L-1124/QQMusicApi/)。复制 `.env.example` 为 `.env`，填写 `QQ_API_URL`、`QQ_API_USER`、`QQ_API_PASSWORD`。认证仅在服务端使用，禁止将真实密码写入 `VITE_` 变量或提交到仓库。
- 默认 QQ 歌单编号保留为 `4756780495`。打开音乐列表，在「音乐空间」搜索歌曲或歌手，可以播放、暂停、切歌、调整进度和音量。
- 「我的歌单」可导入 QQ 音乐完整歌单链接、数字编号、包含链接/编号的 TXT 文件，或含 `songs` 数组的 JSON 文件。支持导出当前歌单。最多载入 200 首，个人歌单选择只保存在当前浏览器，可随时恢复默认歌单。
- 完整搜索返回异常时，自动回退到同一 QQMusicApi 的快捷搜索接口；可播放范围取决于音源账号权限。音频通过 QQ CDN 播放，首页服务只解析播放地址。
- 天气改用 [Open-Meteo](https://open-meteo.com/)，无需密钥，免费端点适用于个人非商业使用；数据按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名。每次进入主页按访问者 IP 自动定位（IPWho.is，备用 ipapi.co），无需浏览器位置授权；失败时默认郑州。IP 定位显示网络出口的大致所在地，代理或 VPN 会影响结果。反向代理部署时仅信任本机代理传入的客户端地址。仍可在设置里手动搜索城市。接口数据缓存 20 分钟，城市搜索缓存一天。
- 音乐和天气均通过本站后端的 `/api/home-music/`、`/api/home-weather/` 调用，因此部署时需要运行 `server.js`，仅上传静态 `dist` 不足以使用这些功能。

验证：

```sh
node --test tests/home-services.test.mjs
# 先启动本地服务，浏览器测试默认连接 http://127.0.0.1:11442
# 可设置 TEST_BASE_URL 指向自己的本地测试地址，需要安装 Microsoft Edge
node tests/home-browser.mjs
```

### 音乐

> 本项目采用了基于 `MetingJS` 的 `Aplayer` 音乐播放器，可实现快速自定义歌单  
> \*仅支持 **中国大陆地区**




## 个性化配置

名称：Alec；域名：alecapu.com。社交与导航链接配置位于 src/utils/constants.js。保留原歌单和音乐代理接口；友情链接由站主指定。
