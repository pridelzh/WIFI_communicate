// 全局变量
let socket;
let currentUsername = '';
let typingTimer;
let isTyping = false;
let initialViewportHeight;
let isKeyboardVisible = false;
let isAndroid = navigator.userAgent.toLowerCase().includes('android');
let isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

// DOM元素
const loginScreen = document.getElementById('login-screen');
const chatScreen = document.getElementById('chat-screen');
const usernameInput = document.getElementById('username-input');
const joinBtn = document.getElementById('join-btn');
const leaveBtn = document.getElementById('leave-btn');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const messagesContainer = document.getElementById('messages');
const onlineCount = document.getElementById('online-count');
const usersList = document.getElementById('users-list');
const typingIndicator = document.getElementById('typing-indicator');
const notifications = document.getElementById('notifications');

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // 保存初始视口高度
    initialViewportHeight = window.innerHeight;
    
    // 初始化Socket.IO连接
    socket = io();
    
    // 绑定事件监听器
    bindEventListeners();
    
    // 设置Socket事件监听
    setupSocketListeners();
    
    // 处理软键盘事件
    handleKeyboardEvents();
    
    // 聚焦用户名输入框
    usernameInput.focus();
}

function bindEventListeners() {
    // 登录相关事件
    joinBtn.addEventListener('click', joinChat);
    usernameInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            joinChat();
        }
    });
    
    // 聊天相关事件
    leaveBtn.addEventListener('click', leaveChat);
    sendBtn.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // 输入状态检测
    messageInput.addEventListener('input', handleTyping);
    messageInput.addEventListener('blur', stopTyping);
    
    // 窗口大小变化事件
    window.addEventListener('resize', handleWindowResize);
    
    // 针对不同浏览器的特殊处理
    if (isIOS) {
        // iOS设备的特殊处理
        messageInput.addEventListener('focus', function() {
            setTimeout(scrollToBottom, 300);
        });
    }
    
    // 手动聚焦输入框以唤起键盘
    messageInput.addEventListener('touchstart', function() {
        messageInput.focus();
    });
    
    // 针对Edge浏览器的处理
    if (navigator.userAgent.includes('Edg')) {
        messageInput.addEventListener('focus', function() {
            document.body.style.overflow = 'hidden';
            setTimeout(() => {
                document.body.style.overflow = '';
            }, 500);
        });
    }
}

function handleKeyboardEvents() {
    // 检测软键盘弹出和收起
    let initialHeight = window.innerHeight;
    
    window.addEventListener('resize', function() {
        let currentHeight = window.innerHeight;
        let heightDifference = initialHeight - currentHeight;
        
        // 考虑不同浏览器的差异
        let keyboardThreshold = isIOS ? 100 : 150;
        
        // 如果高度差大于阈值，认为是软键盘弹出
        if (heightDifference > keyboardThreshold) {
            if (!isKeyboardVisible) {
                isKeyboardVisible = true;
                document.body.classList.add('keyboard-visible');
                // 确保输入框在可视区域内
                setTimeout(() => {
                    messageInput.scrollIntoView({behavior: "smooth", block: "center"});
                }, 300);
            }
        } else if (heightDifference < (isIOS ? 50 : 100)) {
            // 键盘收起
            if (isKeyboardVisible) {
                isKeyboardVisible = false;
                document.body.classList.remove('keyboard-visible');
                // 滚动到底部确保最新消息可见
                setTimeout(() => {
                    scrollToBottom();
                }, 100);
            }
        }
    });
    
    // 针对某些浏览器的特殊处理
    messageInput.addEventListener('focus', function() {
        setTimeout(() => {
            if (!isKeyboardVisible) {
                isKeyboardVisible = true;
                document.body.classList.add('keyboard-visible');
            }
        }, 500);
    });
    
    messageInput.addEventListener('blur', function() {
        setTimeout(() => {
            if (isKeyboardVisible && document.activeElement !== messageInput) {
                isKeyboardVisible = false;
                document.body.classList.remove('keyboard-visible');
            }
        }, 200);
    });
}

function handleWindowResize() {
    // 窗口大小变化时滚动到最新消息
    scrollToBottom();
}

function setupSocketListeners() {
    // 连接成功
    socket.on('connect', function() {
        console.log('已连接到服务器');
        showNotification('已连接到服务器', 'success');
    });
    
    // 连接断开
    socket.on('disconnect', function() {
        console.log('与服务器断开连接');
        showNotification('与服务器断开连接', 'error');
    });
    
    // 加入聊天成功
    socket.on('join_success', function(data) {
        currentUsername = data.username;
        updateOnlineUsers(data.online_users);
        updateOnlineCount(data.online_count);
        switchToChat();
        loadChatHistory();
        showNotification(`欢迎 ${currentUsername}！`, 'success');
        
        // 针对不同浏览器的初始化处理
        if (isIOS) {
            setTimeout(scrollToBottom, 500);
        }
    });
    
    // 新用户加入
    socket.on('user_joined', function(data) {
        addSystemMessage(`${data.username} 加入了聊天室`);
        updateOnlineCount(data.online_count);
        showNotification(`${data.username} 加入了聊天室`, 'info');
    });
    
    // 用户离开
    socket.on('user_left', function(data) {
        addSystemMessage(`${data.username} 离开了聊天室`);
        updateOnlineCount(data.online_count);
        showNotification(`${data.username} 离开了聊天室`, 'info');
    });
    
    // 新消息
    socket.on('new_message', function(message) {
        addMessage(message);
        // 如果消息不是自己发送的，显示通知
        if (message.username !== currentUsername) {
            showNotification(`新消息来自 ${message.username}`, 'info');
        }
    });
    
    // 用户正在输入
    socket.on('user_typing', function(data) {
        updateTypingIndicator(data.username, data.typing);
    });
}

