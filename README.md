# PSM管理系统

静态网页原型：四系统、14要素、57项指标、96个管理对象流程。

## 发布

1. 将此目录内容上传到 GitHub 仓库根目录，默认分支为 `main`。保留 `.github/workflows/pages.yml` 和 `site` 目录。
2. 在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 在 **Actions → Publish PSM Website** 查看运行结果；如设置完成前已有失败记录，可点击 **Run workflow** 重新发布。
4. 成功运行后使用部署页面返回的 HTTPS 地址。页面无需本地电脑开机，也无需与电脑处于同一 Wi-Fi。

`site` 目录只包含最终网页，不包含原始Excel、Word或本地账户配置。

## 本地查看

打开 `site/index.html`。所有HTML文件应保存在同一目录中。

## 发布依据

[GitHub官方自动发布说明](https://docs.github.com/en/get-started/start-your-journey/deploying-your-website-automatically)
