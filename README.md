# 🌐 局域网通信工具

一个基于Flask和Socket.IO的轻量级局域网实时通信工具，支持多设备聊天。

## ✨ 功能特性

- 🚀 **实时通信**: 基于WebSocket的即时消息传递
- 👥 **多用户支持**: 支持多个设备同时在线聊天
- 📱 **跨平台**: 支持电脑、手机浏览器访问
- 🎨 **响应式设计**: 自适应不同屏幕尺寸
- 💬 **输入状态**: 显示用户正在输入状态
- 📝 **消息历史**: 保存最近50条聊天记录
- 🔔 **系统通知**: 用户加入/离开提醒
- 🌈 **美观界面**: 现代化UI设计

## 🛠 技术栈

- **后端**: Python Flask + Flask-SocketIO
- **前端**: HTML5 + CSS3 + JavaScript
- **实时通信**: WebSocket
- **UI框架**: 原生CSS（无依赖）

## 📦 安装和运行

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

### 2. 运行应用

```bash
python app.py
```

### 3. 访问应用

- **电脑访问**: http://localhost:5000
- **手机访问**: http://[你的局域网IP]:5000

启动后控制台会显示具体的访问地址。

## 🎯 使用方法

1. **启动服务**: 在电脑上运行 `python app.py`
2. **获取IP**: 查看控制台输出的局域网IP地址
3. **设备连接**: 
   - 电脑浏览器打开 `http://localhost:5000`
   - 手机浏览器打开 `http://[局域网IP]:5000`
4. **开始聊天**: 输入昵称加入聊天室

## 📱 调试说明

### 电脑端调试
- 打开浏览器开发者工具
- 查看Console面板的日志信息
- 监控Network面板的WebSocket连接

### 手机端调试
- 确保手机和电脑在同一WiFi网络
- 手机浏览器访问电脑的局域网IP
- 如果无法访问，检查防火墙设置

### 常见问题
1. **无法连接**: 检查防火墙是否阻止5000端口
2. **手机访问失败**: 确认设备在同一局域网
3. **消息不同步**: 刷新页面重新连接

## 🔧 配置说明

### 端口修改
在 `app.py` 文件最后一行修改端口：
```python
socketio.run(app, host='0.0.0.0', port=5000, debug=True)
```

### 消息历史数量
在 `app.py` 中修改历史消息数量：
```python
return jsonify(chat_messages[-50:])  # 修改数字50
```

## 🚀 功能扩展

可以考虑添加的功能：
- 📁 文件传输
- 🖼️ 图片分享
- 🎵 语音消息
- 🔒 房间密码
- 👤 用户头像
- 📊 消息统计

## 📄 项目结构

```
├── app.py              # Flask应用主文件
├── requirements.txt    # Python依赖
├── templates/
│   └── index.html     # 主页面模板
├── static/
│   ├── style.css      # 样式文件
│   └── script.js      # JavaScript逻辑
└── README.md          # 项目说明
```

## 🤝 贡献

欢迎提交Issue和Pull Request来改进这个项目！

## 📝 许可证

MIT License