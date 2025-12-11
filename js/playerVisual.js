/**
 * =========================================================
 * 搜打撤 - 角色成长外显系统
 * playerVisual.js
 * =========================================================
 * 
 * 功能：
 * - 根据等级/深入程度改变角色外观
 * - 添加装备附件（背包、肩甲等）
 * - 发光轮廓效果
 */

var PlayerVisual = (function() {
    'use strict';
    
    // =========================================================
    // 等级外观配置
    // =========================================================
    var LEVEL_VISUALS = [
        {
            level: 1,
            bodyColor: 0x00ff88,
            emissiveIntensity: 0.2,
            attachments: [],
            hasOutline: false,
            outlineColor: null
        },
        {
            level: 2,
            bodyColor: 0x00aaff,
            emissiveIntensity: 0.3,
            attachments: ['backpack'],
            hasOutline: false,
            outlineColor: null
        },
        {
            level: 3,
            bodyColor: 0x8844ff,
            emissiveIntensity: 0.4,
            attachments: ['backpack', 'shoulders'],
            hasOutline: true,
            outlineColor: 0x8844ff
        },
        {
            level: 4,
            bodyColor: 0xff4488,
            emissiveIntensity: 0.5,
            attachments: ['backpack', 'shoulders', 'helmet'],
            hasOutline: true,
            outlineColor: 0xff4488
        },
        {
            level: 5,
            bodyColor: 0xffaa00,
            emissiveIntensity: 0.6,
            attachments: ['backpack', 'shoulders', 'helmet', 'aura'],
            hasOutline: true,
            outlineColor: 0xffaa00
        }
    ];
    
    // =========================================================
    // 状态
    // =========================================================
    var playerRef = null;
    var sceneRef = null;
    var currentLevel = 1;
    var attachments = {};
    var outlineMesh = null;
    var auraMesh = null;
    
    // =========================================================
    // 初始化
    // =========================================================
    
    /**
     * 初始化角色外显系统
     * @param {THREE.Scene} scene Three.js场景
     */
    function init(scene) {
        sceneRef = scene;
        currentLevel = 1;
        attachments = {};
        outlineMesh = null;
        auraMesh = null;
        console.log('[PlayerVisual] 初始化完成');
    }
    
    /**
     * 绑定玩家
     * @param {Object} player 玩家对象
     */
    function bindPlayer(player) {
        playerRef = player;
        
        if (player && player.mesh) {
            applyLevelVisual(1);
        }
    }
    
    /**
     * 应用等级外观
     * @param {number} level 等级 (1-5)
     */
    function applyLevelVisual(level) {
        if (!playerRef || !playerRef.mesh) return;
        
        level = Math.max(1, Math.min(5, level));
        currentLevel = level;
        
        var config = LEVEL_VISUALS[level - 1];
        
        // 更新身体颜色
        updateBodyColor(config.bodyColor, config.emissiveIntensity);
        
        // 更新附件
        updateAttachments(config.attachments);
        
        // 更新轮廓
        updateOutline(config.hasOutline, config.outlineColor);
        
        console.log('[PlayerVisual] 应用等级外观:', level);
    }
    
    /**
     * 更新身体颜色
     * @param {number} color 颜色
     * @param {number} emissiveIntensity 发光强度
     */
    function updateBodyColor(color, emissiveIntensity) {
        playerRef.mesh.children.forEach(function(child) {
            if (child.isMesh && child.material && !child.name) {
                child.material.color = new THREE.Color(color);
                if (child.material.emissive) {
                    child.material.emissive = new THREE.Color(color);
                    child.material.emissiveIntensity = emissiveIntensity;
                }
            }
        });
    }
    
    /**
     * 更新附件
     * @param {Array} attachmentList 附件列表
     */
    function updateAttachments(attachmentList) {
        // 移除不需要的附件
        Object.keys(attachments).forEach(function(key) {
            if (attachmentList.indexOf(key) === -1) {
                if (attachments[key]) {
                    playerRef.mesh.remove(attachments[key]);
                    attachments[key] = null;
                }
            }
        });
        
        // 添加新附件
        attachmentList.forEach(function(type) {
            if (!attachments[type]) {
                attachments[type] = createAttachment(type);
                if (attachments[type]) {
                    playerRef.mesh.add(attachments[type]);
                }
            }
        });
    }
    
    /**
     * 创建附件
     * @param {string} type 附件类型
     * @returns {THREE.Mesh} 附件Mesh
     */
    function createAttachment(type) {
        var config = LEVEL_VISUALS[currentLevel - 1];
        var color = config.bodyColor;
        
        switch (type) {
            case 'backpack':
                return createBackpack(color);
            case 'shoulders':
                return createShoulders(color);
            case 'helmet':
                return createHelmet(color);
            case 'aura':
                return createAura(color);
            default:
                return null;
        }
    }
    
    /**
     * 创建背包
     * @param {number} color 颜色
     * @returns {THREE.Group} 背包组
     */
    function createBackpack(color) {
        var group = new THREE.Group();
        group.name = 'backpack';
        
        // 主背包
        var bagGeo = new THREE.BoxGeometry(0.6, 0.8, 0.35);
        var bagMat = new THREE.MeshLambertMaterial({
            color: darkenColor(color, 0.3),
            emissive: color,
            emissiveIntensity: 0.1
        });
        var bag = new THREE.Mesh(bagGeo, bagMat);
        bag.position.set(0, 0.1, -0.5);
        group.add(bag);
        
        // 背带
        var strapGeo = new THREE.BoxGeometry(0.08, 0.6, 0.05);
        var strapMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
        
        var leftStrap = new THREE.Mesh(strapGeo, strapMat);
        leftStrap.position.set(0.2, 0.3, -0.3);
        group.add(leftStrap);
        
        var rightStrap = new THREE.Mesh(strapGeo, strapMat);
        rightStrap.position.set(-0.2, 0.3, -0.3);
        group.add(rightStrap);
        
        return group;
    }
    
    /**
     * 创建肩甲
     * @param {number} color 颜色
     * @returns {THREE.Group} 肩甲组
     */
    function createShoulders(color) {
        var group = new THREE.Group();
        group.name = 'shoulders';
        
        var shoulderGeo = new THREE.BoxGeometry(0.35, 0.2, 0.3);
        var shoulderMat = new THREE.MeshLambertMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.3
        });
        
        // 左肩甲
        var leftShoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
        leftShoulder.position.set(0.55, 0.6, 0);
        leftShoulder.rotation.z = -0.3;
        group.add(leftShoulder);
        
        // 右肩甲
        var rightShoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
        rightShoulder.position.set(-0.55, 0.6, 0);
        rightShoulder.rotation.z = 0.3;
        group.add(rightShoulder);
        
        // 肩甲发光边缘
        var edgeGeo = new THREE.EdgesGeometry(shoulderGeo);
        var edgeMat = new THREE.LineBasicMaterial({ color: lightenColor(color, 0.5) });
        
        var leftEdge = new THREE.LineSegments(edgeGeo, edgeMat);
        leftEdge.position.copy(leftShoulder.position);
        leftEdge.rotation.copy(leftShoulder.rotation);
        group.add(leftEdge);
        
        var rightEdge = new THREE.LineSegments(edgeGeo, edgeMat);
        rightEdge.position.copy(rightShoulder.position);
        rightEdge.rotation.copy(rightShoulder.rotation);
        group.add(rightEdge);
        
        return group;
    }
    
    /**
     * 创建头盔
     * @param {number} color 颜色
     * @returns {THREE.Group} 头盔组
     */
    function createHelmet(color) {
        var group = new THREE.Group();
        group.name = 'helmet';
        
        // 头盔主体
        var helmetGeo = new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6);
        var helmetMat = new THREE.MeshLambertMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.2
        });
        var helmet = new THREE.Mesh(helmetGeo, helmetMat);
        helmet.position.y = 1.1;
        helmet.rotation.x = -0.1;
        group.add(helmet);
        
        // 面罩
        var visorGeo = new THREE.BoxGeometry(0.4, 0.15, 0.1);
        var visorMat = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.6
        });
        var visor = new THREE.Mesh(visorGeo, visorMat);
        visor.position.set(0, 1.05, 0.45);
        group.add(visor);
        
        return group;
    }
    
    /**
     * 创建光环
     * @param {number} color 颜色
     * @returns {THREE.Group} 光环组
     */
    function createAura(color) {
        var group = new THREE.Group();
        group.name = 'aura';
        
        // 脚下光环
        var auraGeo = new THREE.RingGeometry(0.6, 0.9, 24);
        var auraMat = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide
        });
        var aura = new THREE.Mesh(auraGeo, auraMat);
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = 0.05;
        group.add(aura);
        
        // 内圈
        var innerGeo = new THREE.RingGeometry(0.3, 0.5, 16);
        var innerMat = new THREE.MeshBasicMaterial({
            color: lightenColor(color, 0.3),
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });
        var inner = new THREE.Mesh(innerGeo, innerMat);
        inner.rotation.x = -Math.PI / 2;
        inner.position.y = 0.03;
        group.add(inner);
        
        auraMesh = group;
        return group;
    }
    
    /**
     * 更新轮廓效果
     * @param {boolean} hasOutline 是否有轮廓
     * @param {number} color 轮廓颜色
     */
    function updateOutline(hasOutline, color) {
        // 移除旧轮廓
        if (outlineMesh) {
            playerRef.mesh.remove(outlineMesh);
            outlineMesh = null;
        }
        
        if (!hasOutline) return;
        
        // 创建轮廓（半透明放大的外层）
        var outlineGroup = new THREE.Group();
        outlineGroup.name = 'outline';
        
        // 遍历玩家mesh的子对象，为每个创建轮廓
        playerRef.mesh.children.forEach(function(child) {
            if (child.isMesh && child.geometry && !child.name) {
                var outlineGeo = child.geometry.clone();
                var outlineMat = new THREE.MeshBasicMaterial({
                    color: color,
                    transparent: true,
                    opacity: 0.2,
                    side: THREE.BackSide
                });
                var outline = new THREE.Mesh(outlineGeo, outlineMat);
                outline.position.copy(child.position);
                outline.rotation.copy(child.rotation);
                outline.scale.multiplyScalar(1.15);
                outlineGroup.add(outline);
            }
        });
        
        playerRef.mesh.add(outlineGroup);
        outlineMesh = outlineGroup;
    }
    
    /**
     * 更新外显效果（每帧调用）
     * @param {number} delta 帧间隔时间
     * @param {number} elapsedTime 总时间
     */
    function update(delta, elapsedTime) {
        // 光环旋转
        if (auraMesh) {
            auraMesh.rotation.y = elapsedTime * 0.5;
            
            // 脉动效果
            var pulse = 1 + Math.sin(elapsedTime * 3) * 0.1;
            auraMesh.children.forEach(function(child) {
                if (child.material) {
                    child.material.opacity = 0.4 * pulse;
                }
            });
        }
        
        // 轮廓脉动
        if (outlineMesh) {
            var outlinePulse = 1.1 + Math.sin(elapsedTime * 4) * 0.05;
            outlineMesh.children.forEach(function(child) {
                child.scale.set(outlinePulse, outlinePulse, outlinePulse);
            });
        }
    }
    
    /**
     * 根据深入程度计算等级
     * @param {number} difficultyLevel 难度等级
     * @returns {number} 外观等级 (1-5)
     */
    function calculateLevel(difficultyLevel) {
        if (difficultyLevel >= 5) return 5;
        if (difficultyLevel >= 4) return 4;
        if (difficultyLevel >= 3) return 3;
        if (difficultyLevel >= 2) return 2;
        return 1;
    }
    
    /**
     * 根据稀有度提升等级
     * @param {string} rarity 稀有度
     */
    function onRareLootPickup(rarity) {
        if (!playerRef) return;
        
        // 稀有及以上物品触发临时发光
        if (rarity === 'rare' || rarity === 'epic') {
            flashPlayer(rarity === 'epic' ? 0xaa44ff : 0x4488ff);
        }
    }
    
    /**
     * 玩家闪光效果
     * @param {number} color 颜色
     */
    function flashPlayer(color) {
        if (!playerRef || !playerRef.mesh) return;
        
        var originalColors = [];
        
        // 保存原始颜色并设置闪光色
        playerRef.mesh.children.forEach(function(child, index) {
            if (child.isMesh && child.material && !child.name) {
                originalColors[index] = child.material.emissive.clone();
                child.material.emissive = new THREE.Color(color);
                child.material.emissiveIntensity = 1.0;
            }
        });
        
        // 恢复原始颜色
        setTimeout(function() {
            playerRef.mesh.children.forEach(function(child, index) {
                if (child.isMesh && child.material && !child.name && originalColors[index]) {
                    child.material.emissive = originalColors[index];
                    child.material.emissiveIntensity = LEVEL_VISUALS[currentLevel - 1].emissiveIntensity;
                }
            });
        }, 200);
    }
    
    /**
     * 重置角色外显
     */
    function reset() {
        currentLevel = 1;
        attachments = {};
        outlineMesh = null;
        auraMesh = null;
        playerRef = null;
    }
    
    // =========================================================
    // 工具函数
    // =========================================================
    
    function darkenColor(color, amount) {
        var r = (color >> 16) & 0xff;
        var g = (color >> 8) & 0xff;
        var b = color & 0xff;
        
        r = Math.floor(r * (1 - amount));
        g = Math.floor(g * (1 - amount));
        b = Math.floor(b * (1 - amount));
        
        return (r << 16) | (g << 8) | b;
    }
    
    function lightenColor(color, amount) {
        var r = (color >> 16) & 0xff;
        var g = (color >> 8) & 0xff;
        var b = color & 0xff;
        
        r = Math.min(255, Math.floor(r + (255 - r) * amount));
        g = Math.min(255, Math.floor(g + (255 - g) * amount));
        b = Math.min(255, Math.floor(b + (255 - b) * amount));
        
        return (r << 16) | (g << 8) | b;
    }
    
    // =========================================================
    // 公共接口
    // =========================================================
    return {
        init: init,
        bindPlayer: bindPlayer,
        applyLevelVisual: applyLevelVisual,
        update: update,
        calculateLevel: calculateLevel,
        onRareLootPickup: onRareLootPickup,
        flashPlayer: flashPlayer,
        reset: reset,
        LEVEL_VISUALS: LEVEL_VISUALS
    };
    
})();

