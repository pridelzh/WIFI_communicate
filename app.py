from flask import Flask, render_template, request, jsonify  # 导入Flask相关模块
from flask_socketio import SocketIO, emit, join_room, leave_room  # 导入SocketIO相关模块
import socket  # 导入socket模块，用于网络通信
import json  # 导入json模块，用于处理JSON数据
from datetime import datetime  # 导入datetime模块，用于处理时间
import uuid  # 导入uuid模块，用于生成唯一标识符

app = Flask(__name__)  # 创建Flask应用实例
app.config['SECRET_KEY'] = 'your-secret-key-here'  # 设置应用密钥
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')  # 创建SocketIO实例，配置跨域和异步模式

# 存储在线用户和消息
online_users = {}
chat_messages = []

def get_local_ip():
    """获取本机局域网IP地址"""
    try:
        # 连接到一个远程地址来获取本地IP
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return "127.0.0.1"

@app.route('/')
def index():
    """主页面"""
    return render_template('index.html')

@app.route('/api/messages')
def get_messages():
    """获取历史消息"""
    return jsonify(chat_messages[-50:])  # 返回最近50条消息

@socketio.on('connect')
def handle_connect():
    """用户连接"""
    print(f'用户连接: {request.sid}')

@socketio.on('disconnect')
def handle_disconnect():
    """用户断开连接"""
    user_id = request.sid
    if user_id in online_users:
        username = online_users[user_id]['username']
        del online_users[user_id]
        
        # 广播用户离线消息
        emit('user_left', {
            'username': username,
            'online_count': len(online_users)
        }, broadcast=True)
        
        print(f'用户断开连接: {username}')

@socketio.on('join_chat')
def handle_join_chat(data):
    """用户加入聊天"""
    username = data.get('username', f'用户{len(online_users)+1}')
    user_id = request.sid
    
    # 检查用户名是否已存在
    existing_usernames = [user['username'] for user in online_users.values()]
    if username in existing_usernames:
        username = f"{username}_{len(online_users)+1}"
    
    # 添加用户到在线列表
    online_users[user_id] = {
        'username': username,
        'join_time': datetime.now().isoformat()
    }
    
    # 发送欢迎消息给新用户
    emit('join_success', {
        'username': username,
        'online_users': list(online_users.values()),
        'online_count': len(online_users)
    })
    
    # 广播新用户加入消息
    emit('user_joined', {
        'username': username,
        'online_count': len(online_users)
    }, broadcast=True, include_self=False)
    
    print(f'用户加入聊天: {username}')

@socketio.on('send_message')
def handle_send_message(data):
    """处理发送消息"""
    user_id = request.sid
    if user_id not in online_users:
        return
    
    username = online_users[user_id]['username']
    message_content = data.get('message', '').strip()
    
    if not message_content:
        return
    
    # 创建消息对象
    message = {
        'id': str(uuid.uuid4()),
        'username': username,
        'message': message_content,
        'timestamp': datetime.now().isoformat(),
        'type': 'text'
    }
    
    # 保存消息
    chat_messages.append(message)
    
    # 广播消息给所有用户
    emit('new_message', message, broadcast=True)
    
    print(f'{username}: {message_content}')

@socketio.on('typing')
def handle_typing(data):
    """处理正在输入状态"""
    user_id = request.sid
    if user_id not in online_users:
        return
    
    username = online_users[user_id]['username']
    is_typing = data.get('typing', False)
    
    # 广播输入状态给其他用户
    emit('user_typing', {
        'username': username,
        'typing': is_typing
    }, broadcast=True, include_self=False)

if __name__ == '__main__':
    local_ip = get_local_ip()
    print(f"\n🚀 局域网通信工具启动成功!")
    print(f"📱 电脑访问: http://localhost:3000")
    print(f"📱 手机访问: http://{local_ip}:3000")
    print(f"🌐 局域网IP: {local_ip}")
    print("-" * 50)
    
    socketio.run(app, host='0.0.0.0', port=3000, debug=False)