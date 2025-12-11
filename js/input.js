/**
 * =========================================================
 * 搜打撤 - 3D跑酷射击游戏 输入处理
 * input.js
 * 滑动换道版本（地铁跑酷风格）+ 跳跃/滑铲
 * =========================================================
 */

var Input = (function() {
    'use strict';
    
    // 输入状态
    var state = {
        leftPressed: false,
        rightPressed: false,
        leftJustPressed: false,
        rightJustPressed: false,
        enabled: true
    };
    
    // 滑动检测变量
    var inputStartX = null;
    var inputStartY = null;
    var inputStartTime = null;
    var SWIPE_THRESHOLD = 30; // 滑动阈值（像素）- 降低以提高灵敏度
    var SWIPE_TIME_LIMIT = 800; // 滑动时间限制（毫秒）- 增加容错
    
    // 按钮元素引用（保留用于隐藏）
    var btnLeft = null;
    var btnRight = null;
    var gameContainer = null;
    
    // 回调函数
    var callbacks = {
        onLeftPress: null,
        onRightPress: null,
        onJump: null,      // 跳跃回调
        onSlide: null      // 滑铲回调
    };
    
    /**
     * 初始化输入系统
     */
    function init() {
        btnLeft = document.getElementById('btn-left');
        btnRight = document.getElementById('btn-right');
        gameContainer = document.getElementById('game-container');
        
        // 根据屏幕宽度设置滑动阈值（降低以提高灵敏度）
        SWIPE_THRESHOLD = Math.max(25, window.innerWidth * 0.04);
        console.log('[Input] 滑动阈值:', SWIPE_THRESHOLD);
        
        // 隐藏按钮（改用滑动）
        hideButtons();
        
        // 绑定滑动事件
        if (gameContainer) {
            console.log('[Input] 绑定游戏容器事件');
            
            // 触摸事件
            gameContainer.addEventListener('touchstart', onInputStart, { passive: false });
            gameContainer.addEventListener('touchend', onInputEnd, { passive: false });
            gameContainer.addEventListener('touchcancel', onInputCancel, { passive: true });
            
            // 鼠标事件（PC支持）
            gameContainer.addEventListener('mousedown', onInputStart);
            window.addEventListener('mouseup', onInputEnd);
        } else {
            console.error('[Input] 游戏容器未找到!');
        }
        
        // 键盘支持（PC调试）
        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('keyup', handleKeyUp);
        
        // 显示滑动提示
        showSwipeHint();
        
        console.log('[Input] 滑动输入系统初始化完成（支持跳跃/滑铲）');
    }
    
    /**
     * 隐藏左右按钮
     */
    function hideButtons() {
        if (btnLeft) {
            btnLeft.style.display = 'none';
        }
        if (btnRight) {
            btnRight.style.display = 'none';
        }
        
        // 隐藏控制提示
        var controlHint = document.getElementById('control-hint');
        if (controlHint) {
            controlHint.style.display = 'none';
        }
        
        // 隐藏整个控制区
        var controlsBottom = document.getElementById('controls-bottom');
        if (controlsBottom) {
            controlsBottom.style.display = 'none';
        }
    }
    
    /**
     * 显示滑动提示（3秒后淡出）
     */
    function showSwipeHint() {
        // 创建提示元素
        var hint = document.createElement('div');
        hint.id = 'swipe-hint';
        hint.innerHTML = '⬅️➡️ 左右换道 &nbsp; ⬆️ 跳跃 &nbsp; ⬇️ 滑铲';
        hint.style.cssText = [
            'position: absolute',
            'bottom: 100px',
            'left: 50%',
            'transform: translateX(-50%)',
            'background: rgba(0, 0, 0, 0.8)',
            'color: #00ffcc',
            'padding: 14px 24px',
            'border-radius: 25px',
            'font-size: 14px',
            'font-weight: bold',
            'z-index: 100',
            'pointer-events: none',
            'opacity: 1',
            'transition: opacity 0.5s ease',
            'border: 2px solid rgba(0, 255, 204, 0.3)',
            'text-shadow: 0 0 10px rgba(0, 255, 204, 0.5)',
            'white-space: nowrap'
        ].join(';');
        
        if (gameContainer) {
            gameContainer.appendChild(hint);
            
            // 4秒后淡出
            setTimeout(function() {
                hint.style.opacity = '0';
                setTimeout(function() {
                    if (hint.parentNode) {
                        hint.parentNode.removeChild(hint);
                    }
                }, 500);
            }, 4000);
        }
    }
    
    /**
     * 输入开始（触摸/鼠标按下）
     */
    function onInputStart(event) {
        if (!state.enabled) return;
        
        // 忽略UI元素上的触摸
        var target = event.target;
        if (target.closest('button') || 
            target.closest('.modal-content') ||
            target.closest('.inventory-panel-new') ||
            target.closest('.hub-screen:not(.hidden)') ||
            target.closest('#tutorial-box')) {
            return;
        }
        
        // 阻止默认行为
        if (event.cancelable) {
            event.preventDefault();
        }
        
        var x, y;
        if (event.touches && event.touches.length > 0) {
            x = event.touches[0].clientX;
            y = event.touches[0].clientY;
        } else {
            x = event.clientX;
            y = event.clientY;
        }
        
        inputStartX = x;
        inputStartY = y;
        inputStartTime = Date.now();
    }
    
    /**
     * 输入结束（触摸/鼠标释放）
     */
    function onInputEnd(event) {
        if (!state.enabled) return;
        if (inputStartX === null) return;
        
        var x, y;
        if (event.changedTouches && event.changedTouches.length > 0) {
            x = event.changedTouches[0].clientX;
            y = event.changedTouches[0].clientY;
        } else {
            x = event.clientX;
            y = event.clientY;
        }
        
        var deltaX = x - inputStartX;
        var deltaY = y - inputStartY;
        var deltaTime = Date.now() - inputStartTime;
        
        var absX = Math.abs(deltaX);
        var absY = Math.abs(deltaY);
        
        // 滑动太小，当作无操作
        if (absX < SWIPE_THRESHOLD && absY < SWIPE_THRESHOLD) {
            resetInput();
            return;
        }
        
        // 检查时间限制
        if (deltaTime >= SWIPE_TIME_LIMIT) {
            resetInput();
            return;
        }
        
        // 判断滑动方向
        if (absX > absY) {
            // 水平滑动：换道
            if (deltaX > 0) {
                triggerRight();
            } else {
                triggerLeft();
            }
            // 通知引导系统
            if (typeof Tutorial !== 'undefined') {
                Tutorial.onSwipeLeftRight();
            }
        } else {
            // 垂直滑动：跳跃或滑铲
            if (deltaY < 0) {
                // 上滑：跳跃
                triggerJump();
            } else {
                // 下滑：滑铲
                triggerSlide();
            }
            // 通知引导系统
            if (typeof Tutorial !== 'undefined') {
                Tutorial.onSwipeUpDown();
            }
        }
        
        resetInput();
    }
    
    /**
     * 重置输入状态
     */
    function resetInput() {
        inputStartX = null;
        inputStartY = null;
        inputStartTime = null;
    }
    
    /**
     * 输入取消
     */
    function onInputCancel() {
        resetInput();
    }
    
    /**
     * 触发左移
     */
    function triggerLeft() {
        state.leftJustPressed = true;
        if (callbacks.onLeftPress) {
            callbacks.onLeftPress();
        }
    }
    
    /**
     * 触发右移
     */
    function triggerRight() {
        state.rightJustPressed = true;
        if (callbacks.onRightPress) {
            callbacks.onRightPress();
        }
    }
    
    /**
     * 触发跳跃
     */
    function triggerJump() {
        if (callbacks.onJump) {
            callbacks.onJump();
        }
    }
    
    /**
     * 触发滑铲
     */
    function triggerSlide() {
        if (callbacks.onSlide) {
            callbacks.onSlide();
        }
    }
    
    /**
     * 键盘按下处理
     * @param {KeyboardEvent} e 事件
     */
    function handleKeyDown(e) {
        if (!state.enabled) return;
        
        switch(e.code) {
            case 'ArrowLeft':
            case 'KeyA':
                if (!state.leftPressed) {
                    state.leftPressed = true;
                    triggerLeft();
                }
                break;
            case 'ArrowRight':
            case 'KeyD':
                if (!state.rightPressed) {
                    state.rightPressed = true;
                    triggerRight();
                }
                break;
            case 'ArrowUp':
            case 'KeyW':
            case 'Space':
                // 上键/W/空格：跳跃
                triggerJump();
                break;
            case 'ArrowDown':
            case 'KeyS':
                // 下键/S：滑铲
                triggerSlide();
                break;
        }
    }
    
    /**
     * 键盘释放处理
     * @param {KeyboardEvent} e 事件
     */
    function handleKeyUp(e) {
        switch(e.code) {
            case 'ArrowLeft':
            case 'KeyA':
                state.leftPressed = false;
                break;
            case 'ArrowRight':
            case 'KeyD':
                state.rightPressed = false;
                break;
        }
    }
    
    /**
     * 更新输入状态（每帧调用）
     * 清除单次按下状态
     */
    function update() {
        state.leftJustPressed = false;
        state.rightJustPressed = false;
    }
    
    /**
     * 设置输入回调
     * @param {string} event 事件名称
     * @param {Function} callback 回调函数
     */
    function setCallback(event, callback) {
        switch(event) {
            case 'leftPress':
                callbacks.onLeftPress = callback;
                break;
            case 'rightPress':
                callbacks.onRightPress = callback;
                break;
            case 'jump':
                callbacks.onJump = callback;
                break;
            case 'slide':
                callbacks.onSlide = callback;
                break;
        }
    }
    
    /**
     * 启用/禁用输入
     * @param {boolean} enabled 是否启用
     */
    function setEnabled(enabled) {
        state.enabled = enabled;
    }
    
    return {
        init: init,
        update: update,
        setCallback: setCallback,
        setEnabled: setEnabled,
        getState: function() { return state; }
    };
})();
