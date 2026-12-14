# FinHub 商业化静态二维码目录 (public/assets)

请将您的真实二维码图片放入本目录，文件名保持一致即可在 FinHub 定价弹窗中自动生效：

1. `wechat-pay-qr.png` — 您的微信收款码（用于国内 Pro 月卡/年卡/早鸟/永久版收款）
2. `davylab-mp-qr.png` — 您的 DAVYLAB 公众号 / 视频号二维码（用于引导付款用户私信领码及免费版导流）

提示：如果图片托管在外部图床/R2，也可在 Cloudflare Worker 环境变量中设置 `WECHAT_PAY_QR_URL` 与 `DAVYLAB_MP_QR_URL` 覆盖默认路径。
