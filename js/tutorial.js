/**
 * =========================================================
 * 搜打撤 - 新手引导系统
 * tutorial.js
 * =========================================================
 */

var Tutorial = (function() {
    'use strict';
    
    // 持久化键名
    var TUTORIAL_KEY = 'sr_tutorial_completed';
    
    // 引导状态
    var state = {
        enabled: true,      // 是否处于引导模式
        step: 0,            // 当前步骤编号
        inRun: false,       // 是否在局内引导
        inHub: false        // 是否在安全屋引导
    };
    
    // UI 元素引用
    var ui = {
        overlay: null,
        box: null,
        text: null,
        hint: null,
        continueBtn: null,
        highlight: null
    };
    
    // 随机提示列表
    var tips = [
        "💡 跑过宝箱即可自动搜索，边跑边搜！",
        "💡 安全箱里的物资不会因为死亡而消失",
        "💡 上滑跳跃越过低矮障碍，下滑滑铲钻过高障碍",
        "💡 撤离点可以选择继续深入，收益更高但风险更大",
        "💡 追踪型敌人（红色）会主动向你移动",
        "💡 射击可以消灭敌人，获得金币和物资",
        "💡 左侧HUD显示搜索进度和迷你背包",
        "💡 在交易市场可以买卖物资"
    ];
    
    /**
     * 初始化引导系统
     */
    function init() {
        // 获取 UI 元素
        ui.overlay = document.getElementById('tutorial-overlay');
        ui.text = document.getElementById('tutorial-text');
        ui.hint = document.getElementById('tutorial-hint');
        ui.continueBtn = document.getElementById('tutorial-continue');
        ui.highlight = document.getElementById('tutorial-highlight');
        
        // 检查是否已完成引导
        var completed = localStorage.getItem(TUTORIAL_KEY) === '1';
        state.enabled = !completed;
        
        // 绑定继续按钮事件
        if (ui.continueBtn) {
            ui.continueBtn.addEventListener('click', onContinueClick);
        }
        
        console.log('[Tutorial] 初始化完成, 引导状态:', state.enabled ? '启用' : '已完成');
    }
    
    /**
     * 显示引导提示
     * @param {string} message 主要消息
     * @param {string} hintHtml 提示HTML（可选）
     * @param {boolean} showContinue 是否显示继续按钮
     */
    function show(message, hintHtml, showContinue) {
        if (!ui.overlay) return;
        
        ui.text.innerHTML = message.replace(/\n/g, '<br>');
        ui.hint.innerHTML = hintHtml || '';
        
        if (showContinue && ui.continueBtn) {
            ui.continueBtn.classList.remove('hidden');
        } else if (ui.continueBtn) {
            ui.continueBtn.classList.add('hidden');
        }
        
        ui.overlay.classList.remove('hidden');
        console.log('[Tutorial] 显示提示, step:', state.step);
    }
    
    /**
     * 隐藏引导提示
     */
    function hide() {
        if (!ui.overlay) return;
        ui.overlay.classList.add('hidden');
        hideHighlight();
    }
    
    /**
     * 高亮指定元素
     * @param {HTMLElement|string} element 元素或选择器
     */
    function highlightElement(element) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (!element || !ui.highlight) return;
        
        var rect = element.getBoundingClientRect();
        var container = document.getElementById('game-container');
        var containerRect = container ? container.getBoundingClientRect() : { left: 0, top: 0 };
        
        ui.highlight.style.left = (rect.left - containerRect.left - 5) + 'px';
        ui.highlight.style.top = (rect.top - containerRect.top - 5) + 'px';
        ui.highlight.style.width = (rect.width + 10) + 'px';
        ui.highlight.style.height = (rect.height + 10) + 'px';
        ui.highlight.classList.remove('hidden');
        
        // 添加高亮类到元素
        element.classList.add('tutorial-highlight-btn');
    }
    
    /**
     * 隐藏高亮
     */
    function hideHighlight() {
        if (ui.highlight) {
            ui.highlight.classList.add('hidden');
        }
        // 移除所有高亮类
        document.querySelectorAll('.tutorial-highlight-btn').forEach(function(el) {
            el.classList.remove('tutorial-highlight-btn');
        });
    }
    
    /**
     * 继续按钮点击
     */
    function onContinueClick() {
        hide();
        advanceStep();
    }
    
    /**
     * 推进到下一步
     */
    function advanceStep() {
        // 根据当前步骤决定下一步操作
        if (state.inRun) {
            // 局内引导步骤
            if (state.step === 3) {
                // 基本操作完成后，继续游戏
            }
        } else if (state.inHub) {
            // 局外引导步骤
            if (state.step === 15) {
                continueHubTutorial();
            } else if (state.step === 17) {
                // 背包仓库介绍完成
            } else if (state.step === 19) {
                // 市场介绍完成
            }
        }
    }
    
    /**
     * 完成引导
     */
    function complete() {
        state.enabled = false;
        state.step = 99;
        localStorage.setItem(TUTORIAL_KEY, '1');
        hide();
        console.log('[Tutorial] 新手引导完成！');
        
        // 显示完成提示
        showTip('🎉 新手引导完成！祝你游戏愉快！');
    }
    
    /**
     * 重置引导（调试用）
     */
    function reset() {
        localStorage.removeItem(TUTORIAL_KEY);
        state.enabled = true;
        state.step = 0;
        state.inRun = false;
        state.inHub = false;
        console.log('[Tutorial] 引导已重置');
    }
    
    /**
     * 显示随机小提示
     */
    function showRandomTip() {
        if (state.enabled) return; // 引导期间不显示
        
        var tip = tips[Math.floor(Math.random() * tips.length)];
        showTip(tip);
    }
    
    /**
     * 显示小提示
     * @param {string} text 提示文字
     */
    function showTip(text) {
        var existing = document.getElementById('tips-banner');
        if (existing) {
            existing.remove();
        }
        
        var banner = document.createElement('div');
        banner.id = 'tips-banner';
        banner.textContent = text;
        
        var container = document.getElementById('game-container');
        if (container) {
            container.appendChild(banner);
            
            // 5秒后自动移除
            setTimeout(function() {
                if (banner.parentNode) {
                    banner.remove();
                }
            }, 5000);
        }
    }
    
    // =========================================================
    // 局内引导步骤
    // =========================================================
    
    /**
     * 开始局内引导（首局开始时调用）
     */
    function startRunTutorial() {
        if (!state.enabled) return;
        if (state.step > 0) return; // 已经开始过了
        
        state.inRun = true;
        state.step = 1;
        
        show(
            '欢迎来到《搜打撤》！\n\n滑动屏幕控制行动：\n· 左右滑动：切换跑道\n· 上滑：跳跃越过低矮障碍\n· 下滑：滑铲钻过高障碍',
            '<span class="swipe-icon">👆</span><p>请尝试左右滑动</p>',
            false
        );
    }
    
    /**
     * 通知：玩家完成了左右滑动
     */
    function onSwipeLeftRight() {
        if (!state.enabled || !state.inRun) return;
        
        if (state.step === 1) {
            hide();
            state.step = 2;
            // 用底部提示代替遮罩
            showTip('👆 上滑跳跃，下滑滑铲');
        }
    }
    
    /**
     * 通知：玩家完成了上滑或下滑
     */
    function onSwipeUpDown() {
        if (!state.enabled || !state.inRun) return;
        
        if (state.step === 2) {
            hide();
            state.step = 3;
            // 操作引导完成，不再显示提示，让玩家自由游戏
        }
    }
    
    /**
     * 通知：遇到低矮障碍
     */
    function onLowObstacleApproach() {
        if (!state.enabled || !state.inRun) return;
        
        if (state.step === 3 || state.step === 4) {
            showTip('⬆️ 低矮障碍！上滑跳过');
            state.step = 4;
        }
    }
    
    /**
     * 通知：成功跳过低矮障碍
     */
    function onLowObstaclePassed() {
        if (!state.enabled || !state.inRun) return;
        
        if (state.step === 4) {
            state.step = 5;
        }
    }
    
    /**
     * 通知：遇到高障碍
     */
    function onHighObstacleApproach() {
        if (!state.enabled || !state.inRun) return;
        
        if (state.step === 5 || state.step === 6) {
            showTip('⬇️ 高障碍！下滑钻过');
            state.step = 6;
        }
    }
    
    /**
     * 通知：成功钻过高障碍
     */
    function onHighObstaclePassed() {
        if (!state.enabled || !state.inRun) return;
        
        if (state.step === 6) {
            state.step = 7;
        }
    }
    
    /**
     * 通知：发现宝箱
     */
    function onChestFound() {
        if (!state.enabled || !state.inRun) return;
        
        if (state.step >= 3 && state.step <= 7) {
            state.step = 8;
            // 用底部提示代替遮罩 - 更新为异步搜索文案
            showTip('📦 跑过物资箱即可自动搜索！');
        }
    }
    
    /**
     * 通知：开始搜索宝箱（异步模式）
     */
    function onSearchStart() {
        // 无论引导到哪一步，搜索开始时都要隐藏引导框
        hide();
        
        if (!state.enabled || !state.inRun) return;
        
        if (state.step >= 3 && state.step <= 8) {
            state.step = 9;
            // 异步搜索提示
            showTip('⏳ 左侧显示搜索进度，跑酷不中断！');
        }
    }
    
    /**
     * 通知：搜索完成，获得物资（异步模式）
     */
    function onLootShow() {
        // 先隐藏任何现有引导
        hide();
        
        if (!state.enabled || !state.inRun) return;
        
        if (state.step >= 3 && state.step <= 10) {
            state.step = 10;
            // 异步搜索完成提示
            showTip('✅ 物资已自动放入左侧背包！');
        }
    }
    
    /**
     * 通知：点击左侧背包查看详情
     */
    function onInventoryOpen() {
        hide();
        
        if (!state.enabled || !state.inRun) return;
        
        if (state.step >= 3 && state.step <= 11) {
            state.step = 11;
            // 首次查看迷你背包提示
            showTip('💡 点击物品可移至安全箱，死亡不掉落');
        }
    }
    
    /**
     * 通知：物品移入安全箱
     */
    function onItemMovedToSecure() {
        if (!state.enabled || !state.inRun) return;
        
        if (state.step === 11) {
            hide();
            state.step = 12;
        }
    }
    
    /**
     * 通知：发现撤离点
     */
    function onExtractionFound() {
        hide();
        
        if (!state.enabled || !state.inRun) return;
        
        if (state.step >= 3 && state.step <= 13) {
            state.step = 13;
            // 使用底部提示而不是遮罩
            showTip('💡 首次建议选择撤离，体验完整流程');
        }
    }
    
    /**
     * 通知：选择撤离
     */
    function onExtract() {
        if (!state.enabled || !state.inRun) return;
        
        if (state.step === 13) {
            hide();
            state.step = 14;
            state.inRun = false;
        }
    }
    
    // =========================================================
    // 局外引导步骤
    // =========================================================
    
    /**
     * 开始局外引导（进入安全屋时调用）
     */
    function startHubTutorial() {
        if (!state.enabled) return;
        if (state.step < 14) return; // 局内引导未完成
        if (state.inHub) return; // 已在进行
        
        state.inHub = true;
        state.step = 15;
        
        // 使用底部提示
        showTip('🏠 欢迎来到安全屋！可以整理物资、交易、准备下一局');
    }
    
    /**
     * 继续局外引导
     */
    function continueHubTutorial() {
        // 不再需要手动继续
    }
    
    /**
     * 通知：打开背包仓库
     */
    function onHubInventoryOpen() {
        if (!state.enabled || !state.inHub) return;
        
        if (state.step >= 15 && state.step <= 17) {
            state.step = 17;
            showTip('💼 这是你的长期仓库，物资不会因战斗失败而消失');
        }
    }
    
    /**
     * 通知：关闭背包仓库
     */
    function onHubInventoryClose() {
        if (!state.enabled || !state.inHub) return;
        
        if (state.step === 17) {
            state.step = 18;
        }
    }
    
    /**
     * 通知：打开交易市场
     */
    function onHubMarketOpen() {
        if (!state.enabled || !state.inHub) return;
        
        if (state.step >= 15 && state.step <= 19) {
            state.step = 19;
            showTip('🏪 在这里购买补给或出售物资换金币');
        }
    }
    
    /**
     * 通知：关闭交易市场
     */
    function onHubMarketClose() {
        if (!state.enabled || !state.inHub) return;
        
        if (state.step === 19) {
            state.step = 20;
        }
    }
    
    /**
     * 通知：开始下一局
     */
    function onStartNextRun() {
        if (!state.enabled) return;
        
        if (state.inHub && state.step >= 15) {
            complete();
        }
    }
    
    // 公开接口
    return {
        init: init,
        show: show,
        hide: hide,
        highlightElement: highlightElement,
        hideHighlight: hideHighlight,
        complete: complete,
        reset: reset,
        showRandomTip: showRandomTip,
        showTip: showTip,
        getState: function() { return state; },
        isEnabled: function() { return state.enabled; },
        getStep: function() { return state.step; },
        
        // 局内引导
        startRunTutorial: startRunTutorial,
        onSwipeLeftRight: onSwipeLeftRight,
        onSwipeUpDown: onSwipeUpDown,
        onLowObstacleApproach: onLowObstacleApproach,
        onLowObstaclePassed: onLowObstaclePassed,
        onHighObstacleApproach: onHighObstacleApproach,
        onHighObstaclePassed: onHighObstaclePassed,
        onChestFound: onChestFound,
        onSearchStart: onSearchStart,
        onLootShow: onLootShow,
        onInventoryOpen: onInventoryOpen,
        onItemMovedToSecure: onItemMovedToSecure,
        onExtractionFound: onExtractionFound,
        onExtract: onExtract,
        
        // 局外引导
        startHubTutorial: startHubTutorial,
        continueHubTutorial: continueHubTutorial,
        onHubInventoryOpen: onHubInventoryOpen,
        onHubInventoryClose: onHubInventoryClose,
        onHubMarketOpen: onHubMarketOpen,
        onHubMarketClose: onHubMarketClose,
        onStartNextRun: onStartNextRun
    };
})();

