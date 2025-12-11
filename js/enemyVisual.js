/**
 * =========================================================
 * 搜打撤 - 敌人视觉增强系统
 * enemyVisual.js
 * =========================================================
 * 
 * 功能：
 * - 3种敌人类型视觉区分（low/high/full）
 * - 敌人等级外显（尖刺、发光等）
 * - 受击闪白效果
 * - 死亡爆炸粒子
 */

var EnemyVisual = (function() {
    'use strict';
    
    // =========================================================
    // 敌人类型配置
    // =========================================================
    var ENEMY_TYPES = {
        low: {
            name: '矮障碍',
            color: 0xffcc00,          // 黄色
            emissiveIntensity: 0.3,
            heightScale: 0.5,
            description: '跳跃可越过'
        },
        high: {
            name: '高障碍',
            color: 0x00aaff,          // 蓝色
            emissiveIntensity: 0.4,
            heightScale: 1.0,
            description: '滑铲可钻过'
        },
        full: {
            name: '完整障碍',
            color: 0xff4466,          // 红色
            emissiveIntensity: 0.35,
            heightScale: 1.0,
            description: '必须换道或射击'
        }
    };
    
    // 追踪敌人配置
    var CHASER_CONFIG = {
        color: 0xff2244,
        emissiveIntensity: 0.5,
        pulseSpeed: 8
    };
    
    // 稀有敌人配置（高难度时出现）
    var ELITE_CONFIG = {
        color: 0xaa00ff,
        emissiveIntensity: 0.7,
        hasSpikes: true,
        healthMultiplier: 2.0
    };
    
    // =========================================================
    // 状态
    // =========================================================
    var sceneRef = null;
    var hitFlashQueue = [];    // 闪白队列
    
    // =========================================================
    // 初始化
    // =========================================================
    
    /**
     * 初始化敌人视觉系统
     * @param {THREE.Scene} scene Three.js场景
     */
    function init(scene) {
        sceneRef = scene;
        hitFlashQueue = [];
        console.log('[EnemyVisual] 初始化完成');
    }
    
    /**
     * 创建矮障碍Mesh（可跳跃）
     * @param {Object} size 尺寸配置
     * @param {number} baseColor 基础颜色（可选）
     * @param {boolean} isElite 是否为精英
     * @returns {THREE.Group} 敌人组
     */
    function createLowObstacle(size, baseColor, isElite) {
        var group = new THREE.Group();
        var config = ENEMY_TYPES.low;
        var color = baseColor || config.color;
        
        // 矮方块主体
        var height = size.HEIGHT * config.heightScale;
        var geo = new THREE.BoxGeometry(size.WIDTH, height, size.DEPTH);
        var mat = new THREE.MeshLambertMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: config.emissiveIntensity
        });
        var body = new THREE.Mesh(geo, mat);
        body.position.y = 0;
        group.add(body);
        
        // 顶部警示条纹（黄色）
        var stripeGeo = new THREE.BoxGeometry(size.WIDTH + 0.15, 0.12, size.DEPTH + 0.15);
        var stripeMat = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.85
        });
        var stripe = new THREE.Mesh(stripeGeo, stripeMat);
        stripe.position.y = height / 2 + 0.06;
        group.add(stripe);
        
        // 边缘高亮
        var edgesGeo = new THREE.EdgesGeometry(geo);
        var edgesMat = new THREE.LineBasicMaterial({ color: 0xffcc00, linewidth: 2 });
        var edges = new THREE.LineSegments(edgesGeo, edgesMat);
        group.add(edges);
        
        // 精英标记
        if (isElite) {
            addEliteMarker(group, height / 2 + 0.3, ELITE_CONFIG.color);
        }
        
        // 跳跃提示箭头
        var arrowGeo = new THREE.ConeGeometry(0.15, 0.3, 4);
        var arrowMat = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.7
        });
        var arrow = new THREE.Mesh(arrowGeo, arrowMat);
        arrow.position.y = height / 2 + 0.4;
        arrow.name = 'jumpIndicator';
        group.add(arrow);
        
        return group;
    }
    
    /**
     * 创建高障碍Mesh（可滑铲钻过）
     * @param {Object} size 尺寸配置
     * @param {number} bottomGap 底部空隙高度
     * @param {number} baseColor 基础颜色（可选）
     * @param {boolean} isElite 是否为精英
     * @returns {THREE.Group} 敌人组
     */
    function createHighObstacle(size, bottomGap, baseColor, isElite) {
        var group = new THREE.Group();
        var config = ENEMY_TYPES.high;
        var color = baseColor || config.color;
        
        // 悬浮的横杆主体
        var barHeight = size.HEIGHT - bottomGap;
        var geo = new THREE.BoxGeometry(size.WIDTH * 1.5, barHeight, size.DEPTH * 0.5);
        var mat = new THREE.MeshLambertMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: config.emissiveIntensity
        });
        var body = new THREE.Mesh(geo, mat);
        body.position.y = bottomGap + barHeight / 2;
        group.add(body);
        
        // 两侧支柱
        var pillarGeo = new THREE.CylinderGeometry(0.12, 0.15, size.HEIGHT + bottomGap, 8);
        var pillarMat = new THREE.MeshLambertMaterial({ 
            color: 0x556688,
            emissive: 0x223344,
            emissiveIntensity: 0.2
        });
        
        var leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
        leftPillar.position.set(-size.WIDTH * 0.75, (size.HEIGHT + bottomGap) / 2 - barHeight / 2, 0);
        group.add(leftPillar);
        
        var rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
        rightPillar.position.set(size.WIDTH * 0.75, (size.HEIGHT + bottomGap) / 2 - barHeight / 2, 0);
        group.add(rightPillar);
        
        // 底部警示发光条
        var warningGeo = new THREE.BoxGeometry(size.WIDTH * 1.5, 0.1, size.DEPTH * 0.6);
        var warningMat = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.65
        });
        var warning = new THREE.Mesh(warningGeo, warningMat);
        warning.position.y = bottomGap + 0.05;
        warning.name = 'slideIndicator';
        group.add(warning);
        
        // 边缘高亮
        var edgesGeo = new THREE.EdgesGeometry(geo);
        var edgesMat = new THREE.LineBasicMaterial({ color: 0x00ccff });
        var edges = new THREE.LineSegments(edgesGeo, edgesMat);
        edges.position.copy(body.position);
        group.add(edges);
        
        // 精英标记
        if (isElite) {
            addEliteMarker(group, bottomGap + barHeight + 0.3, ELITE_CONFIG.color);
        }
        
        return group;
    }
    
    /**
     * 创建完整障碍Mesh（必须换道/射击）
     * @param {Object} size 尺寸配置
     * @param {number} baseColor 基础颜色（可选）
     * @param {boolean} isChaser 是否为追踪型
     * @param {boolean} isElite 是否为精英
     * @returns {THREE.Group} 敌人组
     */
    function createFullObstacle(size, baseColor, isChaser, isElite) {
        var group = new THREE.Group();
        var config = isChaser ? CHASER_CONFIG : ENEMY_TYPES.full;
        var color = baseColor || config.color;
        
        // 主体立方体
        var geo = new THREE.BoxGeometry(size.WIDTH, size.HEIGHT, size.DEPTH);
        var mat = new THREE.MeshLambertMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: config.emissiveIntensity
        });
        var body = new THREE.Mesh(geo, mat);
        group.add(body);
        
        // 边缘高亮框
        var edgesGeo = new THREE.EdgesGeometry(geo);
        var edgesMat = new THREE.LineBasicMaterial({
            color: isChaser ? 0xff6666 : 0xffaaaa
        });
        var edges = new THREE.LineSegments(edgesGeo, edgesMat);
        group.add(edges);
        
        // 顶部标记球
        var markerGeo = new THREE.SphereGeometry(isChaser ? 0.28 : 0.2, 8, 8);
        var markerMat = new THREE.MeshBasicMaterial({
            color: isChaser ? 0xff0000 : 0xff6666,
            transparent: true,
            opacity: 0.9
        });
        var marker = new THREE.Mesh(markerGeo, markerMat);
        marker.position.y = size.HEIGHT / 2 + 0.25;
        marker.name = 'marker';
        group.add(marker);
        
        // 追踪型敌人添加警示锥
        if (isChaser) {
            var warningGeo = new THREE.ConeGeometry(0.25, 0.45, 4);
            var warningMat = new THREE.MeshBasicMaterial({
                color: 0xff0000,
                transparent: true,
                opacity: 0.75
            });
            var warning = new THREE.Mesh(warningGeo, warningMat);
            warning.position.y = size.HEIGHT / 2 + 0.7;
            warning.rotation.x = Math.PI;
            warning.name = 'chaserWarning';
            group.add(warning);
        }
        
        // 精英敌人添加尖刺
        if (isElite) {
            addSpikes(group, size);
            addEliteMarker(group, size.HEIGHT / 2 + 0.5, ELITE_CONFIG.color);
        }
        
        return group;
    }
    
    /**
     * 添加精英标记
     * @param {THREE.Group} group 敌人组
     * @param {number} y Y坐标
     * @param {number} color 颜色
     */
    function addEliteMarker(group, y, color) {
        // 发光光环
        var ringGeo = new THREE.RingGeometry(0.3, 0.4, 16);
        var ringMat = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide
        });
        var ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = y + 0.2;
        ring.name = 'eliteRing';
        group.add(ring);
    }
    
    /**
     * 添加尖刺装饰
     * @param {THREE.Group} group 敌人组
     * @param {Object} size 尺寸
     */
    function addSpikes(group, size) {
        var spikeGeo = new THREE.ConeGeometry(0.12, 0.35, 4);
        var spikeMat = new THREE.MeshLambertMaterial({
            color: 0xff00ff,
            emissive: 0xaa00aa,
            emissiveIntensity: 0.4
        });
        
        // 顶部4个尖刺
        var positions = [
            { x: size.WIDTH / 3, z: size.DEPTH / 3 },
            { x: -size.WIDTH / 3, z: size.DEPTH / 3 },
            { x: size.WIDTH / 3, z: -size.DEPTH / 3 },
            { x: -size.WIDTH / 3, z: -size.DEPTH / 3 }
        ];
        
        positions.forEach(function(pos) {
            var spike = new THREE.Mesh(spikeGeo, spikeMat);
            spike.position.set(pos.x, size.HEIGHT / 2 + 0.15, pos.z);
            spike.name = 'spike';
            group.add(spike);
        });
    }
    
    /**
     * 触发敌人受击闪白
     * @param {Object} enemy 敌人对象
     */
    function triggerHitFlash(enemy) {
        if (!enemy || !enemy.mesh) return;
        
        var body = enemy.body || enemy.mesh.children[0];
        if (!body || !body.material) return;
        
        // 保存原始颜色
        var originalColor = body.material.color.clone();
        var originalEmissive = body.material.emissive ? body.material.emissive.clone() : null;
        
        // 设置为白色
        body.material.color.setHex(0xffffff);
        if (body.material.emissive) {
            body.material.emissive.setHex(0xffffff);
            body.material.emissiveIntensity = 1.0;
        }
        
        // 添加到恢复队列
        hitFlashQueue.push({
            body: body,
            originalColor: originalColor,
            originalEmissive: originalEmissive,
            originalEmissiveIntensity: enemy.originalEmissiveIntensity || 0.3,
            timer: 0.05
        });
    }
    
    /**
     * 更新闪白效果
     * @param {number} delta 帧间隔时间
     */
    function updateHitFlashes(delta) {
        for (var i = hitFlashQueue.length - 1; i >= 0; i--) {
            var flash = hitFlashQueue[i];
            flash.timer -= delta;
            
            if (flash.timer <= 0) {
                // 恢复原始颜色
                if (flash.body && flash.body.material) {
                    flash.body.material.color.copy(flash.originalColor);
                    if (flash.originalEmissive && flash.body.material.emissive) {
                        flash.body.material.emissive.copy(flash.originalEmissive);
                        flash.body.material.emissiveIntensity = flash.originalEmissiveIntensity;
                    }
                }
                hitFlashQueue.splice(i, 1);
            }
        }
    }
    
    /**
     * 更新敌人视觉效果（每帧调用）
     * @param {number} delta 帧间隔时间
     * @param {number} elapsedTime 总时间
     * @param {Array} enemies 敌人数组
     */
    function update(delta, elapsedTime, enemies) {
        // 更新闪白效果
        updateHitFlashes(delta);
        
        // 更新追踪敌人的脉动效果
        if (enemies) {
            enemies.forEach(function(enemy) {
                if (enemy.isChaser && enemy.mesh) {
                    // 警告锥脉动
                    var warning = enemy.mesh.getObjectByName('chaserWarning');
                    if (warning) {
                        var pulse = 1 + Math.sin(elapsedTime * CHASER_CONFIG.pulseSpeed) * 0.25;
                        warning.scale.set(pulse, pulse, pulse);
                    }
                    
                    // 标记球脉动
                    var marker = enemy.mesh.getObjectByName('marker');
                    if (marker) {
                        marker.material.opacity = 0.7 + Math.sin(elapsedTime * 6) * 0.3;
                    }
                }
                
                // 跳跃指示器动画
                var jumpIndicator = enemy.mesh.getObjectByName('jumpIndicator');
                if (jumpIndicator) {
                    jumpIndicator.position.y = (enemy.size.HEIGHT * 0.5) / 2 + 0.4 + Math.sin(elapsedTime * 4) * 0.1;
                }
                
                // 滑铲指示器脉动
                var slideIndicator = enemy.mesh.getObjectByName('slideIndicator');
                if (slideIndicator) {
                    slideIndicator.material.opacity = 0.5 + Math.sin(elapsedTime * 5) * 0.15;
                }
                
                // 精英光环旋转
                var eliteRing = enemy.mesh.getObjectByName('eliteRing');
                if (eliteRing) {
                    eliteRing.rotation.z = elapsedTime * 2;
                }
            });
        }
    }
    
    /**
     * 获取敌人类型配置
     * @param {string} type 类型
     * @returns {Object} 配置
     */
    function getTypeConfig(type) {
        return ENEMY_TYPES[type] || ENEMY_TYPES.full;
    }
    
    /**
     * 重置敌人视觉系统
     */
    function reset() {
        hitFlashQueue = [];
    }
    
    // =========================================================
    // 公共接口
    // =========================================================
    return {
        init: init,
        createLowObstacle: createLowObstacle,
        createHighObstacle: createHighObstacle,
        createFullObstacle: createFullObstacle,
        triggerHitFlash: triggerHitFlash,
        update: update,
        getTypeConfig: getTypeConfig,
        reset: reset,
        ENEMY_TYPES: ENEMY_TYPES,
        CHASER_CONFIG: CHASER_CONFIG,
        ELITE_CONFIG: ELITE_CONFIG
    };
    
})();

