# MotionLab

[MIT License](LICENSE) · © 2026 thginsk

从一只骑自行车的鹈鹕开始，探索移动速度、对比度和图案怎样影响你对帧率的判断。

**[打开 MotionLab 在线实验室 ↗](https://thginsk.github.io/MotionLab/)**　·　[帧率对比与调速](https://thginsk.github.io/MotionLab/demo/compare.html)　·　[鹈鹕骑行与 FPS 监测](https://thginsk.github.io/MotionLab/demo/ride.html)

## 在线盲测

点击实验名称即可进入，免下载。第一次玩可以先试试 01。

| 点击开始测试 | 轮数 | 任务 |
|---|---:|---|
| [01 三档盲测](https://thginsk.github.io/MotionLab/experiments/01.html) | 10 | 按流畅度排列 15、30、60 FPS |
| [02 逐级降速](https://thginsk.github.io/MotionLab/experiments/02.html) | 10 | 每轮保留上一轮 70% 的速度 |
| [03 自适应阶梯](https://thginsk.github.io/MotionLab/experiments/03.html) | 20 | 在 30 和 60 FPS 中选出更流畅的一条 |
| [04 固定速度](https://thginsk.github.io/MotionLab/experiments/04.html) | 40 | 估计心理测量函数和 75% 正确率交点 |
| [05 对比度](https://thginsk.github.io/MotionLab/experiments/05.html) | 40 | 固定 30 CSS px/s，改变不透明度 |
| [06 高光与纹路](https://thginsk.github.io/MotionLab/experiments/06.html) | 40 | 控制高光和白色接缝，比较主效应与交互作用 |
| [07 边缘与反弹](https://thginsk.github.io/MotionLab/experiments/07.html) | 40 | 比较边缘清晰度与碰壁反弹对判断的影响 |

结果页支持复制中文报告、下载 UTF-8 CSV 和 JSON。数据仅在页面内存中处理，不发送到服务器。退出或刷新前请导出。请勿提交个人答题记录。

![海滨骑行，20 FPS 循环预览](demo/pelican.gif)

[初版 JavaScript 动画](https://thginsk.github.io/MotionLab/demo/pelican.html) · GIF 只用于预览，不用于帧率测试。

## 桌面键盘操作

空格开始校准或下一轮。鼠标点击和触屏操作仍可使用。

| 页面 | 按键 |
|---|---|
| 01、02 三轨排序 | ↑ ↓ 移动焦点，空格选取或取消，Backspace 撤销最后一次选择，观察满 4 秒后按 Enter 提交 |
| 03–07 双轨盲测 | ↑ 选上方，↓ 选下方，5 秒内可改选 |
| 帧率对比 | ↑ ↓ 调速，空格暂停或继续，Home 复位 |
| 鹈鹕骑行及初版动画 | 空格暂停或继续 |

## 离线运行

下载并解压整个项目，在浏览器中打开 [index.html](index.html)。无需安装依赖，支持离线运行。也可在项目根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，访问 http://127.0.0.1:8000/ 。

## 维护

实验入口共用 [参数和统计](experiments/core.js)、[计时和交互](experiments/app.js)、[结果页](experiments/report.js) 与样式。新增实验时保留既有编号，同步更新 index.html 和 README 中的入口、协议与测试。无需构建步骤，提交前执行以下检查。

```sh
node tests/core.test.js
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

可设置 CHROMIUM 指向已有的 Chromium 可执行文件。浏览器测试使用模拟时间走完整个流程。实际设备上仍需检查帧率和交互。

[测量方法与字段](docs/protocol.md) · [变更记录](CHANGELOG.md)
