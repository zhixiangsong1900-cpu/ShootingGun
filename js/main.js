/**
 * =========================================================
 * 搜打撤 - 3D跑酷射击游戏 主程序
 * main.js
 * =========================================================
 * 
 * 核心循环：
 * 1. 自动前进（跑酷）- 角色沿Z轴持续向前移动
 * 2. 自动射击 - 自动寻找前方敌人并发射子弹
 * 3. 搜打（战斗与搜集）- 击杀敌人获取升级
 * 4. 撤离点（撤）- 选择撤离或继续深入
 * 5. 难度递增 - 每次继续深入增加难度
 */

var Game = (function() {
    'use strict';
    
    // =========================================================
    // Three.js 核心对象
    // =========================================================
    var scene, camera, renderer;
    var clock;
    
    // =========================================================
    // 游戏状态
    // =========================================================
    var gameState = {
        phase: CONFIG.GAME_STATES.MENU,
        difficultyLevel: CONFIG.DIFFICULTY.START_LEVEL,
        lastSpawnZ: 0,
        lastExtractionZ: 0,
        running: false,
        // 慢动作效果
        slowMotion: false,
        slowMotionFactor: 1.0,
        slowMotionEndTime: 0
    };
    
    // =========================================================
    // 游戏对象
    // =========================================================
    var player = null;
    var enemies = [];
    var bullets = [];
    var chests = [];            // 宝箱（替代loots）
    var extractionPoints = [];
    var groundSegments = [];
    var pillars = [];           // 路灯/路标
    var explosions = [];        // 爆炸粒子
    var laneTextures = [];      // 跑道纹理（用于UV滚动）
    var chestParticles = [];    // 宝箱爆开粒子
    
    // =========================================================
    // 背包系统
    // =========================================================
    var inventory = [];              // 局内临时背包（死亡掉落）
    var secureContainer = [];        // 局内安全箱（死亡不掉落）
    var inventoryPersistent = [];    // 局外持久背包
    var selectedInvItem = null;      // 当前选中的物品
    var selectedInvIndex = -1;       // 当前选中的索引
    var selectedInvType = null;      // 'inventory' 或 'secure'
    
    // =========================================================
    // 持久化数据
    // =========================================================
    var persistentData = {
        totalGold: 0,
        totalRaids: 0,
        successfulExtractions: 0
    };
    
    // =========================================================
    // 市场系统
    // =========================================================
    var marketState = {
        selectedItem: null
    };
    
    // =========================================================
    // 搜索状态 - 异步搜索（边跑边搜）
    // =========================================================
    var searchState = {
        active: false,          // 是否有搜索进行中
        targetChest: null,      // 目标宝箱
        progress: 0,            // 搜索进度 0-1
        duration: 1.5,          // 搜索时长
        startTime: 0,
        pendingLoots: [],       // 待处理的战利品
        isSearching: false      // 搜索中标记
    };
    
    // =========================================================
    // UI 元素引用
    // =========================================================
    var ui = {
        hpFill: null,
        hpText: null,
        distanceText: null,
        goldText: null,
        difficultyText: null,
        startModal: null,
        upgradeModal: null,
        upgradeOptions: null,
        extractionModal: null,
        gameoverModal: null,
        gameoverTitle: null,
        finalDistance: null,
        finalKills: null,
        finalGold: null,
        finalDifficulty: null
    };
    
    // =========================================================
    // 初始化
    // =========================================================
    
    /**
     * 初始化游戏
     */
    function init() {
        console.log('[Game] 初始化开始');
        
        // 加载持久化数据
        loadData();
        
        // 初始化UI引用
        initUIReferences();
        
        // 初始化Three.js场景
        initScene();
        
        // 初始化光照
        initLights();
        
        // 初始化地面和跑道
        initGround();
        
        // 初始化输入系统
        Input.init();
        Input.setCallback('leftPress', onLeftPress);
        Input.setCallback('rightPress', onRightPress);
        Input.setCallback('jump', triggerJump);
        Input.setCallback('slide', triggerSlide);
        
        // 初始化新手引导系统
        Tutorial.init();
        
        // 初始化新增功能模块
        SceneManager.init(scene, groundSegments, pillars, laneTextures);
        WeaponSystem.init(scene);
        PlayerVisual.init(scene);
        EnemyVisual.init(scene);
        ChestVisual.init(scene);
        
        // 绑定UI按钮事件
        bindUIEvents();
        
        // 初始化时钟
        clock = new THREE.Clock();
        
        // 启动游戏循环
        animate();
        
        console.log('[Game] 初始化完成 - 金币:', persistentData.totalGold);
    }
    
    /**
     * 初始化UI元素引用
     */
    function initUIReferences() {
        ui.hpFill = document.getElementById('hp-fill');
        ui.hpText = document.getElementById('hp-text');
        ui.distanceText = document.getElementById('distance-text');
        ui.goldText = document.getElementById('gold-text');
        ui.difficultyText = document.getElementById('difficulty-text');
        ui.startModal = document.getElementById('start-modal');
        ui.upgradeModal = document.getElementById('upgrade-modal');
        ui.upgradeOptions = document.getElementById('upgrade-options');
        ui.extractionModal = document.getElementById('extraction-modal');
        ui.gameoverModal = document.getElementById('gameover-modal');
        ui.gameoverTitle = document.getElementById('gameover-title');
        ui.finalDistance = document.getElementById('final-distance');
        ui.finalKills = document.getElementById('final-kills');
        ui.finalGold = document.getElementById('final-gold');
        ui.finalDifficulty = document.getElementById('final-difficulty');
        
        // 左侧HUD - 异步搜索系统
        ui.leftHud = document.getElementById('left-hud');
        ui.searchPanel = document.getElementById('search-panel');
        ui.searchProgressMiniFill = document.getElementById('search-progress-mini-fill');
        ui.lootToast = document.getElementById('loot-toast');
        ui.lootToastIcon = document.getElementById('loot-toast-icon');
        ui.lootToastName = document.getElementById('loot-toast-name');
        ui.lootToastDesc = document.getElementById('loot-toast-desc');
        
        // 迷你背包
        ui.miniInventory = document.getElementById('mini-inventory');
        ui.miniInvGrid = document.getElementById('mini-inv-grid');
        ui.miniInvCount = document.getElementById('mini-inv-count');
        ui.miniSecure = document.getElementById('mini-secure');
        ui.miniSecureGrid = document.getElementById('mini-secure-grid');
        ui.miniSecureCount = document.getElementById('mini-secure-count');
        ui.miniTooltip = document.getElementById('mini-tooltip');
        ui.miniTooltipIcon = document.getElementById('mini-tooltip-icon');
        ui.miniTooltipName = document.getElementById('mini-tooltip-name');
        ui.miniTooltipDesc = document.getElementById('mini-tooltip-desc');
        ui.miniTooltipStats = document.getElementById('mini-tooltip-stats');
        
        // 旧版搜索UI（保留兼容但不再使用）
        ui.searchUI = document.getElementById('search-ui');
        ui.searchProgressFill = document.getElementById('search-progress-fill');
        ui.searchIcon = document.getElementById('search-icon');
        
        // 抽奖滚动UI（不再使用，改为即时Toast）
        ui.rollUI = document.getElementById('roll-ui');
        ui.rollSlots = [
            document.getElementById('roll-slot-1'),
            document.getElementById('roll-slot-2'),
            document.getElementById('roll-slot-3')
        ];
        ui.rollHint = document.getElementById('roll-hint');
        
        // 战利品UI
        ui.lootModal = document.getElementById('loot-modal');
        ui.lootItemsContainer = document.getElementById('loot-items-container');
        
        // 背包UI
        ui.inventoryModal = document.getElementById('inventory-modal');
        ui.inventoryGrid = document.getElementById('inventory-grid');
        ui.secureGrid = document.getElementById('secure-grid');
        ui.secureSlotsCount = document.getElementById('secure-slots-count');
        ui.backpackSlotsCount = document.getElementById('backpack-slots-count');
        ui.inventoryTooltip = document.getElementById('inventory-tooltip');
        ui.tooltipName = document.getElementById('tooltip-name');
        ui.tooltipDesc = document.getElementById('tooltip-desc');
        ui.tooltipStats = document.getElementById('tooltip-stats');
        ui.btnMoveItem = document.getElementById('btn-move-item');
        
        // 局外Hub UI
        ui.hubModal = document.getElementById('hub-modal');
        ui.hubGoldAmount = document.getElementById('hub-gold-amount');
        ui.hubRaids = document.getElementById('hub-raids');
        ui.hubExtractions = document.getElementById('hub-extractions');
        ui.hubItems = document.getElementById('hub-items');
        
        // 局外背包UI
        ui.hubInvModal = document.getElementById('hub-inventory-modal');
        ui.hubInvGold = document.getElementById('hub-inv-gold');
        ui.hubInvGrid = document.getElementById('hub-inventory-grid');
        ui.detailContent = document.getElementById('detail-content');
        ui.detailIcon = document.getElementById('detail-icon');
        ui.detailName = document.getElementById('detail-name');
        ui.detailRarity = document.getElementById('detail-rarity');
        ui.detailDesc = document.getElementById('detail-desc');
        ui.detailStats = document.getElementById('detail-stats');
        ui.detailSellPrice = document.getElementById('detail-sell-price');
        
        // 市场UI
        ui.hubMarketModal = document.getElementById('hub-market-modal');
        ui.hubMarketGold = document.getElementById('hub-market-gold');
        ui.marketGrid = document.getElementById('market-grid');
        ui.buyConfirmModal = document.getElementById('buy-confirm-modal');
        ui.confirmIcon = document.getElementById('confirm-icon');
        ui.confirmName = document.getElementById('confirm-name');
        ui.confirmDesc = document.getElementById('confirm-desc');
        ui.confirmPrice = document.getElementById('confirm-price');
        
        // 结算UI补充
        ui.finalItems = document.getElementById('final-items');
    }
    
    /**
     * 初始化Three.js场景
     */
    function initScene() {
        // 创建场景
        scene = new THREE.Scene();
        scene.background = new THREE.Color(CONFIG.VISUAL.BG_COLOR);
        scene.fog = new THREE.Fog(
            CONFIG.VISUAL.FOG_COLOR,
            CONFIG.VISUAL.FOG_NEAR,
            CONFIG.VISUAL.FOG_FAR
        );
        
        // 创建相机
        var container = document.getElementById('game-container');
        var width = container.clientWidth || CONFIG.SCREEN.WIDTH;
        var height = container.clientHeight || CONFIG.SCREEN.HEIGHT;
        var aspect = width / height;
        
        camera = new THREE.PerspectiveCamera(
            CONFIG.CAMERA.FOV,
            aspect,
            CONFIG.CAMERA.NEAR,
            CONFIG.CAMERA.FAR
        );
        
        // 创建渲染器
        var canvas = document.getElementById('game');
        renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true
        });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        // 设置初始相机位置（菜单状态下也能看到场景）
        camera.position.set(0, CONFIG.CAMERA.OFFSET_Y, CONFIG.CAMERA.OFFSET_Z);
        camera.lookAt(0, 1, CONFIG.CAMERA.LOOK_AHEAD);
        
        // 窗口大小改变时更新
        window.addEventListener('resize', onWindowResize);
        
        console.log('[Scene] 渲染器初始化完成:', width, 'x', height);
    }
    
    /**
     * 初始化光照
     */
    function initLights() {
        // 环境光（增强，提升整体亮度）
        var ambientLight = new THREE.AmbientLight(
            CONFIG.VISUAL.AMBIENT_LIGHT,
            CONFIG.VISUAL.AMBIENT_INTENSITY
        );
        scene.add(ambientLight);
        
        // 主方向光（从上方偏前照射，增强3D立体感）
        var dirLight = new THREE.DirectionalLight(
            CONFIG.VISUAL.DIR_LIGHT,
            CONFIG.VISUAL.DIR_INTENSITY
        );
        var dirPos = CONFIG.VISUAL.DIR_POSITION;
        dirLight.position.set(dirPos.x, dirPos.y, dirPos.z);
        scene.add(dirLight);
        
        // 补光（侧面蓝色光，增强层次感）
        var fillLight = new THREE.DirectionalLight(
            CONFIG.VISUAL.FILL_LIGHT,
            CONFIG.VISUAL.FILL_INTENSITY
        );
        fillLight.position.set(-8, 8, -5);
        scene.add(fillLight);
        
        // 底部反射光（模拟地面反射）
        var bottomLight = new THREE.DirectionalLight(0x335566, 0.3);
        bottomLight.position.set(0, -5, 5);
        scene.add(bottomLight);
    }
    
    /**
     * 创建纵向条纹纹理（程序化生成）
     */
    function createLaneTexture() {
        var canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 256;
        var ctx = canvas.getContext('2d');
        
        // 基础颜色
        ctx.fillStyle = '#4a6a7a';
        ctx.fillRect(0, 0, 64, 256);
        
        // 纵向条纹
        ctx.fillStyle = '#5a8090';
        for (var y = 0; y < 256; y += 32) {
            ctx.fillRect(0, y, 64, 16);
        }
        
        // 中心线
        ctx.fillStyle = '#6a9aa0';
        ctx.fillRect(28, 0, 8, 256);
        
        var texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(1, 10);
        
        return texture;
    }
    
    /**
     * 初始化地面和跑道
     */
    function initGround() {
        var segmentLength = CONFIG.LANE.LENGTH;
        var totalWidth = CONFIG.LANE.COUNT * CONFIG.LANE.SPACING + 4;
        
        // 创建多段地面实现无限滚动
        for (var i = 0; i < CONFIG.LANE.SEGMENTS; i++) {
            var groundGroup = new THREE.Group();
            var segmentLaneTextures = [];
            
            // 主地面
            var groundGeo = new THREE.PlaneGeometry(totalWidth, segmentLength);
            var groundMat = new THREE.MeshLambertMaterial({
                color: CONFIG.VISUAL.GROUND_COLOR
            });
            var ground = new THREE.Mesh(groundGeo, groundMat);
            ground.rotation.x = -Math.PI / 2;
            ground.position.y = 0;
            groundGroup.add(ground);
            
            // 跑道标记
            for (var lane = 0; lane < CONFIG.LANE.COUNT; lane++) {
                var laneX = Utils.getLaneX(lane);
                
                // 创建带纹理的跑道平面
                var laneGeo = new THREE.PlaneGeometry(CONFIG.LANE.WIDTH, segmentLength);
                var laneTexture = createLaneTexture();
                var laneMat = new THREE.MeshLambertMaterial({
                    map: laneTexture,
                    color: 0xffffff
                });
                var laneMesh = new THREE.Mesh(laneGeo, laneMat);
                laneMesh.rotation.x = -Math.PI / 2;
                laneMesh.position.set(laneX, 0.01, 0);
                groundGroup.add(laneMesh);
                
                // 保存纹理引用用于UV滚动
                segmentLaneTextures.push(laneTexture);
                
                // 跑道边线（发光效果）
                var lineGeo = new THREE.PlaneGeometry(0.15, segmentLength);
                var lineMat = new THREE.MeshBasicMaterial({
                    color: CONFIG.VISUAL.LANE_LINE_COLOR,
                    transparent: true,
                    opacity: 0.7
                });
                
                // 左边线
                var leftLine = new THREE.Mesh(lineGeo, lineMat);
                leftLine.rotation.x = -Math.PI / 2;
                leftLine.position.set(laneX - CONFIG.LANE.WIDTH / 2, 0.02, 0);
                groundGroup.add(leftLine);
                
                // 右边线
                var rightLine = new THREE.Mesh(lineGeo, lineMat);
                rightLine.rotation.x = -Math.PI / 2;
                rightLine.position.set(laneX + CONFIG.LANE.WIDTH / 2, 0.02, 0);
                groundGroup.add(rightLine);
            }
            
            // 设置地面段位置
            groundGroup.position.z = i * segmentLength;
            scene.add(groundGroup);
            groundSegments.push({
                group: groundGroup,
                length: segmentLength,
                textures: segmentLaneTextures
            });
            
            // 合并所有纹理到全局列表
            laneTextures = laneTextures.concat(segmentLaneTextures);
        }
        
        // 初始化路灯/路标
        initPillars();
    }
    
    /**
     * 初始化路灯/路标
     */
    function initPillars() {
        var totalLength = CONFIG.LANE.LENGTH * CONFIG.LANE.SEGMENTS;
        var spacing = CONFIG.VISUAL.PILLAR_SPACING;
        var outerX = (CONFIG.LANE.COUNT * CONFIG.LANE.SPACING) / 2 + 3;
        
        for (var z = 0; z < totalLength; z += spacing) {
            // 左侧路灯
            createPillar(-outerX, z);
            // 右侧路灯
            createPillar(outerX, z);
        }
    }
    
    /**
     * 创建单个路灯/路标
     */
    function createPillar(x, z) {
        var height = CONFIG.VISUAL.PILLAR_HEIGHT;
        var group = new THREE.Group();
        
        // 柱子主体
        var pillarGeo = new THREE.CylinderGeometry(0.15, 0.2, height, 6);
        var pillarMat = new THREE.MeshLambertMaterial({
            color: CONFIG.VISUAL.PILLAR_COLOR
        });
        var pillar = new THREE.Mesh(pillarGeo, pillarMat);
        pillar.position.y = height / 2;
        group.add(pillar);
        
        // 顶部灯光（发光球体）
        var lightGeo = new THREE.SphereGeometry(0.25, 8, 8);
        var lightMat = new THREE.MeshBasicMaterial({
            color: CONFIG.VISUAL.PILLAR_LIGHT_COLOR,
            transparent: true,
            opacity: 0.9
        });
        var light = new THREE.Mesh(lightGeo, lightMat);
        light.position.y = height + 0.2;
        group.add(light);
        
        group.position.set(x, 0, z);
        scene.add(group);
        
        pillars.push({
            group: group,
            light: light,
            baseZ: z
        });
    }
    
    /**
     * 绑定UI按钮事件
     */
    function bindUIEvents() {
        // 安全绑定函数
        function safeBind(id, callback) {
            var el = document.getElementById(id);
            if (el) {
                el.addEventListener('click', callback);
            } else {
                console.warn('[UI] 元素未找到:', id);
            }
        }
        
        // 开始游戏按钮
        safeBind('btn-start', startGame);
        
        // 撤离按钮
        safeBind('btn-extract', function() {
            Tutorial.onExtract();
            endGame(true);
        });
        
        // 继续深入按钮
        safeBind('btn-continue', continueGame);
        
        // 重新开始按钮
        safeBind('btn-restart-direct', restartGame);
        
        // 背包按钮
        safeBind('btn-inventory', toggleInventoryUI);
        
        // 关闭背包按钮
        safeBind('btn-close-inventory', closeInventoryUI);
        
        // 移动物品按钮（背包 <-> 安全箱）
        safeBind('btn-move-item', moveSelectedItem);
        
        // 加入背包按钮
        safeBind('btn-add-to-inventory', addLootToInventory);
        
        // 返回大厅按钮
        safeBind('btn-to-hub', goToHub);
        
        // Hub按钮
        safeBind('btn-hub-start', startGameFromHub);
        safeBind('btn-hub-inventory', openHubInventory);
        safeBind('btn-hub-market', openHubMarket);
        
        // 局外背包返回
        safeBind('btn-back-from-inv', closeHubInventory);
        
        // 出售物品
        safeBind('btn-sell-item', sellSelectedItem);
        
        // 市场返回
        safeBind('btn-back-from-market', closeHubMarket);
        
        // 购买确认/取消
        safeBind('btn-confirm-buy', confirmPurchase);
        safeBind('btn-cancel-buy', cancelPurchase);
        
        // 迷你背包物品移动按钮
        safeBind('btn-mini-to-secure', function() {
            // 通过onclick动态绑定，此处留空
        });
        
        // 点击其他区域关闭tooltip
        document.addEventListener('click', function(e) {
            var target = e.target;
            if (!target.closest('#mini-inventory') && 
                !target.closest('#mini-secure') && 
                !target.closest('#mini-tooltip')) {
                hideMiniTooltip();
            }
        });
    }
    
    // =========================================================
    // 游戏流程控制
    // =========================================================
    
    /**
     * 开始游戏
     */
    function startGame() {
        console.log('[Game] 开始游戏');
        
        // 隐藏开始界面
        ui.startModal.classList.add('hidden');
        
        // 重置游戏状态
        resetGame();
        
        // 创建玩家
        createPlayer();
        
        // 生成初始敌人
        spawnInitialEnemies();
        
        // 设置游戏状态
        gameState.phase = CONFIG.GAME_STATES.PLAYING;
        gameState.running = true;
        
        // 启用输入
        Input.setEnabled(true);
        
        // 启动新手引导（首局）
        Tutorial.startRunTutorial();
    }
    
    /**
     * 重置游戏状态
     */
    function resetGame() {
        // 清除所有游戏对象
        clearGameObjects();
        
        // 重置状态
        gameState.difficultyLevel = CONFIG.DIFFICULTY.START_LEVEL;
        gameState.lastSpawnZ = 0;
        gameState.lastExtractionZ = 0;
        
        // 更新UI
        updateUI();
    }
    
    /**
     * 清除所有游戏对象
     */
    function clearGameObjects() {
        // 清除玩家
        if (player) {
            if (player.mesh) {
                scene.remove(player.mesh);
            }
            if (player.shadow) {
                scene.remove(player.shadow);
            }
        }
        player = null;
        
        // 清除敌人
        enemies.forEach(function(enemy) {
            scene.remove(enemy.mesh);
        });
        enemies = [];
        
        // 清除子弹
        bullets.forEach(function(bullet) {
            scene.remove(bullet.mesh);
        });
        bullets = [];
        
        // 清除宝箱
        chests.forEach(function(chest) {
            scene.remove(chest.mesh);
        });
        chests = [];
        
        // 清除宝箱粒子
        chestParticles.forEach(function(p) {
            scene.remove(p.mesh);
        });
        chestParticles = [];
        
        // 清除撤离点
        extractionPoints.forEach(function(ep) {
            scene.remove(ep.group);
        });
        extractionPoints = [];
        
        // 清除爆炸粒子
        explosions.forEach(function(exp) {
            if (exp.particles) {
                WeaponSystem.cleanupExplosion(exp);
            } else if (exp.mesh) {
                scene.remove(exp.mesh);
            }
        });
        explosions = [];
        
        // 重置路灯位置
        pillars.forEach(function(pillar) {
            pillar.group.position.z = pillar.baseZ;
        });
        
        // 清空局内背包和安全箱
        inventory = [];
        secureContainer = [];
        selectedInvItem = null;
        selectedInvIndex = -1;
        selectedInvType = null;
        
        // 重置搜索状态
        searchState.active = false;
        searchState.targetChest = null;
        searchState.progress = 0;
        searchState.pendingLoot = null;
        
        // 重置新增系统
        SceneManager.reset();
        WeaponSystem.reset();
        PlayerVisual.reset();
        EnemyVisual.reset();
        ChestVisual.reset();
    }
    
    /**
     * 继续深入（撤离点选择继续）
     */
    function continueGame() {
        console.log('[Game] 继续深入');
        
        // 关闭撤离UI
        ui.extractionModal.classList.add('hidden');
        
        // 增加难度
        gameState.difficultyLevel++;
        
        // 切换场景
        SceneManager.loadNextScene();
        
        // 更新玩家外显等级
        var visualLevel = PlayerVisual.calculateLevel(gameState.difficultyLevel);
        PlayerVisual.applyLevelVisual(visualLevel);
        
        // 恢复游戏
        gameState.phase = CONFIG.GAME_STATES.PLAYING;
        gameState.running = true;
        
        // 启用输入
        Input.setEnabled(true);
        
        // 显示提示
        Utils.showToast('难度提升至 ' + gameState.difficultyLevel + ' 级！');
        
        // 更新UI
        updateUI();
    }
    
    /**
     * 结束游戏
     * @param {boolean} isExtracted 是否成功撤离
     */
    function endGame(isExtracted) {
        console.log('[Game] 游戏结束 - ' + (isExtracted ? '成功撤离' : '阵亡'));
        
        // 停止游戏
        gameState.phase = CONFIG.GAME_STATES.GAMEOVER;
        gameState.running = false;
        
        // 隐藏其他弹窗
        ui.upgradeModal.classList.add('hidden');
        ui.extractionModal.classList.add('hidden');
        ui.searchUI.classList.add('hidden');
        ui.rollUI.classList.add('hidden');
        
        // 增加金币到持久数据
        persistentData.totalGold += player.gold;
        
        // 更新结算界面
        var btnToHub = document.getElementById('btn-to-hub');
        var btnRestartDirect = document.getElementById('btn-restart-direct');
        
        var itemsSaved = 0;
        var itemsLost = 0;
        
        if (isExtracted) {
            ui.gameoverTitle.textContent = '✅ 成功撤离！';
            ui.gameoverTitle.className = 'success';
            
            // 增加成功撤离次数
            persistentData.successfulExtractions++;
            
            // 撤离成功 - 将所有物品（背包+安全箱）转移到局外背包
            var allItems = inventory.concat(secureContainer);
            allItems.forEach(function(item) {
                addToPersistentInventory(item);
            });
            itemsSaved = allItems.length;
            
            // 撤离成功 - 显示返回大厅按钮
            btnToHub.classList.remove('hidden');
            btnToHub.textContent = '返回大厅';
            btnRestartDirect.classList.add('hidden');
            
            console.log('[Game] 撤离成功，保存物品:', itemsSaved);
        } else {
            ui.gameoverTitle.textContent = '💀 你阵亡了';
            ui.gameoverTitle.className = 'failed';
            
            // 阵亡 - 只保留安全箱物品，背包物品全部丢失
            itemsLost = inventory.length;
            
            // 将安全箱物品转移到局外背包
            secureContainer.forEach(function(item) {
                addToPersistentInventory(item);
            });
            itemsSaved = secureContainer.length;
            
            // 清空本局背包（已丢失）
            inventory = [];
            
            btnToHub.classList.remove('hidden');
            btnToHub.textContent = '返回安全屋';
            btnRestartDirect.classList.add('hidden');
            
            console.log('[Game] 阵亡，丢失物品:', itemsLost, '保留安全箱物品:', itemsSaved);
        }
        
        // 保存持久数据
        saveData();
        
        ui.finalDistance.textContent = Math.floor(player.distance);
        ui.finalKills.textContent = player.kills;
        ui.finalGold.textContent = player.gold;
        
        // 显示保存/丢失物品数量
        if (isExtracted) {
            ui.finalItems.textContent = itemsSaved + ' (全部保存)';
        } else {
            ui.finalItems.textContent = itemsSaved + ' 保存 / ' + itemsLost + ' 丢失';
        }
        
        ui.finalDifficulty.textContent = gameState.difficultyLevel;
        
        // 显示结算界面
        ui.gameoverModal.classList.remove('hidden');
        
        // 禁用输入
        Input.setEnabled(false);
    }
    
    /**
     * 重新开始游戏
     */
    function restartGame() {
        // 隐藏结算界面
        ui.gameoverModal.classList.add('hidden');
        
        // 重新开始
        startGame();
    }
    
    // =========================================================
    // 玩家相关
    // =========================================================
    
    /**
     * 创建玩家
     */
    function createPlayer() {
        var size = CONFIG.PLAYER.SIZE;
        
        // 创建玩家几何体（胶囊形状近似）
        var bodyGeo = new THREE.BoxGeometry(size.WIDTH, size.HEIGHT * 0.7, size.DEPTH);
        var headGeo = new THREE.SphereGeometry(size.WIDTH * 0.5, 8, 8);
        
        var material = Loader.createMaterial(CONFIG.PLAYER.COLOR, {
            emissive: CONFIG.PLAYER.COLOR,
            emissiveIntensity: 0.2
        });
        
        var body = new THREE.Mesh(bodyGeo, material);
        var head = new THREE.Mesh(headGeo, material);
        head.position.y = size.HEIGHT * 0.5;
        
        // 组合玩家网格
        var playerMesh = new THREE.Group();
        playerMesh.add(body);
        playerMesh.add(head);
        
        // 创建跳跃阴影
        var shadowGeo = new THREE.CircleGeometry(0.6, 16);
        var shadowMat = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.3
        });
        var shadow = new THREE.Mesh(shadowGeo, shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.02;
        
        // 初始位置
        var startX = Utils.getLaneX(CONFIG.PLAYER.START_LANE);
        var baseY = size.HEIGHT / 2;
        playerMesh.position.set(startX, baseY, 0);
        
        scene.add(playerMesh);
        scene.add(shadow);
        
        // 玩家数据
        player = {
            mesh: playerMesh,
            shadow: shadow,
            laneIndex: CONFIG.PLAYER.START_LANE,
            targetLaneIndex: CONFIG.PLAYER.START_LANE,
            hp: CONFIG.PLAYER.MAX_HP,
            maxHp: CONFIG.PLAYER.MAX_HP,
            speed: CONFIG.PLAYER.BASE_SPEED,
            distance: 0,
            gold: 0,
            kills: 0,
            level: 1,               // 玩家等级（外显用）
            invincible: false,      // 无敌状态（背包界面时启用）
            // 跳跃/滑铲状态
            state: 'running',       // 'running' | 'jumping' | 'sliding'
            baseY: baseY,           // 地面高度
            verticalVelocity: 0,    // 垂直速度
            slideTimer: 0,          // 滑铲计时器
            originalScaleY: 1,      // 原始Y缩放
            weapon: {
                damage: CONFIG.WEAPON.BASE_DAMAGE,
                fireRate: CONFIG.WEAPON.BASE_FIRE_RATE,
                range: CONFIG.WEAPON.BASE_RANGE,
                lastShotTime: 0,
                level: 0            // 武器等级
            }
        };
        
        // 创建手持武器Mesh
        WeaponSystem.createWeaponMesh(player);
        
        // 绑定玩家到外显系统
        PlayerVisual.bindPlayer(player);
    }
    
    /**
     * 更新玩家
     * @param {number} delta 帧间隔时间
     */
    function updatePlayer(delta) {
        if (!player) return;
        
        // 应用慢动作效果
        var slowFactor = gameState.slowMotion ? gameState.slowMotionFactor : 1.0;
        var adjustedDelta = delta * slowFactor;
        
        // 计算当前难度下的速度（应用场景修正）
        var speedMultiplier = Math.pow(CONFIG.DIFFICULTY.SPEED_MULTIPLIER, gameState.difficultyLevel - 1);
        var sceneSpeedMod = SceneManager.getSpeedModifier();
        // 搜索时轻微减速（0.8倍速）
        var searchSpeedMod = searchState.isSearching ? 0.8 : 1.0;
        var currentSpeed = player.speed * speedMultiplier * sceneSpeedMod * searchSpeedMod;
        
        // 前进（应用慢动作）
        player.mesh.position.z += currentSpeed * adjustedDelta;
        player.distance += currentSpeed * adjustedDelta;
        
        // 平滑切换跑道（跑道切换不受慢动作影响太多，应用场景阻尼）
        var targetX = Utils.getLaneX(player.targetLaneIndex);
        var currentX = player.mesh.position.x;
        var sceneDamping = SceneManager.getDamping();
        var laneSpeed = CONFIG.PLAYER.LANE_SWITCH_SPEED * (slowFactor * 0.5 + 0.5) / sceneDamping;
        var newX = Utils.lerp(currentX, targetX, laneSpeed * delta);
        player.mesh.position.x = newX;
        
        // 换道时角色倾斜效果（地铁跑酷风格）
        var xDiff = targetX - currentX;
        var targetTilt = Utils.clamp(xDiff * 0.15, -0.3, 0.3);
        player.mesh.rotation.z = Utils.lerp(player.mesh.rotation.z, targetTilt, 8 * delta);
        
        // 更新当前跑道索引
        if (Math.abs(newX - targetX) < 0.1) {
            player.laneIndex = player.targetLaneIndex;
        }
        
        // ========== 跳跃/滑铲状态更新 ==========
        if (player.state === 'jumping') {
            // 跳跃状态：应用重力
            player.verticalVelocity += CONFIG.PLAYER.GRAVITY * adjustedDelta;
            player.mesh.position.y += player.verticalVelocity * adjustedDelta;
            
            // 落地检测
            if (player.mesh.position.y <= player.baseY) {
                player.mesh.position.y = player.baseY;
                player.verticalVelocity = 0;
                player.state = 'running';
            }
            
            // 更新阴影（跳跃时阴影变小变淡）
            if (player.shadow) {
                var jumpHeight = player.mesh.position.y - player.baseY;
                var shadowScale = Math.max(0.3, 1 - jumpHeight * 0.15);
                var shadowOpacity = Math.max(0.1, 0.3 - jumpHeight * 0.05);
                player.shadow.scale.set(shadowScale, shadowScale, shadowScale);
                player.shadow.material.opacity = shadowOpacity;
            }
        } else if (player.state === 'sliding') {
            // 滑铲状态：计时
            player.slideTimer -= adjustedDelta;
            
            // 滑铲时角色前倾
            player.mesh.rotation.x = Utils.lerp(player.mesh.rotation.x, 0.5, 10 * delta);
            
            if (player.slideTimer <= 0) {
                // 滑铲结束，恢复站立
                player.state = 'running';
                player.mesh.scale.y = player.originalScaleY;
                player.mesh.position.y = player.baseY;
                player.mesh.rotation.x = 0;
            }
        } else {
            // running 状态：确保保持在地面
            player.mesh.position.y = player.baseY;
            player.mesh.rotation.x = Utils.lerp(player.mesh.rotation.x, 0, 10 * delta);
            
            // 重置阴影
            if (player.shadow) {
                player.shadow.scale.set(1, 1, 1);
                player.shadow.material.opacity = 0.3;
            }
        }
        
        // 更新阴影位置
        if (player.shadow) {
            player.shadow.position.x = player.mesh.position.x;
            player.shadow.position.z = player.mesh.position.z;
        }
        
        // 自动射击（慢动作时射速也降低）
        autoShoot(slowFactor);
        
        // 更新相机
        updateCamera();
    }
    
    /**
     * 触发跳跃
     */
    function triggerJump() {
        if (!player) return;
        if (player.state !== 'running') return;
        
        player.state = 'jumping';
        player.verticalVelocity = CONFIG.PLAYER.JUMP_SPEED;
    }
    
    /**
     * 触发滑铲
     */
    function triggerSlide() {
        if (!player) return;
        if (player.state !== 'running') return;
        
        player.state = 'sliding';
        player.slideTimer = CONFIG.PLAYER.SLIDE_DURATION;
        
        // 压扁角色
        player.mesh.scale.y = CONFIG.PLAYER.SLIDE_SCALE_Y;
        player.mesh.position.y = player.baseY + CONFIG.PLAYER.SLIDE_Y_OFFSET;
    }
    
    /**
     * 更新相机位置
     */
    function updateCamera() {
        if (!player) return;
        
        var playerPos = player.mesh.position;
        
        // 相机位置：玩家后上方
        camera.position.x = playerPos.x * 0.3; // 轻微跟随X
        camera.position.y = playerPos.y + CONFIG.CAMERA.OFFSET_Y;
        camera.position.z = playerPos.z + CONFIG.CAMERA.OFFSET_Z;
        
        // 看向玩家前方
        camera.lookAt(
            playerPos.x * 0.5,
            playerPos.y + 1,
            playerPos.z + CONFIG.CAMERA.LOOK_AHEAD
        );
    }
    
    /**
     * 左移跑道
     */
    function onLeftPress() {
        if (!player || gameState.phase !== CONFIG.GAME_STATES.PLAYING) return;
        
        if (player.targetLaneIndex < CONFIG.LANE.COUNT - 1) {
            player.targetLaneIndex++;
        }
    }
    
    /**
     * 右移跑道
     */
    function onRightPress() {
        if (!player || gameState.phase !== CONFIG.GAME_STATES.PLAYING) return;
        
        if (player.targetLaneIndex > 0) {
            player.targetLaneIndex--;
        }
    }
    
    // =========================================================
    // 射击系统
    // =========================================================
    
    /**
     * 自动射击
     * @param {number} slowFactor 慢动作系数
     */
    function autoShoot(slowFactor) {
        if (!player) return;
        
        slowFactor = slowFactor || 1.0;
        
        var now = clock.getElapsedTime();
        var fireInterval = (1 / player.weapon.fireRate) / slowFactor; // 慢动作时射击间隔也变慢
        
        if (now - player.weapon.lastShotTime < fireInterval) return;
        
        // 寻找最近的敌人
        var target = findNearestEnemy();
        if (!target) return;
        
        // 发射子弹
        createBullet(target);
        player.weapon.lastShotTime = now;
        
        // 触发枪口闪光
        WeaponSystem.triggerMuzzleFlash(player);
    }
    
    /**
     * 寻找最近的敌人
     * @returns {Object|null} 敌人对象
     */
    function findNearestEnemy() {
        var playerPos = player.mesh.position;
        var nearestEnemy = null;
        var nearestDist = Infinity;
        
        for (var i = 0; i < enemies.length; i++) {
            var enemy = enemies[i];
            var enemyPos = enemy.mesh.position;
            
            // 只攻击前方的敌人
            if (enemyPos.z <= playerPos.z) continue;
            
            // 检查是否在射程内
            var dist = enemyPos.z - playerPos.z;
            if (dist > player.weapon.range) continue;
            
            // 检查是否在瞄准角度内
            var dx = Math.abs(enemyPos.x - playerPos.x);
            var angle = Math.atan2(dx, dist) * 180 / Math.PI;
            if (angle > CONFIG.WEAPON.AUTO_AIM_ANGLE) continue;
            
            if (dist < nearestDist) {
                nearestDist = dist;
                nearestEnemy = enemy;
            }
        }
        
        return nearestEnemy;
    }
    
    /**
     * 创建子弹
     * @param {Object} target 目标敌人
     */
    function createBullet(target) {
        var size = CONFIG.WEAPON.BULLET_SIZE;
        var length = CONFIG.WEAPON.BULLET_LENGTH;
        
        // 创建子弹组（射线形态）
        var bulletGroup = new THREE.Group();
        
        // 子弹头部（亮黄色球体）
        var headGeo = new THREE.SphereGeometry(size, 8, 8);
        var headMat = new THREE.MeshBasicMaterial({
            color: CONFIG.WEAPON.BULLET_COLOR
        });
        var head = new THREE.Mesh(headGeo, headMat);
        bulletGroup.add(head);
        
        // 子弹尾迹（拉长的圆柱体）
        var trailGeo = new THREE.CylinderGeometry(size * 0.5, size * 0.3, length, 6);
        var trailMat = new THREE.MeshBasicMaterial({
            color: CONFIG.WEAPON.BULLET_GLOW,
            transparent: true,
            opacity: 0.7
        });
        var trail = new THREE.Mesh(trailGeo, trailMat);
        trail.rotation.x = Math.PI / 2;
        trail.position.z = -length / 2;
        bulletGroup.add(trail);
        
        // 外发光效果
        var glowGeo = new THREE.SphereGeometry(size * 1.5, 6, 6);
        var glowMat = new THREE.MeshBasicMaterial({
            color: CONFIG.WEAPON.BULLET_COLOR,
            transparent: true,
            opacity: 0.3
        });
        var glow = new THREE.Mesh(glowGeo, glowMat);
        bulletGroup.add(glow);
        
        // 从玩家位置发射
        var startPos = player.mesh.position.clone();
        startPos.y += 1;
        bulletGroup.position.copy(startPos);
        
        // 计算方向
        var targetPos = target.mesh.position.clone();
        var direction = targetPos.sub(startPos).normalize();
        
        // 让子弹朝向目标
        bulletGroup.lookAt(target.mesh.position);
        
        scene.add(bulletGroup);
        
        bullets.push({
            mesh: bulletGroup,
            direction: direction,
            speed: CONFIG.WEAPON.BULLET_SPEED,
            damage: player.weapon.damage,
            alive: true,
            startZ: startPos.z
        });
    }
    
    /**
     * 更新子弹
     * @param {number} delta 帧间隔时间
     */
    function updateBullets(delta) {
        // 应用慢动作
        var slowFactor = gameState.slowMotion ? gameState.slowMotionFactor : 1.0;
        var adjustedDelta = delta * slowFactor;
        
        for (var i = bullets.length - 1; i >= 0; i--) {
            var bullet = bullets[i];
            
            if (!bullet.alive) {
                scene.remove(bullet.mesh);
                bullets.splice(i, 1);
                continue;
            }
            
            // 移动子弹（应用慢动作）
            bullet.mesh.position.x += bullet.direction.x * bullet.speed * adjustedDelta;
            bullet.mesh.position.y += bullet.direction.y * bullet.speed * adjustedDelta;
            bullet.mesh.position.z += bullet.direction.z * bullet.speed * adjustedDelta;
            
            // 检查是否超出射程
            if (bullet.mesh.position.z - bullet.startZ > player.weapon.range) {
                bullet.alive = false;
            }
        }
    }
    
    // =========================================================
    // 敌人系统
    // =========================================================
    
    /**
     * 生成初始敌人
     */
    function spawnInitialEnemies() {
        for (var z = 30; z < 100; z += CONFIG.ENEMY.SPAWN_INTERVAL) {
            spawnEnemyRow(z);
        }
        gameState.lastSpawnZ = 100;
    }
    
    /**
     * 生成敌人行
     * @param {number} z Z坐标
     */
    function spawnEnemyRow(z) {
        var pattern = CONFIG.ENEMY.ROW_PATTERN;
        var allLanes = [0, 1, 2];
        var laneCount;
        
        // 概率生成满排（引导玩家必须换道）
        if (Math.random() < pattern.FULL_ROW_CHANCE) {
            // 满排但留一个口
            laneCount = 2;
            // 随机移除一条跑道，留给玩家通过
            var gapLane = Utils.randomInt(0, 2);
            var lanes = allLanes.filter(function(l) { return l !== gapLane; });
            
            lanes.forEach(function(lane) {
                var isChaser = Math.random() < CONFIG.ENEMY.CHASER_CHANCE;
                createEnemy(lane, z, isChaser);
            });
        } else {
            // 普通生成：1-3个敌人
            laneCount = Utils.randomInt(pattern.MIN_PER_ROW, pattern.MAX_PER_ROW);
            var lanes = Utils.randomChoices(allLanes, laneCount);
            
            lanes.forEach(function(lane) {
                var isChaser = Math.random() < CONFIG.ENEMY.CHASER_CHANCE;
                createEnemy(lane, z, isChaser);
            });
        }
    }
    
    /**
     * 创建敌人
     * @param {number} laneIndex 跑道索引
     * @param {number} z Z坐标
     * @param {boolean} isChaser 是否为追踪型敌人
     */
    function createEnemy(laneIndex, z, isChaser) {
        var baseSize = CONFIG.ENEMY.SIZE;
        var enemyGroup = new THREE.Group();
        
        // 确定障碍类型（随机）
        var obstacleType = determineObstacleType();
        var typeConfig = CONFIG.ENEMY.OBSTACLE_TYPES[obstacleType.toUpperCase()];
        
        // 根据类型设置尺寸和颜色
        var enemyColor = isChaser ? CONFIG.ENEMY.CHASER_COLOR : typeConfig.COLOR;
        var height = typeConfig.HEIGHT || baseSize.HEIGHT;
        var size = {
            WIDTH: baseSize.WIDTH,
            HEIGHT: height,
            DEPTH: baseSize.DEPTH
        };
        
        // 根据障碍类型创建不同外观
        if (obstacleType === 'low') {
            // 矮障碍：可跳跃越过
            createLowObstacle(enemyGroup, size, enemyColor);
        } else if (obstacleType === 'high') {
            // 高障碍：可滑铲钻过
            createHighObstacle(enemyGroup, size, enemyColor, typeConfig.BOTTOM_GAP);
        } else {
            // full：完整障碍
            createFullObstacle(enemyGroup, size, enemyColor, isChaser);
        }
        
        // 位置
        var x = Utils.getLaneX(laneIndex);
        var yOffset = obstacleType === 'low' ? size.HEIGHT / 2 : 
                      obstacleType === 'high' ? size.HEIGHT / 2 + typeConfig.BOTTOM_GAP / 2 : 
                      size.HEIGHT / 2;
        enemyGroup.position.set(x, yOffset, z);
        
        scene.add(enemyGroup);
        
        // 计算难度加成后的血量
        var hpMultiplier = Math.pow(CONFIG.DIFFICULTY.HP_MULTIPLIER, gameState.difficultyLevel - 1);
        var baseHp = isChaser ? CONFIG.ENEMY.BASE_HP * 1.5 : CONFIG.ENEMY.BASE_HP;
        var enemyHp = Math.floor(baseHp * hpMultiplier);
        
        enemies.push({
            mesh: enemyGroup,
            body: enemyGroup.children[0],
            material: enemyGroup.children[0].material,
            originalColor: enemyColor,
            laneIndex: laneIndex,
            hp: enemyHp,
            maxHp: enemyHp,
            size: size,
            isChaser: isChaser || false,
            obstacleType: obstacleType  // 新增：障碍类型
        });
    }
    
    /**
     * 确定障碍类型
     */
    function determineObstacleType() {
        var rand = Math.random();
        var types = CONFIG.ENEMY.OBSTACLE_TYPES;
        
        if (rand < types.LOW.CHANCE) {
            return 'low';
        } else if (rand < types.LOW.CHANCE + types.HIGH.CHANCE) {
            return 'high';
        } else {
            return 'full';
        }
    }
    
    /**
     * 创建矮障碍（可跳跃）
     */
    function createLowObstacle(group, size, color) {
        // 矮方块
        var geo = new THREE.BoxGeometry(size.WIDTH, size.HEIGHT, size.DEPTH);
        var mat = new THREE.MeshLambertMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.3
        });
        var body = new THREE.Mesh(geo, mat);
        group.add(body);
        
        // 顶部警示条纹
        var stripeGeo = new THREE.BoxGeometry(size.WIDTH + 0.1, 0.15, size.DEPTH + 0.1);
        var stripeMat = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.8
        });
        var stripe = new THREE.Mesh(stripeGeo, stripeMat);
        stripe.position.y = size.HEIGHT / 2;
        group.add(stripe);
        
        // 边缘高亮
        var edgesGeo = new THREE.EdgesGeometry(geo);
        var edgesMat = new THREE.LineBasicMaterial({ color: 0xffcc00 });
        var edges = new THREE.LineSegments(edgesGeo, edgesMat);
        group.add(edges);
    }
    
    /**
     * 创建高障碍（可滑铲钻过）
     */
    function createHighObstacle(group, size, color, bottomGap) {
        // 上方横杆
        var barHeight = size.HEIGHT - bottomGap;
        var geo = new THREE.BoxGeometry(size.WIDTH * 1.5, barHeight, size.DEPTH * 0.5);
        var mat = new THREE.MeshLambertMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.4
        });
        var body = new THREE.Mesh(geo, mat);
        body.position.y = barHeight / 2;
        group.add(body);
        
        // 两侧支柱
        var pillarGeo = new THREE.CylinderGeometry(0.15, 0.15, size.HEIGHT + bottomGap, 8);
        var pillarMat = new THREE.MeshLambertMaterial({ color: 0x666688 });
        
        var leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
        leftPillar.position.set(-size.WIDTH * 0.7, -(size.HEIGHT + bottomGap) / 2 + barHeight / 2, 0);
        group.add(leftPillar);
        
        var rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
        rightPillar.position.set(size.WIDTH * 0.7, -(size.HEIGHT + bottomGap) / 2 + barHeight / 2, 0);
        group.add(rightPillar);
        
        // 底部警示发光条
        var warningGeo = new THREE.BoxGeometry(size.WIDTH * 1.5, 0.1, size.DEPTH * 0.6);
        var warningMat = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.6
        });
        var warning = new THREE.Mesh(warningGeo, warningMat);
        warning.position.y = -barHeight / 2 + 0.1;
        group.add(warning);
    }
    
    /**
     * 创建完整障碍（必须换道/射击）
     */
    function createFullObstacle(group, size, color, isChaser) {
        // 主体
        var geo = new THREE.BoxGeometry(size.WIDTH, size.HEIGHT, size.DEPTH);
        var mat = new THREE.MeshLambertMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: isChaser ? 0.5 : 0.3
        });
        var body = new THREE.Mesh(geo, mat);
        group.add(body);
        
        // 边缘高亮框
        var edgesGeo = new THREE.EdgesGeometry(geo);
        var edgesMat = new THREE.LineBasicMaterial({
            color: isChaser ? 0xff4444 : 0xffaaaa
        });
        var edges = new THREE.LineSegments(edgesGeo, edgesMat);
        group.add(edges);
        
        // 顶部发光标记
        var markerGeo = new THREE.SphereGeometry(isChaser ? 0.3 : 0.2, 6, 6);
        var markerMat = new THREE.MeshBasicMaterial({
            color: isChaser ? 0xff0000 : 0xff6666,
            transparent: true,
            opacity: 0.9
        });
        var marker = new THREE.Mesh(markerGeo, markerMat);
        marker.position.y = size.HEIGHT / 2 + 0.3;
        group.add(marker);
        
        // 追踪型敌人添加警示
        if (isChaser) {
            var warningGeo = new THREE.ConeGeometry(0.3, 0.5, 4);
            var warningMat = new THREE.MeshBasicMaterial({
                color: 0xff0000,
                transparent: true,
                opacity: 0.7
            });
            var warning = new THREE.Mesh(warningGeo, warningMat);
            warning.position.y = size.HEIGHT / 2 + 0.8;
            warning.rotation.x = Math.PI;
            group.add(warning);
        }
    }
    
    /**
     * 更新敌人
     * @param {number} delta 帧间隔时间
     */
    function updateEnemies(delta) {
        if (!player) return;
        
        // 应用慢动作
        var slowFactor = gameState.slowMotion ? gameState.slowMotionFactor : 1.0;
        var adjustedDelta = delta * slowFactor;
        
        var playerZ = player.mesh.position.z;
        var playerX = player.mesh.position.x;
        
        for (var i = enemies.length - 1; i >= 0; i--) {
            var enemy = enemies[i];
            
            if (enemy.isChaser) {
                // 追踪型敌人：向玩家移动
                var dx = playerX - enemy.mesh.position.x;
                var dz = playerZ - enemy.mesh.position.z;
                var dist = Math.sqrt(dx * dx + dz * dz);
                
                if (dist > 0.5) {
                    // 向玩家方向移动（应用慢动作）
                    var chaseSpeed = CONFIG.ENEMY.CHASE_SPEED * adjustedDelta;
                    enemy.mesh.position.x += (dx / dist) * chaseSpeed * 0.3; // X方向移动较慢
                    enemy.mesh.position.z += (dz / dist) * chaseSpeed;
                }
                
                // 追踪敌人的标记脉动
                var pulseScale = 1 + Math.sin(clock.getElapsedTime() * 8) * 0.2;
                if (enemy.mesh.children[3]) { // warning cone
                    enemy.mesh.children[3].scale.set(pulseScale, pulseScale, pulseScale);
                }
            } else {
                // 普通敌人：缓慢向玩家后方移动（应用慢动作）
                enemy.mesh.position.z -= CONFIG.ENEMY.BASE_SPEED * adjustedDelta;
            }
            
            // 检查是否被玩家超过（清理）
            if (enemy.mesh.position.z < playerZ - 20) {
                scene.remove(enemy.mesh);
                enemies.splice(i, 1);
            }
        }
        
        // 生成新敌人（应用场景修正）
        var sceneEnemyMod = SceneManager.getEnemySpawnModifier();
        var spawnInterval = CONFIG.ENEMY.SPAWN_INTERVAL * 
            Math.pow(CONFIG.DIFFICULTY.SPAWN_MULTIPLIER, gameState.difficultyLevel - 1) / sceneEnemyMod;
        
        while (gameState.lastSpawnZ < playerZ + CONFIG.ENEMY.SPAWN_DISTANCE) {
            gameState.lastSpawnZ += spawnInterval;
            spawnEnemyRow(gameState.lastSpawnZ);
        }
    }
    
    /**
     * 敌人受伤
     * @param {Object} enemy 敌人对象
     * @param {number} damage 伤害值
     */
    function damageEnemy(enemy, damage) {
        enemy.hp -= damage;
        
        // 使用新的闪白效果系统
        EnemyVisual.triggerHitFlash(enemy);
        
        // 创建击中特效
        WeaponSystem.createHitEffect(enemy.mesh.position.clone(), enemy.originalColor);
        
        // 击退效果
        enemy.mesh.position.z += CONFIG.EFFECTS.HIT_KNOCKBACK;
        
        if (enemy.hp <= 0) {
            killEnemy(enemy);
        }
    }
    
    /**
     * 击杀敌人
     * @param {Object} enemy 敌人对象
     */
    function killEnemy(enemy) {
        // 增加击杀数和金币
        player.kills++;
        player.gold += CONFIG.ENEMY.KILL_GOLD;
        
        // 使用新的击杀爆炸特效系统
        var explosion = WeaponSystem.createKillExplosion(enemy.mesh.position.clone(), enemy.originalColor);
        if (explosion) {
            explosions.push(explosion);
        }
        
        // 概率掉落宝箱
        if (Math.random() < CONFIG.CHEST.SPAWN_CHANCE) {
            createChest(enemy.mesh.position.clone());
        }
        
        // 移除敌人
        var index = enemies.indexOf(enemy);
        if (index > -1) {
            scene.remove(enemy.mesh);
            enemies.splice(index, 1);
        }
    }
    
    /**
     * 创建爆炸粒子效果（保留旧接口兼容）
     * @param {THREE.Vector3} position 位置
     */
    function createExplosion(position) {
        // 使用新的武器系统创建爆炸
        var explosion = WeaponSystem.createKillExplosion(position, CONFIG.EFFECTS.EXPLOSION_COLOR);
        if (explosion) {
            explosions.push(explosion);
        }
    }
    
    /**
     * 更新爆炸粒子
     * @param {number} delta 帧间隔时间
     */
    function updateExplosions(delta) {
        for (var i = explosions.length - 1; i >= 0; i--) {
            var exp = explosions[i];
            
            // 使用新系统更新爆炸
            if (exp.particles) {
                var alive = WeaponSystem.updateExplosion(exp, delta);
                if (!alive) {
                    WeaponSystem.cleanupExplosion(exp);
                    explosions.splice(i, 1);
                }
            } else {
                // 兼容旧爆炸格式
                var now = clock.getElapsedTime();
                var elapsed = now - (exp.startTime || 0);
                var progress = elapsed / (exp.duration || 0.3);
                
                if (progress >= 1) {
                    if (exp.mesh) scene.remove(exp.mesh);
                    explosions.splice(i, 1);
                } else if (exp.mesh) {
                    var scale = 1 + progress * ((exp.maxScale || 3) - 1);
                    exp.mesh.scale.set(scale, scale, scale);
                    if (exp.material) exp.material.opacity = 1 - progress;
                }
            }
        }
    }
    
    // =========================================================
    // 战利品系统
    // =========================================================
    
    // =========================================================
    // 宝箱系统
    // =========================================================
    
    /**
     * 生成随机稀有度（根据深入程度调整概率）
     * @returns {string}
     */
    function rollRarity() {
        var roll = Math.random();
        
        // 根据当前难度等级获取对应的概率表
        var depthIndex = Math.min(
            gameState.difficultyLevel - 1,
            CONFIG.CHEST.RARITY_CHANCES_BY_DEPTH.length - 1
        );
        var chances = CONFIG.CHEST.RARITY_CHANCES_BY_DEPTH[depthIndex];
        
        // 从高稀有度开始判定
        if (roll < chances.epic) return 'epic';
        if (roll < chances.epic + chances.rare) return 'rare';
        if (roll < chances.epic + chances.rare + chances.uncommon) return 'uncommon';
        return 'common';
    }
    
    /**
     * 生成随机战利品
     * @returns {Object}
     */
    function generateRandomLoot() {
        var rarity = rollRarity();
        var templates = CONFIG.LOOT_TEMPLATES[rarity];
        var template = Utils.randomChoice(templates);
        
        // 根据深度计算出售价格加成
        var depthMultiplier = 1 + (gameState.difficultyLevel - 1) * 0.2;
        var sellPrice = Math.floor((template.sellPrice || 20) * depthMultiplier);
        
        return {
            name: template.name,
            rarity: rarity,
            icon: template.icon,
            description: template.desc,
            stats: Object.assign({}, template.stats),
            sellPrice: sellPrice
        };
    }
    
    /**
     * 创建宝箱（统一神秘外观，不透露稀有度）
     * @param {THREE.Vector3} position 位置
     */
    function createChest(position) {
        var size = CONFIG.CHEST.SIZE;
        var chestGroup = new THREE.Group();
        
        // 统一的神秘宝箱颜色
        var baseColor = CONFIG.CHEST.BASE_COLOR;
        var glowColor = CONFIG.CHEST.GLOW_COLOR;
        
        // 宝箱底座
        var baseGeo = new THREE.BoxGeometry(size, size * 0.6, size * 0.8);
        var baseMat = new THREE.MeshLambertMaterial({
            color: baseColor,
            emissive: glowColor,
            emissiveIntensity: 0.2
        });
        var base = new THREE.Mesh(baseGeo, baseMat);
        chestGroup.add(base);
        
        // 宝箱盖子
        var lidGeo = new THREE.BoxGeometry(size * 1.05, size * 0.3, size * 0.85);
        var lidMat = new THREE.MeshLambertMaterial({
            color: 0xaa8833,
            emissive: glowColor,
            emissiveIntensity: 0.3
        });
        var lid = new THREE.Mesh(lidGeo, lidMat);
        lid.position.y = size * 0.45;
        chestGroup.add(lid);
        
        // 发光边框
        var edgesGeo = new THREE.EdgesGeometry(baseGeo);
        var edgesMat = new THREE.LineBasicMaterial({ color: glowColor });
        var edges = new THREE.LineSegments(edgesGeo, edgesMat);
        chestGroup.add(edges);
        
        // 顶部神秘问号指示
        var indicatorGeo = new THREE.SphereGeometry(0.2, 8, 8);
        var indicatorMat = new THREE.MeshBasicMaterial({
            color: glowColor,
            transparent: true,
            opacity: 0.8
        });
        var indicator = new THREE.Mesh(indicatorGeo, indicatorMat);
        indicator.position.y = size * 0.7;
        chestGroup.add(indicator);
        
        position.y = size * 0.3;
        chestGroup.position.copy(position);
        
        scene.add(chestGroup);
        
        chests.push({
            mesh: chestGroup,
            baseMaterial: baseMat,
            lidMaterial: lidMat,
            indicator: indicator,
            size: size,
            baseY: position.y,
            pulsePhase: Math.random() * Math.PI * 2
        });
    }
    
    /**
     * 更新宝箱
     * @param {number} delta 帧间隔时间
     */
    function updateChests(delta) {
        if (!player) return;
        
        var playerZ = player.mesh.position.z;
        var time = clock.getElapsedTime();
        
        for (var i = chests.length - 1; i >= 0; i--) {
            var chest = chests[i];
            
            // 旋转动画
            chest.mesh.rotation.y += delta * 1.5;
            
            // 浮动动画
            var floatOffset = Math.sin(time * 3 + chest.pulsePhase) * 0.1;
            chest.mesh.position.y = chest.baseY + floatOffset;
            
            // 脉冲发光
            var pulse = 0.3 + Math.sin(time * 4 + chest.pulsePhase) * 0.2;
            chest.baseMaterial.emissiveIntensity = pulse;
            chest.lidMaterial.emissiveIntensity = pulse + 0.1;
            chest.indicator.material.opacity = 0.6 + Math.sin(time * 5) * 0.4;
            
            // 清理超过的宝箱
            if (chest.mesh.position.z < playerZ - 15) {
                scene.remove(chest.mesh);
                chests.splice(i, 1);
            }
        }
        
        // 更新宝箱爆开粒子
        updateChestParticles(delta);
    }
    
    /**
     * 随机生成物品数量
     * @returns {number}
     */
    function rollItemCount() {
        var roll = Math.random();
        var chances = CONFIG.CHEST.ITEM_COUNT_CHANCES;
        
        if (roll < chances[1]) return 1;
        if (roll < chances[1] + chances[2]) return 2;
        return 3;
    }
    
    /**
     * 开始搜索宝箱 - 异步模式（不暂停游戏）
     * @param {Object} chest 宝箱对象
     */
    function startSearching(chest) {
        // 如果已有搜索进行中，忽略
        if (searchState.isSearching) return;
        
        // 设置搜索状态
        searchState.active = true;
        searchState.isSearching = true;
        searchState.targetChest = chest;
        searchState.progress = 0;
        searchState.startTime = clock.getElapsedTime();
        searchState.duration = CONFIG.CHEST.SEARCH_DURATION;
        searchState.pendingLoots = [];
        
        // 不再切换游戏状态！保持PLAYING状态
        // gameState.phase = CONFIG.GAME_STATES.SEARCHING; // 删除
        
        // 显示左侧搜索面板
        if (ui.searchPanel) {
            ui.searchPanel.classList.remove('hidden');
            ui.searchProgressMiniFill.style.width = '0%';
        }
        
        // 立即销毁宝箱Mesh（变成"已拾取"状态）
        var chestIndex = chests.indexOf(chest);
        if (chestIndex > -1) {
            createChestExplosion(chest);
            scene.remove(chest.mesh);
            chests.splice(chestIndex, 1);
        }
        
        // 通知引导系统
        Tutorial.onSearchStart();
        
        console.log('[Game] 开始异步搜索宝箱');
    }
    
    /**
     * 更新搜索进度 - 异步模式（在主循环中调用）
     * @param {number} delta 帧间隔时间
     */
    function updateSearchProgress(delta) {
        if (!searchState.isSearching) return;
        
        var elapsed = clock.getElapsedTime() - searchState.startTime;
        searchState.progress = Math.min(elapsed / searchState.duration, 1);
        
        // 更新左侧进度条
        if (ui.searchProgressMiniFill) {
            ui.searchProgressMiniFill.style.width = (searchState.progress * 100) + '%';
        }
        
        // 搜索完成
        if (searchState.progress >= 1) {
            completeSearchAsync();
        }
    }
    
    /**
     * 完成搜索 - 异步模式（直接给物品，用Toast提示）
     */
    function completeSearchAsync() {
        // 隐藏搜索面板
        if (ui.searchPanel) {
            ui.searchPanel.classList.add('hidden');
        }
        
        // 决定物品数量
        var itemCount = rollItemCount();
        var loots = [];
        
        // 生成随机物品
        for (var i = 0; i < itemCount; i++) {
            loots.push(generateRandomLoot());
        }
        
        // 直接添加到背包
        loots.forEach(function(item) {
            addItemToRunInventory(item);
        });
        
        // 显示获取提示Toast
        showLootToast(loots);
        
        // 更新迷你背包显示
        updateMiniInventory();
        
        // 通知引导系统
        Tutorial.onLootShow();
        
        // 重置搜索状态
        searchState.active = false;
        searchState.isSearching = false;
        searchState.targetChest = null;
        searchState.progress = 0;
        
        console.log('[Game] 异步搜索完成 - 获得物品:', itemCount);
    }
    
    /**
     * 添加物品到局内背包
     * @param {Object} item 物品对象
     */
    function addItemToRunInventory(item) {
        // 先尝试添加到普通背包
        if (inventory.length < CONFIG.INVENTORY.MAX_SLOTS) {
            inventory.push(item);
        } else if (secureContainer.length < CONFIG.INVENTORY.SECURE_SLOTS) {
            // 背包满了，尝试安全箱
            secureContainer.push(item);
        } else {
            // 都满了，提示用户
            Utils.showToast('背包已满！');
        }
    }
    
    /**
     * 显示物资获取Toast
     * @param {Array} loots 物品数组
     */
    function showLootToast(loots) {
        if (!ui.lootToast || loots.length === 0) return;
        
        // 显示第一个物品
        var item = loots[0];
        ui.lootToastIcon.textContent = item.icon;
        ui.lootToastName.textContent = item.name;
        ui.lootToastDesc.textContent = item.description || '';
        
        // 应用稀有度样式
        ui.lootToast.className = 'rarity-' + item.rarity;
        ui.lootToast.classList.remove('hidden');
        
        // 如果有多个物品，显示数量
        if (loots.length > 1) {
            ui.lootToastDesc.textContent = '+' + loots.length + ' 件物资';
        }
        
        // 触发角色发光（稀有物品）
        if (item.rarity === 'rare' || item.rarity === 'epic') {
            PlayerVisual.onRareLootPickup(item.rarity);
        }
        
        // 3秒后自动隐藏
        setTimeout(function() {
            if (ui.lootToast) {
                ui.lootToast.classList.add('hidden');
            }
        }, 3000);
    }
    
    /**
     * 完成搜索（旧版，保留兼容）
     */
    function completeSearch() {
        completeSearchAsync();
    }
    
    /**
     * 更新迷你背包显示
     */
    function updateMiniInventory() {
        if (!ui.miniInvGrid) return;
        
        // 清空网格
        ui.miniInvGrid.innerHTML = '';
        ui.miniSecureGrid.innerHTML = '';
        
        // 更新数量显示
        ui.miniInvCount.textContent = inventory.length + '/' + CONFIG.INVENTORY.MAX_SLOTS;
        ui.miniSecureCount.textContent = secureContainer.length + '/' + CONFIG.INVENTORY.SECURE_SLOTS;
        
        // 填充普通背包格子（最多显示8个）
        for (var i = 0; i < 8; i++) {
            var slot = document.createElement('div');
            slot.className = 'mini-slot';
            
            if (i < inventory.length) {
                var item = inventory[i];
                slot.textContent = item.icon;
                slot.className += ' rarity-' + item.rarity;
                slot.dataset.index = i;
                slot.dataset.type = 'inventory';
                slot.addEventListener('click', onMiniSlotClick);
            } else {
                slot.className += ' empty';
            }
            
            ui.miniInvGrid.appendChild(slot);
        }
        
        // 填充安全箱格子（最多显示4个）
        for (var j = 0; j < 4; j++) {
            var secSlot = document.createElement('div');
            secSlot.className = 'mini-slot';
            
            if (j < secureContainer.length) {
                var secItem = secureContainer[j];
                secSlot.textContent = secItem.icon;
                secSlot.className += ' rarity-' + secItem.rarity;
                secSlot.dataset.index = j;
                secSlot.dataset.type = 'secure';
                secSlot.addEventListener('click', onMiniSlotClick);
            } else {
                secSlot.className += ' empty';
            }
            
            ui.miniSecureGrid.appendChild(secSlot);
        }
    }
    
    /**
     * 迷你背包格子点击事件
     */
    function onMiniSlotClick(e) {
        var slot = e.currentTarget;
        var index = parseInt(slot.dataset.index);
        var type = slot.dataset.type;
        
        // 获取物品
        var item = type === 'inventory' ? inventory[index] : secureContainer[index];
        if (!item) return;
        
        // 清除其他选中状态
        var allSlots = document.querySelectorAll('.mini-slot');
        allSlots.forEach(function(s) { s.classList.remove('selected'); });
        slot.classList.add('selected');
        
        // 显示tooltip
        showMiniTooltip(item, type, index, slot);
    }
    
    /**
     * 显示迷你物品详情tooltip
     */
    function showMiniTooltip(item, type, index, slotElement) {
        if (!ui.miniTooltip) return;
        
        ui.miniTooltipIcon.textContent = item.icon;
        ui.miniTooltipName.textContent = item.name;
        ui.miniTooltipName.className = 'rarity-' + item.rarity;
        ui.miniTooltipDesc.textContent = item.description || '';
        
        // 属性
        var statsHtml = '';
        if (item.stats) {
            Object.keys(item.stats).forEach(function(key) {
                var value = item.stats[key];
                if (typeof value === 'number') {
                    if (value < 1) value = '+' + Math.floor(value * 100) + '%';
                    else value = '+' + value;
                }
                statsHtml += '<div>' + key + ': ' + value + '</div>';
            });
        }
        ui.miniTooltipStats.innerHTML = statsHtml;
        
        // 更新按钮文本
        var btnMove = document.getElementById('btn-mini-to-secure');
        if (btnMove) {
            if (type === 'inventory') {
                btnMove.textContent = '→安全箱';
                btnMove.onclick = function() { moveMiniItem(index, 'inventory', 'secure'); };
            } else {
                btnMove.textContent = '→背包';
                btnMove.onclick = function() { moveMiniItem(index, 'secure', 'inventory'); };
            }
        }
        
        // 定位tooltip
        ui.miniTooltip.classList.remove('hidden');
        
        // 保存当前选中
        selectedInvIndex = index;
        selectedInvType = type;
    }
    
    /**
     * 隐藏迷你tooltip
     */
    function hideMiniTooltip() {
        if (ui.miniTooltip) {
            ui.miniTooltip.classList.add('hidden');
        }
        var allSlots = document.querySelectorAll('.mini-slot');
        allSlots.forEach(function(s) { s.classList.remove('selected'); });
    }
    
    /**
     * 移动迷你背包物品
     */
    function moveMiniItem(index, fromType, toType) {
        var fromArr = fromType === 'inventory' ? inventory : secureContainer;
        var toArr = toType === 'inventory' ? inventory : secureContainer;
        var maxSlots = toType === 'inventory' ? CONFIG.INVENTORY.MAX_SLOTS : CONFIG.INVENTORY.SECURE_SLOTS;
        
        if (toArr.length >= maxSlots) {
            Utils.showToast(toType === 'inventory' ? '背包已满' : '安全箱已满');
            return;
        }
        
        var item = fromArr.splice(index, 1)[0];
        toArr.push(item);
        
        hideMiniTooltip();
        updateMiniInventory();
        
        Utils.showToast(item.name + ' 已移至' + (toType === 'secure' ? '安全箱' : '背包'));
    }
    
    /**
     * 开始抽奖滚动动画
     */
    function startRolling() {
        searchState.rollPhase = true;
        searchState.rollStartTime = clock.getElapsedTime();
        searchState.revealedCount = 0;
        
        // 显示滚动UI
        ui.rollUI.classList.remove('hidden');
        
        // 初始化槽位
        var icons = ['📦', '💎', '⚔️', '🛡️', '💊', '🔫', '⭐', '🎯'];
        for (var i = 0; i < 3; i++) {
            var slot = ui.rollSlots[i];
            slot.className = 'roll-slot';
            slot.innerHTML = '<div class="slot-spinner">' + Utils.randomChoice(icons) + '</div>';
            
            if (i < searchState.rollItemCount) {
                slot.classList.add('rolling');
            } else {
                slot.classList.add('empty');
            }
        }
        
        ui.rollHint.textContent = '鉴定中...';
    }
    
    /**
     * 更新抽奖滚动
     * @param {number} delta 帧间隔时间
     */
    function updateRolling(delta) {
        if (!searchState.rollPhase) return;
        
        var elapsed = clock.getElapsedTime() - searchState.rollStartTime;
        var rollDuration = CONFIG.CHEST.ROLL_DURATION;
        var revealInterval = rollDuration / searchState.rollItemCount;
        
        // 更新滚动图标
        var icons = ['📦', '💎', '⚔️', '🛡️', '💊', '🔫', '⭐', '🎯', '❤️', '🚀'];
        for (var i = 0; i < searchState.rollItemCount; i++) {
            if (i >= searchState.revealedCount) {
                var spinner = ui.rollSlots[i].querySelector('.slot-spinner');
                if (spinner) {
                    spinner.textContent = Utils.randomChoice(icons);
                }
            }
        }
        
        // 逐个揭示物品
        var shouldReveal = Math.floor(elapsed / revealInterval);
        while (searchState.revealedCount < shouldReveal && searchState.revealedCount < searchState.rollItemCount) {
            revealSlot(searchState.revealedCount);
            searchState.revealedCount++;
        }
        
        // 所有物品揭示完毕
        if (searchState.revealedCount >= searchState.rollItemCount && elapsed > rollDuration + 0.5) {
            finishRolling();
        }
    }
    
    /**
     * 揭示单个槽位
     * @param {number} slotIndex 槽位索引
     */
    function revealSlot(slotIndex) {
        var slot = ui.rollSlots[slotIndex];
        var item = searchState.pendingLoots[slotIndex];
        
        slot.classList.remove('rolling');
        slot.classList.add('revealed', 'rarity-' + item.rarity);
        slot.innerHTML = '<div class="slot-result">' + item.icon + '</div>';
        
        // 更新提示文字
        var rarityNames = {
            common: '普通',
            uncommon: '优秀',
            rare: '稀有',
            epic: '史诗'
        };
        ui.rollHint.textContent = rarityNames[item.rarity] + '! ' + item.name;
        ui.rollHint.className = 'rarity-' + item.rarity;
    }
    
    /**
     * 完成抽奖滚动
     */
    function finishRolling() {
        searchState.rollPhase = false;
        
        // 隐藏滚动UI
        ui.rollUI.classList.add('hidden');
        
        // 打开战利品UI显示所有物品
        openLootUI(searchState.pendingLoots);
        
        // 重置搜索状态
        searchState.active = false;
        searchState.targetChest = null;
    }
    
    /**
     * 创建宝箱爆开粒子
     * @param {Object} chest 宝箱
     */
    function createChestExplosion(chest) {
        var pos = chest.mesh.position.clone();
        var color = CONFIG.CHEST.RARITY_COLORS[chest.rarity];
        
        // 生成多个粒子
        for (var i = 0; i < 12; i++) {
            var geo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
            var mat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 1
            });
            var particle = new THREE.Mesh(geo, mat);
            
            particle.position.copy(pos);
            particle.position.y += 0.5;
            
            // 随机方向
            var angle = (i / 12) * Math.PI * 2;
            var speed = 3 + Math.random() * 2;
            
            scene.add(particle);
            
            chestParticles.push({
                mesh: particle,
                material: mat,
                velocity: new THREE.Vector3(
                    Math.cos(angle) * speed,
                    2 + Math.random() * 3,
                    Math.sin(angle) * speed
                ),
                life: 1.0
            });
        }
    }
    
    /**
     * 更新宝箱爆开粒子
     * @param {number} delta 帧间隔时间
     */
    function updateChestParticles(delta) {
        for (var i = chestParticles.length - 1; i >= 0; i--) {
            var p = chestParticles[i];
            
            // 更新位置
            p.mesh.position.x += p.velocity.x * delta;
            p.mesh.position.y += p.velocity.y * delta;
            p.mesh.position.z += p.velocity.z * delta;
            
            // 重力
            p.velocity.y -= 10 * delta;
            
            // 旋转
            p.mesh.rotation.x += delta * 5;
            p.mesh.rotation.y += delta * 3;
            
            // 生命衰减
            p.life -= delta * 2;
            p.material.opacity = Math.max(0, p.life);
            
            // 销毁
            if (p.life <= 0) {
                scene.remove(p.mesh);
                chestParticles.splice(i, 1);
            }
        }
    }
    
    /**
     * 打开战利品UI（支持多物品）
     * @param {Array} items 物品数组
     */
    function openLootUI(items) {
        gameState.phase = CONFIG.GAME_STATES.LOOT_UI;
        
        // 清空容器
        ui.lootItemsContainer.innerHTML = '';
        
        // 为每个物品创建卡片
        items.forEach(function(item, index) {
            var card = document.createElement('div');
            card.className = 'loot-item-card rarity-' + item.rarity;
            card.style.animationDelay = (index * 0.1) + 's';
            
            // 构建属性文本
            var statsText = [];
            if (item.stats.damageBonus) statsText.push('伤害+' + Math.round(item.stats.damageBonus * 100) + '%');
            if (item.stats.fireRateBonus) statsText.push('射速+' + Math.round(item.stats.fireRateBonus * 100) + '%');
            if (item.stats.speedBonus) statsText.push('移速+' + Math.round(item.stats.speedBonus * 100) + '%');
            if (item.stats.rangeBonus) statsText.push('射程+' + Math.round(item.stats.rangeBonus * 100) + '%');
            if (item.stats.maxHpBonus) statsText.push('生命+' + item.stats.maxHpBonus);
            if (item.stats.healAmount) statsText.push('恢复' + item.stats.healAmount);
            
            card.innerHTML = 
                '<div class="loot-item-icon">' + item.icon + '</div>' +
                '<div class="loot-item-info">' +
                    '<div class="loot-item-name rarity-' + item.rarity + '">' + item.name + '</div>' +
                    '<div class="loot-item-desc">' + statsText.join(' · ') + '</div>' +
                '</div>';
            
            ui.lootItemsContainer.appendChild(card);
        });
        
        // 显示UI
        ui.lootModal.classList.remove('hidden');
        
        // 通知引导系统
        Tutorial.onLootShow();
        
        // 禁用输入
        Input.setEnabled(false);
    }
    
    /**
     * 将所有战利品加入背包
     */
    function addLootToInventory() {
        var items = searchState.pendingLoots;
        var addedCount = 0;
        var lostCount = 0;
        
        items.forEach(function(item) {
            // 先尝试放入背包
            if (inventory.length < CONFIG.INVENTORY.MAX_SLOTS) {
                inventory.push(item);
                applyItemStats(item);
                addedCount++;
            } else {
                lostCount++;
            }
        });
        
        // 显示提示
        if (lostCount > 0) {
            Utils.showToast('⚠️ 背包已满！' + lostCount + '件物品丢失');
        } else if (addedCount === 1) {
            Utils.showToast('📦 放入背包: ' + items[0].name);
        } else {
            Utils.showToast('📦 ' + addedCount + '件物品放入背包');
        }
        
        // 隐藏战利品UI
        ui.lootModal.classList.add('hidden');
        
        // 更新背包显示
        updateInventoryDisplay();
        
        // 恢复游戏
        gameState.phase = CONFIG.GAME_STATES.PLAYING;
        gameState.running = true;
        searchState.pendingLoots = [];
        
        // 启用输入
        Input.setEnabled(true);
    }
    
    /**
     * 应用物品属性加成
     * @param {Object} item 物品
     */
    function applyItemStats(item) {
        if (!player) return;
        
        var stats = item.stats;
        
        if (stats.damageBonus) {
            player.weapon.damage *= (1 + stats.damageBonus);
        }
        if (stats.fireRateBonus) {
            player.weapon.fireRate *= (1 + stats.fireRateBonus);
        }
        if (stats.speedBonus) {
            player.speed *= (1 + stats.speedBonus);
        }
        if (stats.rangeBonus) {
            player.weapon.range *= (1 + stats.rangeBonus);
        }
        if (stats.maxHpBonus) {
            player.maxHp += stats.maxHpBonus;
            player.hp += stats.maxHpBonus;
        }
        if (stats.healAmount) {
            player.hp = Math.min(player.hp + stats.healAmount, player.maxHp);
        }
    }
    
    // =========================================================
    // 背包系统
    // =========================================================
    
    /**
     * 切换背包UI
     */
    function toggleInventoryUI() {
        if (gameState.phase === CONFIG.GAME_STATES.INVENTORY_UI) {
            closeInventoryUI();
        } else if (gameState.phase === CONFIG.GAME_STATES.PLAYING) {
            openInventoryUI();
        }
    }
    
    /**
     * 打开背包UI
     */
    function openInventoryUI() {
        gameState.phase = CONFIG.GAME_STATES.INVENTORY_UI;
        // 保持游戏运行（玩家继续移动）
        gameState.running = true;
        
        // 设置玩家无敌状态
        if (player) {
            player.invincible = true;
        }
        
        updateInventoryDisplay();
        ui.inventoryModal.classList.remove('hidden');
        
        // 通知引导系统
        Tutorial.onInventoryOpen();
        
        // 点击空白区域关闭tooltip
        ui.inventoryModal.onclick = function(e) {
            if (!e.target.closest('.secure-slot') && 
                !e.target.closest('.backpack-slot') && 
                !e.target.closest('#inventory-tooltip')) {
                ui.inventoryTooltip.classList.add('hidden');
                selectedInvItem = null;
                selectedInvIndex = -1;
                selectedInvType = null;
                document.querySelectorAll('.secure-slot, .backpack-slot').forEach(function(s) {
                    s.classList.remove('selected');
                });
            }
        };
        
        // 禁用左右移动输入（背包界面不能换道）
        Input.setEnabled(false);
    }
    
    /**
     * 关闭背包UI
     */
    function closeInventoryUI() {
        ui.inventoryModal.classList.add('hidden');
        ui.inventoryTooltip.classList.add('hidden');
        
        // 取消玩家无敌状态
        if (player) {
            player.invincible = false;
        }
        
        gameState.phase = CONFIG.GAME_STATES.PLAYING;
        gameState.running = true;
        
        Input.setEnabled(true);
    }
    
    /**
     * 更新背包显示（包括安全箱和普通背包）
     */
    function updateInventoryDisplay() {
        // 更新安全箱格子
        if (ui.secureGrid) {
            ui.secureGrid.innerHTML = '';
            for (var i = 0; i < CONFIG.INVENTORY.SECURE_SLOTS; i++) {
                var slot = createInventorySlot(i, 'secure', secureContainer[i]);
                ui.secureGrid.appendChild(slot);
            }
        }
        
        // 更新普通背包格子
        if (ui.inventoryGrid) {
            ui.inventoryGrid.innerHTML = '';
            for (var j = 0; j < CONFIG.INVENTORY.MAX_SLOTS; j++) {
                var slot = createInventorySlot(j, 'inventory', inventory[j]);
                ui.inventoryGrid.appendChild(slot);
            }
        }
        
        // 更新数量显示
        if (ui.secureSlotsCount) {
            ui.secureSlotsCount.textContent = secureContainer.length + '/' + CONFIG.INVENTORY.SECURE_SLOTS;
        }
        if (ui.backpackSlotsCount) {
            ui.backpackSlotsCount.textContent = inventory.length + '/' + CONFIG.INVENTORY.MAX_SLOTS;
        }
        
        // 隐藏tooltip
        ui.inventoryTooltip.classList.add('hidden');
        selectedInvItem = null;
        selectedInvIndex = -1;
        selectedInvType = null;
    }
    
    /**
     * 创建背包格子元素
     */
    function createInventorySlot(index, type, item) {
        var slot = document.createElement('div');
        var slotClass = type === 'secure' ? 'secure-slot' : 'backpack-slot';
        slot.className = slotClass;
        
        if (item) {
            slot.className += ' filled rarity-' + item.rarity;
            var qtyHtml = (item.quantity && item.quantity > 1) ? 
                '<span class="slot-qty">x' + item.quantity + '</span>' : '';
            slot.innerHTML = '<span class="slot-icon">' + item.icon + '</span>' + qtyHtml;
            slot.dataset.index = index;
            slot.dataset.type = type;
            
            // 点击选中显示tooltip
            slot.addEventListener('click', function(e) {
                var idx = parseInt(this.dataset.index);
                var itemType = this.dataset.type;
                var clickedItem = itemType === 'secure' ? secureContainer[idx] : inventory[idx];
                selectInventoryItem(clickedItem, idx, itemType, this);
            });
        } else {
            slot.className += ' empty';
        }
        
        return slot;
    }
    
    /**
     * 选中背包物品
     */
    function selectInventoryItem(item, index, type, slotElement) {
        selectedInvItem = item;
        selectedInvIndex = index;
        selectedInvType = type;
        
        // 更新tooltip内容
        showItemTooltip(item, slotElement);
        
        // 更新移动按钮文字
        if (ui.btnMoveItem) {
            if (type === 'secure') {
                ui.btnMoveItem.textContent = '移至背包';
                // 检查背包是否已满
                ui.btnMoveItem.disabled = inventory.length >= CONFIG.INVENTORY.MAX_SLOTS;
            } else {
                ui.btnMoveItem.textContent = '移至安全箱';
                // 检查安全箱是否已满
                ui.btnMoveItem.disabled = secureContainer.length >= CONFIG.INVENTORY.SECURE_SLOTS;
            }
        }
        
        // 高亮选中的格子
        document.querySelectorAll('.secure-slot, .backpack-slot').forEach(function(s) {
            s.classList.remove('selected');
        });
        slotElement.classList.add('selected');
    }
    
    /**
     * 移动选中的物品（背包 <-> 安全箱）
     */
    function moveSelectedItem() {
        if (!selectedInvItem || selectedInvIndex < 0) return;
        
        if (selectedInvType === 'secure') {
            // 从安全箱移到背包
            if (inventory.length >= CONFIG.INVENTORY.MAX_SLOTS) {
                console.log('[Inventory] 背包已满');
                return;
            }
            var item = secureContainer.splice(selectedInvIndex, 1)[0];
            inventory.push(item);
            console.log('[Inventory] 物品从安全箱移至背包:', item.name);
        } else {
            // 从背包移到安全箱
            if (secureContainer.length >= CONFIG.INVENTORY.SECURE_SLOTS) {
                console.log('[Inventory] 安全箱已满');
                return;
            }
            var item = inventory.splice(selectedInvIndex, 1)[0];
            secureContainer.push(item);
            console.log('[Inventory] 物品从背包移至安全箱:', item.name);
            
            // 通知引导系统
            Tutorial.onItemMovedToSecure();
        }
        
        // 刷新显示
        updateInventoryDisplay();
    }
    
    /**
     * 显示物品tooltip
     * @param {Object} item 物品
     * @param {HTMLElement} slotElement 格子元素
     */
    function showItemTooltip(item, slotElement) {
        ui.tooltipName.textContent = item.name;
        ui.tooltipName.className = 'rarity-' + item.rarity;
        ui.tooltipDesc.textContent = item.description || '';
        
        // 生成属性
        var statsHtml = '';
        if (item.stats) {
            if (item.stats.damageBonus) {
                statsHtml += '<div class="stat-line"><span>伤害</span><span class="stat-value">+' + Math.round(item.stats.damageBonus * 100) + '%</span></div>';
            }
            if (item.stats.fireRateBonus) {
                statsHtml += '<div class="stat-line"><span>射速</span><span class="stat-value">+' + Math.round(item.stats.fireRateBonus * 100) + '%</span></div>';
            }
            if (item.stats.speedBonus) {
                statsHtml += '<div class="stat-line"><span>移速</span><span class="stat-value">+' + Math.round(item.stats.speedBonus * 100) + '%</span></div>';
            }
            if (item.stats.rangeBonus) {
                statsHtml += '<div class="stat-line"><span>射程</span><span class="stat-value">+' + Math.round(item.stats.rangeBonus * 100) + '%</span></div>';
            }
            if (item.stats.maxHpBonus) {
                statsHtml += '<div class="stat-line"><span>生命</span><span class="stat-value">+' + item.stats.maxHpBonus + '</span></div>';
            }
        }
        ui.tooltipStats.innerHTML = statsHtml;
        
        // 定位tooltip
        ui.inventoryTooltip.classList.remove('hidden');
    }
    
    // =========================================================
    // 数据持久化系统 (localStorage)
    // =========================================================
    
    /**
     * 保存持久化数据到localStorage
     */
    function saveData() {
        try {
            localStorage.setItem('sdt_gold', persistentData.totalGold.toString());
            localStorage.setItem('sdt_raids', persistentData.totalRaids.toString());
            localStorage.setItem('sdt_extractions', persistentData.successfulExtractions.toString());
            localStorage.setItem('sdt_inventory', JSON.stringify(inventoryPersistent));
            console.log('[Persistence] 数据已保存');
        } catch (e) {
            console.error('[Persistence] 保存失败:', e);
        }
    }
    
    /**
     * 从localStorage加载持久化数据
     */
    function loadData() {
        try {
            var gold = localStorage.getItem('sdt_gold');
            var raids = localStorage.getItem('sdt_raids');
            var extractions = localStorage.getItem('sdt_extractions');
            var inv = localStorage.getItem('sdt_inventory');
            
            persistentData.totalGold = gold ? parseInt(gold) : CONFIG.HUB.STARTING_GOLD;
            persistentData.totalRaids = raids ? parseInt(raids) : 0;
            persistentData.successfulExtractions = extractions ? parseInt(extractions) : 0;
            inventoryPersistent = inv ? JSON.parse(inv) : [];
            
            console.log('[Persistence] 数据已加载 - 金币:', persistentData.totalGold);
        } catch (e) {
            console.error('[Persistence] 加载失败:', e);
            persistentData.totalGold = CONFIG.HUB.STARTING_GOLD;
            persistentData.totalRaids = 0;
            persistentData.successfulExtractions = 0;
            inventoryPersistent = [];
        }
    }
    
    // =========================================================
    // 局外系统 (Hub System)
    // =========================================================
    
    /**
     * 返回大厅界面
     */
    function goToHub() {
        // 隐藏结算界面
        ui.gameoverModal.classList.add('hidden');
        
        // 将本局物品转移到持久背包
        transferRunInventory();
        
        // 保存数据
        saveData();
        
        // 更新Hub显示
        updateHubDisplay();
        
        // 显示Hub界面
        ui.hubModal.classList.remove('hidden');
        gameState.phase = CONFIG.GAME_STATES.HUB;
        
        // 启动局外引导
        Tutorial.startHubTutorial();
        
        // 显示随机提示（非引导时）
        if (!Tutorial.isEnabled()) {
            Tutorial.showRandomTip();
        }
        
        console.log('[Hub] 返回大厅界面');
    }
    
    /**
     * 将本局物品转移到持久背包（包括安全箱）
     */
    function transferRunInventory() {
        // 转移普通背包物品
        inventory.forEach(function(item) {
            addToPersistentInventory(item);
        });
        inventory = [];
        
        // 转移安全箱物品
        secureContainer.forEach(function(item) {
            addToPersistentInventory(item);
        });
        secureContainer = [];
    }
    
    /**
     * 添加物品到持久背包
     */
    function addToPersistentInventory(item) {
        // 检查是否已有同类物品（可堆叠）
        var existing = inventoryPersistent.find(function(i) {
            return i.name === item.name && i.rarity === item.rarity;
        });
        
        if (existing) {
            existing.quantity = (existing.quantity || 1) + 1;
        } else {
            inventoryPersistent.push({
                name: item.name,
                icon: item.icon,
                rarity: item.rarity,
                description: item.description,
                stats: item.stats,
                sellPrice: item.sellPrice || calculateSellPrice(item),
                quantity: 1
            });
        }
    }
    
    /**
     * 计算物品出售价格
     */
    function calculateSellPrice(item) {
        var basePrice = 20;
        var multiplier = CONFIG.HUB.SELL_PRICE_MULTIPLIER[item.rarity] || 1;
        return Math.floor(basePrice * multiplier);
    }
    
    /**
     * 更新Hub界面显示
     */
    function updateHubDisplay() {
        ui.hubGoldAmount.textContent = persistentData.totalGold;
        ui.hubRaids.textContent = persistentData.totalRaids;
        ui.hubExtractions.textContent = persistentData.successfulExtractions;
        ui.hubItems.textContent = inventoryPersistent.reduce(function(sum, item) {
            return sum + (item.quantity || 1);
        }, 0);
    }
    
    /**
     * 从Hub开始游戏
     */
    function startGameFromHub() {
        // 通知引导系统
        Tutorial.onStartNextRun();
        
        // 隐藏Hub
        ui.hubModal.classList.add('hidden');
        
        // 增加出击次数
        persistentData.totalRaids++;
        saveData();
        
        // 开始游戏
        startGame();
    }
    
    // =========================================================
    // 局外背包界面
    // =========================================================
    
    var hubSelectedItem = null;
    var hubSelectedIndex = -1;
    
    /**
     * 打开局外背包
     */
    function openHubInventory() {
        ui.hubModal.classList.add('hidden');
        ui.hubInvModal.classList.remove('hidden');
        gameState.phase = CONFIG.GAME_STATES.HUB_INVENTORY;
        
        hubSelectedItem = null;
        hubSelectedIndex = -1;
        
        updateHubInventoryDisplay();
        hideItemDetail();
        
        // 通知引导系统
        Tutorial.onHubInventoryOpen();
    }
    
    /**
     * 关闭局外背包
     */
    function closeHubInventory() {
        ui.hubInvModal.classList.add('hidden');
        ui.hubModal.classList.remove('hidden');
        gameState.phase = CONFIG.GAME_STATES.HUB;
        
        updateHubDisplay();
        
        // 通知引导系统
        Tutorial.onHubInventoryClose();
    }
    
    /**
     * 更新局外背包显示
     */
    function updateHubInventoryDisplay() {
        ui.hubInvGold.textContent = persistentData.totalGold;
        ui.hubInvGrid.innerHTML = '';
        
        var slots = CONFIG.HUB.INVENTORY_SLOTS;
        
        for (var i = 0; i < slots; i++) {
            var slot = document.createElement('div');
            slot.className = 'hub-inv-slot';
            
            if (i < inventoryPersistent.length) {
                var item = inventoryPersistent[i];
                slot.className += ' rarity-' + item.rarity;
                slot.innerHTML = '<span class="slot-icon">' + item.icon + '</span>';
                
                if (item.quantity > 1) {
                    slot.innerHTML += '<span class="slot-qty">x' + item.quantity + '</span>';
                }
                
                slot.dataset.index = i;
                
                if (i === hubSelectedIndex) {
                    slot.classList.add('selected');
                }
                
                slot.addEventListener('click', function() {
                    var idx = parseInt(this.dataset.index);
                    selectHubItem(idx);
                });
            } else {
                slot.classList.add('empty');
            }
            
            ui.hubInvGrid.appendChild(slot);
        }
    }
    
    /**
     * 选择物品
     */
    function selectHubItem(index) {
        hubSelectedIndex = index;
        hubSelectedItem = inventoryPersistent[index];
        
        updateHubInventoryDisplay();
        showItemDetail(hubSelectedItem);
    }
    
    /**
     * 显示物品详情
     */
    function showItemDetail(item) {
        var placeholder = document.querySelector('.detail-placeholder');
        if (placeholder) placeholder.classList.add('hidden');
        if (ui.detailContent) ui.detailContent.classList.remove('hidden');
        
        ui.detailIcon.textContent = item.icon;
        ui.detailName.textContent = item.name;
        ui.detailName.className = 'rarity-' + item.rarity;
        
        var rarityNames = { common: '普通', uncommon: '优秀', rare: '稀有', epic: '史诗' };
        ui.detailRarity.textContent = rarityNames[item.rarity] || item.rarity;
        ui.detailRarity.className = 'detail-rarity rarity-' + item.rarity;
        
        ui.detailDesc.textContent = item.description || '';
        
        // 属性
        var statsHtml = '';
        if (item.stats) {
            if (item.stats.damageBonus) statsHtml += '<div class="stat-line"><span>伤害</span><span class="stat-value">+' + Math.round(item.stats.damageBonus * 100) + '%</span></div>';
            if (item.stats.fireRateBonus) statsHtml += '<div class="stat-line"><span>射速</span><span class="stat-value">+' + Math.round(item.stats.fireRateBonus * 100) + '%</span></div>';
            if (item.stats.speedBonus) statsHtml += '<div class="stat-line"><span>移速</span><span class="stat-value">+' + Math.round(item.stats.speedBonus * 100) + '%</span></div>';
            if (item.stats.rangeBonus) statsHtml += '<div class="stat-line"><span>射程</span><span class="stat-value">+' + Math.round(item.stats.rangeBonus * 100) + '%</span></div>';
            if (item.stats.maxHpBonus) statsHtml += '<div class="stat-line"><span>生命</span><span class="stat-value">+' + item.stats.maxHpBonus + '</span></div>';
            if (item.stats.healAmount) statsHtml += '<div class="stat-line"><span>恢复</span><span class="stat-value">+' + item.stats.healAmount + '</span></div>';
        }
        ui.detailStats.innerHTML = statsHtml || '<div class="stat-line"><span>无特殊属性</span></div>';
        
        ui.detailSellPrice.textContent = '💰 ' + (item.sellPrice || 0);
    }
    
    /**
     * 隐藏物品详情
     */
    function hideItemDetail() {
        var placeholder = document.querySelector('.detail-placeholder');
        if (placeholder) placeholder.classList.remove('hidden');
        if (ui.detailContent) ui.detailContent.classList.add('hidden');
    }
    
    /**
     * 出售选中物品
     */
    function sellSelectedItem() {
        if (!hubSelectedItem || hubSelectedIndex < 0) return;
        
        var sellPrice = hubSelectedItem.sellPrice || 0;
        
        // 增加金币
        persistentData.totalGold += sellPrice;
        
        // 减少数量或移除物品
        if (hubSelectedItem.quantity > 1) {
            hubSelectedItem.quantity--;
        } else {
            inventoryPersistent.splice(hubSelectedIndex, 1);
            hubSelectedItem = null;
            hubSelectedIndex = -1;
            hideItemDetail();
        }
        
        // 保存并更新显示
        saveData();
        updateHubInventoryDisplay();
        
        Utils.showToast('出售成功! +' + sellPrice + ' 金币');
    }
    
    // =========================================================
    // 交易市场系统
    // =========================================================
    
    /**
     * 打开交易市场
     */
    function openHubMarket() {
        ui.hubModal.classList.add('hidden');
        ui.hubMarketModal.classList.remove('hidden');
        gameState.phase = CONFIG.GAME_STATES.HUB_MARKET;
        
        updateMarketDisplay();
        
        // 通知引导系统
        Tutorial.onHubMarketOpen();
    }
    
    /**
     * 关闭交易市场
     */
    function closeHubMarket() {
        ui.hubMarketModal.classList.add('hidden');
        ui.hubModal.classList.remove('hidden');
        gameState.phase = CONFIG.GAME_STATES.HUB;
        
        updateHubDisplay();
        
        // 通知引导系统
        Tutorial.onHubMarketClose();
    }
    
    /**
     * 更新市场显示
     */
    function updateMarketDisplay() {
        ui.hubMarketGold.textContent = persistentData.totalGold;
        ui.marketGrid.innerHTML = '';
        
        CONFIG.MARKET_GOODS.forEach(function(goods, index) {
            var item = document.createElement('div');
            item.className = 'market-item rarity-' + (goods.rarity || 'common');
            item.innerHTML = 
                '<span class="market-item-icon">' + goods.icon + '</span>' +
                '<div class="market-item-info">' +
                    '<div class="market-item-name">' + goods.name + '</div>' +
                    '<div class="market-item-desc">' + goods.desc + '</div>' +
                '</div>' +
                '<span class="market-item-price">💰 ' + goods.price + '</span>';
            
            item.dataset.index = index;
            item.addEventListener('click', function() {
                var idx = parseInt(this.dataset.index);
                openBuyConfirm(CONFIG.MARKET_GOODS[idx]);
            });
            
            ui.marketGrid.appendChild(item);
        });
    }
    
    /**
     * 打开购买确认
     */
    function openBuyConfirm(goods) {
        marketState.selectedItem = goods;
        
        ui.confirmIcon.textContent = goods.icon;
        ui.confirmName.textContent = goods.name;
        ui.confirmDesc.textContent = goods.desc;
        ui.confirmPrice.textContent = '💰 ' + goods.price;
        
        ui.buyConfirmModal.classList.remove('hidden');
    }
    
    /**
     * 确认购买
     */
    function confirmPurchase() {
        var goods = marketState.selectedItem;
        if (!goods) return;
        
        if (persistentData.totalGold < goods.price) {
            Utils.showToast('金币不足!');
            cancelPurchase();
            return;
        }
        
        // 扣除金币
        persistentData.totalGold -= goods.price;
        
        // 添加到背包
        addToPersistentInventory({
            name: goods.name,
            icon: goods.icon,
            rarity: goods.rarity || 'common',
            description: goods.desc,
            stats: goods.stats || {},
            sellPrice: Math.floor(goods.price * 0.6)
        });
        
        // 保存并更新
        saveData();
        updateMarketDisplay();
        
        Utils.showToast('购买成功: ' + goods.name);
        cancelPurchase();
    }
    
    /**
     * 取消购买
     */
    function cancelPurchase() {
        marketState.selectedItem = null;
        ui.buyConfirmModal.classList.add('hidden');
    }
    
    // =========================================================
    // 撤离点系统
    // =========================================================
    
    /**
     * 创建撤离点
     * @param {number} z Z坐标
     */
    function createExtractionPoint(z) {
        var config = CONFIG.EXTRACTION;
        var group = new THREE.Group();
        
        // 发光门框材质
        var pillarMat = new THREE.MeshBasicMaterial({
            color: config.COLOR_PILLAR,
            transparent: true,
            opacity: 0.9
        });
        
        // 左柱子
        var pillarGeo = new THREE.BoxGeometry(config.PILLAR_WIDTH, config.GATE_HEIGHT, config.PILLAR_WIDTH);
        var leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
        leftPillar.position.set(-config.GATE_WIDTH / 2, config.GATE_HEIGHT / 2, 0);
        group.add(leftPillar);
        
        // 左柱子发光边框
        var leftEdges = new THREE.LineSegments(
            new THREE.EdgesGeometry(pillarGeo),
            new THREE.LineBasicMaterial({ color: config.COLOR_PILLAR_GLOW, linewidth: 2 })
        );
        leftEdges.position.copy(leftPillar.position);
        group.add(leftEdges);
        
        // 右柱子
        var rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
        rightPillar.position.set(config.GATE_WIDTH / 2, config.GATE_HEIGHT / 2, 0);
        group.add(rightPillar);
        
        // 右柱子发光边框
        var rightEdges = new THREE.LineSegments(
            new THREE.EdgesGeometry(pillarGeo),
            new THREE.LineBasicMaterial({ color: config.COLOR_PILLAR_GLOW, linewidth: 2 })
        );
        rightEdges.position.copy(rightPillar.position);
        group.add(rightEdges);
        
        // 顶梁
        var beamGeo = new THREE.BoxGeometry(config.GATE_WIDTH + config.PILLAR_WIDTH, config.PILLAR_WIDTH, config.PILLAR_WIDTH);
        var beam = new THREE.Mesh(beamGeo, pillarMat);
        beam.position.set(0, config.GATE_HEIGHT, 0);
        group.add(beam);
        
        // 顶梁发光边框
        var beamEdges = new THREE.LineSegments(
            new THREE.EdgesGeometry(beamGeo),
            new THREE.LineBasicMaterial({ color: config.COLOR_PILLAR_GLOW, linewidth: 2 })
        );
        beamEdges.position.copy(beam.position);
        group.add(beamEdges);
        
        // 外层发光传送门（半透明）
        var portalGeo = new THREE.PlaneGeometry(config.GATE_WIDTH - 0.5, config.GATE_HEIGHT - 0.5);
        var portalMat = new THREE.MeshBasicMaterial({
            color: config.COLOR_PORTAL,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide
        });
        var portal = new THREE.Mesh(portalGeo, portalMat);
        portal.position.set(0, config.GATE_HEIGHT / 2, 0);
        group.add(portal);
        
        // 中心核心发光平面（更亮）
        var coreGeo = new THREE.PlaneGeometry(config.GATE_WIDTH * 0.6, config.GATE_HEIGHT * 0.6);
        var coreMat = new THREE.MeshBasicMaterial({
            color: config.COLOR_PORTAL_CORE,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });
        var core = new THREE.Mesh(coreGeo, coreMat);
        core.position.set(0, config.GATE_HEIGHT / 2, 0.1);
        group.add(core);
        
        // 底部地面发光环
        var ringGeo = new THREE.RingGeometry(config.GATE_WIDTH * 0.3, config.GATE_WIDTH * 0.5, 32);
        var ringMat = new THREE.MeshBasicMaterial({
            color: config.COLOR_PILLAR_GLOW,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide
        });
        var ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(0, 0.05, 0);
        group.add(ring);
        
        group.position.set(0, 0, z);
        scene.add(group);
        
        extractionPoints.push({
            group: group,
            portal: portal,
            core: core,
            ring: ring,
            z: z,
            triggered: false
        });
    }
    
    /**
     * 更新撤离点
     * @param {number} delta 帧间隔时间
     */
    function updateExtractionPoints(delta) {
        if (!player) return;
        
        var playerZ = player.mesh.position.z;
        var time = clock.getElapsedTime();
        
        // 生成新撤离点
        while (gameState.lastExtractionZ < playerZ + CONFIG.EXTRACTION.SPAWN_INTERVAL) {
            gameState.lastExtractionZ += CONFIG.EXTRACTION.SPAWN_INTERVAL;
            createExtractionPoint(gameState.lastExtractionZ);
        }
        
        // 更新撤离点
        for (var i = extractionPoints.length - 1; i >= 0; i--) {
            var ep = extractionPoints[i];
            
            // 传送门脉动动画
            var pulse = Math.sin(time * 3) * 0.2;
            ep.portal.material.opacity = 0.3 + pulse;
            
            // 核心发光脉动
            if (ep.core) {
                ep.core.material.opacity = 0.5 + Math.sin(time * 5) * 0.3;
                var coreScale = 1 + Math.sin(time * 2) * 0.1;
                ep.core.scale.set(coreScale, coreScale, 1);
            }
            
            // 地面环旋转
            if (ep.ring) {
                ep.ring.rotation.z = time * 0.5;
                ep.ring.material.opacity = 0.4 + Math.sin(time * 4) * 0.2;
            }
            
            // 清理超过的撤离点
            if (ep.z < playerZ - 20) {
                scene.remove(ep.group);
                extractionPoints.splice(i, 1);
            }
        }
    }
    
    /**
     * 触发撤离点
     * @param {Object} ep 撤离点对象
     */
    function triggerExtraction(ep) {
        ep.triggered = true;
        
        // 启动慢动作效果
        gameState.slowMotion = true;
        gameState.slowMotionFactor = CONFIG.EXTRACTION.SLOW_MOTION_FACTOR;
        
        // 延迟显示UI，让慢动作效果持续一段时间
        setTimeout(function() {
            // 恢复速度
            gameState.slowMotion = false;
            gameState.slowMotionFactor = 1.0;
            
            // 暂停游戏
            gameState.phase = CONFIG.GAME_STATES.EXTRACTION;
            gameState.running = false;
            
            // 显示撤离选择UI
            ui.extractionModal.classList.remove('hidden');
            
            // 通知引导系统
            Tutorial.onExtractionFound();
            
            // 禁用输入
            Input.setEnabled(false);
        }, CONFIG.EXTRACTION.SLOW_MOTION_DURATION * 1000);
    }
    
    // =========================================================
    // 升级系统
    // =========================================================
    
    /**
     * 打开升级选择UI
     */
    function openUpgradeUI() {
        // 暂停游戏
        gameState.phase = CONFIG.GAME_STATES.UPGRADE;
        gameState.running = false;
        
        // 随机选择3个升级选项
        var options = Utils.randomChoices(CONFIG.UPGRADES, 3);
        
        // 清空并填充选项
        ui.upgradeOptions.innerHTML = '';
        options.forEach(function(option) {
            var optionDiv = document.createElement('div');
            optionDiv.className = 'upgrade-option';
            optionDiv.innerHTML = '<h3>' + option.name + '</h3><p>' + option.description + '</p>';
            optionDiv.addEventListener('click', function() {
                selectUpgrade(option);
            });
            ui.upgradeOptions.appendChild(optionDiv);
        });
        
        // 显示升级UI
        ui.upgradeModal.classList.remove('hidden');
        
        // 禁用输入
        Input.setEnabled(false);
    }
    
    /**
     * 选择升级
     * @param {Object} upgrade 升级选项
     */
    function selectUpgrade(upgrade) {
        // 应用升级
        upgrade.apply(player);
        
        // 隐藏升级UI
        ui.upgradeModal.classList.add('hidden');
        
        // 恢复游戏
        gameState.phase = CONFIG.GAME_STATES.PLAYING;
        gameState.running = true;
        
        // 启用输入
        Input.setEnabled(true);
        
        // 显示提示
        Utils.showToast(upgrade.name + ' 已激活！');
        
        // 更新UI
        updateUI();
    }
    
    // =========================================================
    // 碰撞检测
    // =========================================================
    
    /**
     * 检测所有碰撞
     */
    function checkCollisions() {
        if (!player) return;
        
        var playerPos = player.mesh.position;
        var playerSize = CONFIG.PLAYER.SIZE;
        
        // 子弹 vs 敌人
        for (var i = bullets.length - 1; i >= 0; i--) {
            var bullet = bullets[i];
            if (!bullet.alive) continue;
            
            for (var j = 0; j < enemies.length; j++) {
                var enemy = enemies[j];
                var dist = Utils.distance3D(bullet.mesh.position, enemy.mesh.position);
                
                if (dist < enemy.size.WIDTH) {
                    bullet.alive = false;
                    damageEnemy(enemy, bullet.damage);
                    break;
                }
            }
        }
        
        // 玩家 vs 敌人/障碍
        for (var k = 0; k < enemies.length; k++) {
            var enemyE = enemies[k];
            var distE = Utils.distanceXZ(playerPos, enemyE.mesh.position);
            
            if (distE < playerSize.WIDTH + enemyE.size.WIDTH / 2) {
                // 无敌状态下不受伤害（背包界面）
                if (player.invincible) {
                    enemyE.mesh.position.z += 3;
                    continue;
                }
                
                // 根据障碍类型和玩家状态判断是否能通过
                var canPass = checkObstaclePass(player, enemyE);
                
                if (canPass) {
                    // 成功躲避，不造成伤害
                    continue;
                }
                
                // 碰撞伤害
                player.hp -= CONFIG.ENEMY.DAMAGE;
                
                // 击退敌人
                enemyE.mesh.position.z += 3;
                
                // 检查死亡
                if (player.hp <= 0) {
                    player.hp = 0;
                    endGame(false);
                    return;
                }
            }
        }
        
        // 继续检查宝箱和撤离点
        checkCollisionsExtended();
    }
    
    /**
     * 检查玩家是否能通过障碍
     * @param {Object} player 玩家
     * @param {Object} enemy 敌人/障碍
     * @returns {boolean} 是否能通过
     */
    function checkObstaclePass(player, enemy) {
        var obstacleType = enemy.obstacleType || 'full';
        var playerState = player.state || 'running';
        
        // low 障碍：跳跃可通过
        if (obstacleType === 'low' && playerState === 'jumping') {
            // 检查玩家是否足够高
            var playerY = player.mesh.position.y;
            var obstacleTop = enemy.mesh.position.y + enemy.size.HEIGHT / 2;
            if (playerY - CONFIG.PLAYER.SIZE.HEIGHT / 2 > obstacleTop - 0.3) {
                return true;
            }
        }
        
        // high 障碍：滑铲可通过
        if (obstacleType === 'high' && playerState === 'sliding') {
            return true;
        }
        
        // full 障碍或状态不匹配：无法通过
        return false;
    }
    
    /**
     * 检查碰撞（续） - 宝箱和撤离点
     */
    function checkCollisionsExtended() {
        if (!player) return;
        var playerPos = player.mesh.position;
        
        // 玩家 vs 宝箱（背包界面时不触发）
        if (gameState.phase !== CONFIG.GAME_STATES.INVENTORY_UI) {
            for (var l = chests.length - 1; l >= 0; l--) {
                var chest = chests[l];
                var distL = Utils.distanceXZ(playerPos, chest.mesh.position);
                
                if (distL < CONFIG.CHEST.PICKUP_DISTANCE) {
                    startSearching(chest);
                    return; // 每帧只触发一个
                }
            }
        }
        
        // 玩家 vs 撤离点（背包界面时不触发）
        if (gameState.phase !== CONFIG.GAME_STATES.INVENTORY_UI) {
            for (var m = 0; m < extractionPoints.length; m++) {
                var ep = extractionPoints[m];
                if (ep.triggered) continue;
                
                var distEP = Math.abs(playerPos.z - ep.z);
                if (distEP < CONFIG.EXTRACTION.TRIGGER_DISTANCE) {
                    triggerExtraction(ep);
                    return;
                }
            }
        }
    }
    
    // =========================================================
    // 地面滚动
    // =========================================================
    
    /**
     * 更新地面（无限滚动）
     */
    function updateGround() {
        if (!player) return;
        
        var playerZ = player.mesh.position.z;
        
        groundSegments.forEach(function(segment) {
            var segmentZ = segment.group.position.z;
            var segmentLength = segment.length;
            var totalLength = segmentLength * CONFIG.LANE.SEGMENTS;
            
            // 如果地面段落后于玩家太远，移到前面
            if (segmentZ < playerZ - segmentLength) {
                segment.group.position.z += totalLength;
            }
        });
    }
    
    /**
     * 更新跑道纹理UV（制造速度感）
     * @param {number} delta 帧间隔时间
     */
    function updateLaneTextures(delta) {
        var speed = CONFIG.VISUAL.LANE_STRIPE_SPEED * delta;
        
        laneTextures.forEach(function(texture) {
            texture.offset.y -= speed;
            // 防止数值溢出
            if (texture.offset.y < -100) {
                texture.offset.y += 100;
            }
        });
    }
    
    /**
     * 更新路灯/路标（无限滚动）
     */
    function updatePillars() {
        if (!player) return;
        
        var playerZ = player.mesh.position.z;
        var totalLength = CONFIG.LANE.LENGTH * CONFIG.LANE.SEGMENTS;
        var time = clock.getElapsedTime();
        
        pillars.forEach(function(pillar) {
            // 灯光闪烁效果
            pillar.light.material.opacity = 0.7 + Math.sin(time * 3 + pillar.baseZ) * 0.3;
            
            // 无限滚动
            while (pillar.group.position.z < playerZ - 30) {
                pillar.group.position.z += totalLength;
            }
        });
    }
    
    // =========================================================
    // UI 更新
    // =========================================================
    
    /**
     * 更新HUD
     */
    function updateUI() {
        if (!player) return;
        
        // HP条
        var hpPercent = (player.hp / player.maxHp) * 100;
        ui.hpFill.style.width = hpPercent + '%';
        ui.hpText.textContent = Math.ceil(player.hp) + '/' + player.maxHp;
        
        // 距离
        ui.distanceText.textContent = '距离: ' + Math.floor(player.distance) + 'm';
        
        // 金币
        ui.goldText.textContent = player.gold;
        
        // 难度
        ui.difficultyText.textContent = gameState.difficultyLevel;
    }
    
    // =========================================================
    // 窗口事件
    // =========================================================
    
    /**
     * 窗口大小改变
     */
    function onWindowResize() {
        var container = document.getElementById('game-container');
        var width = container.clientWidth;
        var height = container.clientHeight;
        
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
    }
    
    // =========================================================
    // 游戏主循环
    // =========================================================
    
    /**
     * 动画循环
     */
    function animate() {
        requestAnimationFrame(animate);
        
        var delta = clock.getDelta();
        
        // 限制最大delta（防止切换标签页后跳跃）
        delta = Math.min(delta, 0.1);
        
        // 游戏更新 - 正常游玩状态
        if (gameState.phase === CONFIG.GAME_STATES.PLAYING && gameState.running) {
            var elapsedTime = clock.getElapsedTime();
            
            updatePlayer(delta);
            updateEnemies(delta);
            updateBullets(delta);
            updateChests(delta);
            updateExtractionPoints(delta);
            updateExplosions(delta);
            updateGround();
            updateLaneTextures(delta);
            updatePillars();
            checkCollisions();
            updateUI();
            
            // 异步搜索进度更新（边跑边搜）
            updateSearchProgress(delta);
            
            // 更新新增系统
            SceneManager.update(delta, player ? player.mesh.position.z : 0);
            WeaponSystem.update(delta, elapsedTime);
            PlayerVisual.update(delta, elapsedTime);
            EnemyVisual.update(delta, elapsedTime, enemies);
            ChestVisual.update(delta, elapsedTime);
        }
        
        // 旧版搜索状态（已弃用，改为异步模式）
        // 保留代码兼容性，但不再进入此分支
        if (gameState.phase === CONFIG.GAME_STATES.SEARCHING) {
            // 如果意外进入此状态，恢复到PLAYING
            gameState.phase = CONFIG.GAME_STATES.PLAYING;
            gameState.running = true;
        }
        
        // 背包界面状态 - 玩家继续前进但无敌
        if (gameState.phase === CONFIG.GAME_STATES.INVENTORY_UI && gameState.running) {
            // 玩家继续前进（无敌状态）
            updatePlayer(delta);
            // 敌人暂停移动
            // updateEnemies(delta); // 暂停
            // 子弹继续飞行
            updateBullets(delta);
            // 宝箱和粒子
            updateChests(delta);
            updateExplosions(delta);
            // 地面滚动
            updateGround();
            updateLaneTextures(delta);
            updatePillars();
            // 碰撞检测（玩家无敌但仍检测宝箱等）
            checkCollisions();
            // 更新UI
            updateUI();
        }
        
        // 即使暂停也更新爆炸效果（视觉连续性）
        if (gameState.phase !== CONFIG.GAME_STATES.PLAYING && 
            gameState.phase !== CONFIG.GAME_STATES.SEARCHING &&
            gameState.phase !== CONFIG.GAME_STATES.INVENTORY_UI) {
            updateExplosions(delta);
            updateChests(delta); // 保持宝箱粒子更新
        }
        
        // 输入更新
        Input.update();
        
        // 渲染
        if (renderer && scene && camera) {
            renderer.render(scene, camera);
        }
    }
    
    // =========================================================
    // 公开接口
    // =========================================================
    
    return {
        init: init,
        state: gameState
    };
})();

// 页面加载完成后初始化游戏
window.addEventListener('DOMContentLoaded', function() {
    Game.init();
});