function joinChat() {
    const username = usernameInput.value.trim();
    
    if (!username) {
        showNotification('请输入昵称', 'error');
        usernameInput.focus();
        return;
    }
    
    if (username.length > 20) {
        showNotification('昵称不能超过20个字符', 'error');
        return;
    }
    
    // 发送加入聊天请求
    socket.emit('join_chat', { username: username });
}

function leaveChat() {
    if (confirm('确定要离开聊天室吗？')) {
        socket.disconnect();
        switchToLogin();
        clearChatData();
        showNotification('已离开聊天室', 'info');
    }
}

function sendMessage() {
    const message = messageInput.value.trim();
    
    if (!message) {
        return;
    }
    
    if (message.length > 500) {
        showNotification('消息不能超过500个字符', 'error');
        return;
    }
    
    // 发送消息
    socket.emit('send_message', { message: message });
    
    // 清空输入框
    messageInput.value = '';
    stopTyping();
    
    // 添加发送消息的音效
    playNotificationSound();
    
    // 滚动到底部
    scrollToBottom();
    
    // 针对不同浏览器的消息发送后处理
    if (isIOS || navigator.userAgent.includes('Edg')) {
        messageInput.blur();
        setTimeout(() => {
            messageInput.focus();
        }, 10);
    }
}

function handleTyping() {
    if (!isTyping) {
        isTyping = true;
        socket.emit('typing', { typing: true });
    }
    
    // 清除之前的定时器
    clearTimeout(typingTimer);
    
    // 设置新的定时器，2秒后停止输入状态
    typingTimer = setTimeout(stopTyping, 2000);
}

function stopTyping() {
    if (isTyping) {
        isTyping = false;
        socket.emit('typing', { typing: false });
    }
    clearTimeout(typingTimer);
}

function addMessage(message) {
    const messageElement = document.createElement('div');
    messageElement.className = 'message';
    
    // 如果是自己的消息，添加特殊样式
    if (message.username === currentUsername) {
        messageElement.classList.add('own');
    }
    
    const timestamp = new Date(message.timestamp).toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
    });
    
    messageElement.innerHTML = `
        <div class="message-header">
            <span class="username">${escapeHtml(message.username)}</span>
            <span class="timestamp">${timestamp}</span>
        </div>
        <div class="message-content">${escapeHtml(message.message)}</div>
    `;
    
    messagesContainer.appendChild(messageElement);
    
    // 滚动到底部确保新消息可见
    scrollToBottom();
    
    // 添加消息到达的动画效果
    setTimeout(() => {
        messageElement.style.opacity = "1";
        messageElement.style.transform = "translateY(0)";
    }, 10);
}

function addSystemMessage(text) {
    const messageElement = document.createElement('div');
    messageElement.className = 'system-message';
    messageElement.textContent = text;
    
    messagesContainer.appendChild(messageElement);
    scrollToBottom();
}

function updateOnlineUsers(users) {
    usersList.innerHTML = '';
    
    users.forEach(user => {
        const userElement = document.createElement('span');
        userElement.className = 'user-tag';
        userElement.textContent = user.username;
        usersList.appendChild(userElement);
    });
}

function updateOnlineCount(count) {
    onlineCount.textContent = `在线: ${count}`;
}

function updateTypingIndicator(username, typing) {
    if (typing) {
        typingIndicator.textContent = `${username} 正在输入...`;
    } else {
        typingIndicator.textContent = '';
    }
}

function loadChatHistory() {
    fetch('/api/messages')
        .then(response => response.json())
        .then(messages => {
            messagesContainer.innerHTML = '';
            messages.forEach(message => {
                addMessage(message);
            });
            if (messages.length > 0) {
                scrollToBottom();
            }
        })
        .catch(error => {
            console.error('加载历史消息失败:', error);
            showNotification('加载历史消息失败', 'error');
        });
}

function switchToChat() {
    loginScreen.classList.remove('active');
    chatScreen.classList.add('active');
    messageInput.focus();
}

function switchToLogin() {
    chatScreen.classList.remove('active');
    loginScreen.classList.add('active');
    usernameInput.focus();
}

function clearChatData() {
    messagesContainer.innerHTML = '';
    usersList.innerHTML = '';
    typingIndicator.textContent = '';
    messageInput.value = '';
    usernameInput.value = '';
    currentUsername = '';
    updateOnlineCount(0);
    isKeyboardVisible = false;
    document.body.classList.remove('keyboard-visible');
}

function scrollToBottom() {
    // 使用平滑滚动
    messagesContainer.scrollTo({
        top: messagesContainer.scrollHeight,
        behavior: isIOS ? 'auto' : 'smooth' // iOS上的平滑滚动有时会有问题
    });
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `<span>${message}</span>`;
    
    notifications.appendChild(notification);
    
    // 3秒后自动移除通知
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out forwards';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

function playNotificationSound() {
    // 创建一个简单的音效
    try {
        const context = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = context.createOscillator();
        const gainNode = context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(context.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.value = 800;
        gainNode.gain.value = 0.1;
        
        oscillator.start();
        setTimeout(() => {
            oscillator.stop();
        }, 100);
    } catch (e) {
        // 不支持AudioContext时忽略
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 页面可见性变化处理
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        // 页面隐藏时停止输入状态
        stopTyping();
    }
});

// 页面卸载时断开连接
window.addEventListener('beforeunload', function() {
    if (socket) {
        socket.disconnect();
    }
});