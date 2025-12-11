/**
 * =========================================================
 * 搜打撤 - 多场景切换管理器
 * sceneManager.js
 * =========================================================
 * 
 * 实现4种不同场景类型：
 * - rail（铁轨）：深灰地面、铁轨纹路
 * - ocean（海洋浅滩）：浅蓝地面、白色泡沫粒子
 * - grass（草地）：绿色地面、黄色草籽点纹
 * - mud（泥潭）：棕色地面、移动速度降低5%
 */

var SceneManager = (function() {
    'use strict';
    
    // =========================================================
    // 场景配置
    // =========================================================
    var SCENES = {
        rail: {
            name: '铁轨',
            groundColor: 0x2a2a35,
            laneColor: 0x3a3a45,
            lineColor: 0x888899,
            bgColor: 0x1a1a25,
            fogColor: 0x1a1a25,
            ambientColor: 0x667788,
            dirLightColor: 0xccccdd,
            pillarColor: 0x445566,
            pillarLightColor: 0xffaa44,
            // 玩法修改
            speedModifier: 1.0,
            damping: 1.0,
            enemySpawnModifier: 1.0,
            // 特效
            hasRailTracks: true,
            particleType: null
        },
        ocean: {
            name: '海洋浅滩',
            groundColor: 0x1a5577,
            laneColor: 0x2277aa,
            lineColor: 0x88ddff,
            bgColor: 0x0a3355,
            fogColor: 0x0a3355,
            ambientColor: 0x88aacc,
            dirLightColor: 0xffffee,
            pillarColor: 0x558899,
            pillarLightColor: 0x00ffff,
            // 玩法修改
            speedModifier: 1.0,
            damping: 1.3,  // 横向移动阻尼加大
            enemySpawnModifier: 1.0,
            // 特效
            hasRailTracks: false,
            particleType: 'foam'
        },
        grass: {
            name: '草地',
            groundColor: 0x2a5522,
            laneColor: 0x3a7733,
            lineColor: 0x88ff88,
            bgColor: 0x1a3a15,
            fogColor: 0x1a3a15,
            ambientColor: 0x88aa88,
            dirLightColor: 0xffffcc,
            pillarColor: 0x6b4423,
            pillarLightColor: 0xffff66,
            // 玩法修改
            speedModifier: 1.0,
            damping: 1.0,
            enemySpawnModifier: 1.1,  // 敌人生成频率+10%
            // 特效
            hasRailTracks: false,
            particleType: 'seeds'
        },
        mud: {
            name: '泥潭',
            groundColor: 0x4a3a2a,
            laneColor: 0x5a4a3a,
            lineColor: 0xaa9988,
            bgColor: 0x2a2520,
            fogColor: 0x2a2520,
            ambientColor: 0x998877,
            dirLightColor: 0xddccbb,
            pillarColor: 0x5a4a3a,
            pillarLightColor: 0xffaa66,
            // 玩法修改
            speedModifier: 0.95,  // 移动速度-5%
            damping: 1.0,
            enemySpawnModifier: 1.0,
            // 特效
            hasRailTracks: false,
            particleType: 'splash'
        }
    };
    
    var SCENE_ORDER = ['rail', 'ocean', 'grass', 'mud'];
    
    // =========================================================
    // 状态
    // =========================================================
    var currentSceneIndex = 0;
    var currentSceneType = 'rail';
    var currentConfig = null;
    var sceneRef = null;
    var groundSegmentsRef = [];
    var pillarsRef = [];
    var laneTexturesRef = [];
    var sceneParticles = [];
    var transitionProgress = 0;
    var isTransitioning = false;
    
    // =========================================================
    // 初始化
    // =========================================================
    
    /**
     * 初始化场景管理器
     * @param {THREE.Scene} scene Three.js场景
     * @param {Array} groundSegments 地面段引用
     * @param {Array} pillars 路灯引用
     * @param {Array} laneTextures 跑道纹理引用
     */
    function init(scene, groundSegments, pillars, laneTextures) {
        sceneRef = scene;
        groundSegmentsRef = groundSegments;
        pillarsRef = pillars;
        laneTexturesRef = laneTextures;
        currentConfig = SCENES[currentSceneType];
        
        console.log('[SceneManager] 初始化完成，当前场景:', currentSceneType);
    }
    
    /**
     * 加载下一个场景
     */
    function loadNextScene() {
        currentSceneIndex = (currentSceneIndex + 1) % SCENE_ORDER.length;
        var nextType = SCENE_ORDER[currentSceneIndex];
        
        console.log('[SceneManager] 切换场景:', currentSceneType, '->', nextType);
        
        transitionToScene(nextType);
        
        return nextType;
    }
    
    /**
     * 过渡到指定场景
     * @param {string} sceneType 场景类型
     */
    function transitionToScene(sceneType) {
        if (!SCENES[sceneType]) {
            console.error('[SceneManager] 未知场景类型:', sceneType);
            return;
        }
        
        currentSceneType = sceneType;
        currentConfig = SCENES[sceneType];
        isTransitioning = true;
        transitionProgress = 0;
        
        // 应用场景配置
        applySceneConfig(currentConfig);
        
        // 清除旧粒子
        clearParticles();
        
        // 显示过渡提示
        if (typeof Utils !== 'undefined' && Utils.showToast) {
            Utils.showToast('进入 ' + currentConfig.name + ' 区域');
        }
    }
    
    /**
     * 应用场景配置
     * @param {Object} config 场景配置
     */
    function applySceneConfig(config) {
        if (!sceneRef) return;
        
        // 更新背景色
        sceneRef.background = new THREE.Color(config.bgColor);
        
        // 更新雾效
        if (sceneRef.fog) {
            sceneRef.fog.color = new THREE.Color(config.fogColor);
        }
        
        // 更新环境光
        sceneRef.children.forEach(function(child) {
            if (child.isAmbientLight) {
                child.color = new THREE.Color(config.ambientColor);
            } else if (child.isDirectionalLight && child.position.y > 10) {
                child.color = new THREE.Color(config.dirLightColor);
            }
        });
        
        // 更新地面材质
        updateGroundMaterials(config);
        
        // 更新路灯
        updatePillars(config);
    }
    
    /**
     * 更新地面材质
     * @param {Object} config 场景配置
     */
    function updateGroundMaterials(config) {
        groundSegmentsRef.forEach(function(segment) {
            segment.group.children.forEach(function(child) {
                if (child.isMesh && child.material) {
                    // 主地面
                    if (child.geometry && child.geometry.type === 'PlaneGeometry') {
                        if (child.material.map) {
                            // 带纹理的跑道
                            child.material.color = new THREE.Color(0xffffff);
                            updateLaneTexture(child.material.map, config);
                        } else if (child.material.opacity === 0.7) {
                            // 边线
                            child.material.color = new THREE.Color(config.lineColor);
                        } else {
                            // 主地面
                            child.material.color = new THREE.Color(config.groundColor);
                        }
                    }
                }
            });
        });
    }
    
    /**
     * 更新跑道纹理
     * @param {THREE.Texture} texture 纹理对象
     * @param {Object} config 场景配置
     */
    function updateLaneTexture(texture, config) {
        // 重新生成跑道纹理
        if (texture.image && texture.image.getContext) {
            var canvas = texture.image;
            var ctx = canvas.getContext('2d');
            
            // 清空
            ctx.fillStyle = colorToHex(config.laneColor);
            ctx.fillRect(0, 0, 64, 256);
            
            // 纵向条纹
            ctx.fillStyle = colorToHex(lightenColor(config.laneColor, 0.15));
            for (var y = 0; y < 256; y += 32) {
                ctx.fillRect(0, y, 64, 16);
            }
            
            // 铁轨纹路（仅rail场景）
            if (config.hasRailTracks) {
                ctx.fillStyle = '#555566';
                ctx.fillRect(10, 0, 4, 256);
                ctx.fillRect(50, 0, 4, 256);
                
                // 枕木
                ctx.fillStyle = '#443322';
                for (var y2 = 0; y2 < 256; y2 += 24) {
                    ctx.fillRect(8, y2, 48, 8);
                }
            }
            
            // 中心线
            ctx.fillStyle = colorToHex(config.lineColor);
            ctx.globalAlpha = 0.3;
            ctx.fillRect(28, 0, 8, 256);
            ctx.globalAlpha = 1.0;
            
            texture.needsUpdate = true;
        }
    }
    
    /**
     * 更新路灯
     * @param {Object} config 场景配置
     */
    function updatePillars(config) {
        pillarsRef.forEach(function(pillar) {
            // 更新柱子颜色
            var pillarMesh = pillar.group.children[0];
            if (pillarMesh && pillarMesh.material) {
                pillarMesh.material.color = new THREE.Color(config.pillarColor);
            }
            
            // 更新灯光颜色
            if (pillar.light && pillar.light.material) {
                pillar.light.material.color = new THREE.Color(config.pillarLightColor);
            }
        });
    }
    
    /**
     * 更新场景（每帧调用）
     * @param {number} delta 帧间隔时间
     * @param {number} playerZ 玩家Z坐标
     */
    function update(delta, playerZ) {
        // 更新过渡效果
        if (isTransitioning) {
            transitionProgress += delta * 2;
            if (transitionProgress >= 1) {
                isTransitioning = false;
                transitionProgress = 1;
            }
        }
        
        // 更新粒子效果
        updateParticles(delta, playerZ);
        
        // 生成新粒子
        if (currentConfig && currentConfig.particleType) {
            spawnParticles(playerZ);
        }
    }
    
    // =========================================================
    // 粒子系统
    // =========================================================
    
    /**
     * 生成粒子
     * @param {number} playerZ 玩家Z坐标
     */
    function spawnParticles(playerZ) {
        if (!currentConfig || !currentConfig.particleType) return;
        
        // 控制粒子密度
        if (Math.random() > 0.15) return;
        if (sceneParticles.length > 50) return;
        
        var particle = createParticle(currentConfig.particleType, playerZ);
        if (particle) {
            sceneRef.add(particle.mesh);
            sceneParticles.push(particle);
        }
    }
    
    /**
     * 创建粒子
     * @param {string} type 粒子类型
     * @param {number} playerZ 玩家Z坐标
     * @returns {Object} 粒子对象
     */
    function createParticle(type, playerZ) {
        var particle = {
            mesh: null,
            velocity: { x: 0, y: 0, z: 0 },
            life: 3,
            maxLife: 3
        };
        
        var laneWidth = CONFIG.LANE.SPACING * 1.5;
        var x = (Math.random() - 0.5) * laneWidth * 2;
        var z = playerZ + 30 + Math.random() * 50;
        
        switch (type) {
            case 'foam':
                // 海洋泡沫
                var foamGeo = new THREE.SphereGeometry(0.15 + Math.random() * 0.2, 6, 6);
                var foamMat = new THREE.MeshBasicMaterial({
                    color: 0xffffff,
                    transparent: true,
                    opacity: 0.6
                });
                particle.mesh = new THREE.Mesh(foamGeo, foamMat);
                particle.mesh.position.set(x, 0.1, z);
                particle.velocity = { x: (Math.random() - 0.5) * 0.5, y: 0, z: -0.5 };
                break;
                
            case 'seeds':
                // 草籽
                var seedGeo = new THREE.SphereGeometry(0.05, 4, 4);
                var seedMat = new THREE.MeshBasicMaterial({
                    color: 0xffff66,
                    transparent: true,
                    opacity: 0.8
                });
                particle.mesh = new THREE.Mesh(seedGeo, seedMat);
                particle.mesh.position.set(x, 0.3 + Math.random() * 0.5, z);
                particle.velocity = { 
                    x: (Math.random() - 0.5) * 2, 
                    y: Math.random() * 0.5, 
                    z: -1 
                };
                particle.life = 2;
                particle.maxLife = 2;
                break;
                
            case 'splash':
                // 泥浆飞溅
                var splashGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
                var splashMat = new THREE.MeshLambertMaterial({
                    color: 0x6a5a4a,
                    transparent: true,
                    opacity: 0.7
                });
                particle.mesh = new THREE.Mesh(splashGeo, splashMat);
                particle.mesh.position.set(x, 0.2, z);
                particle.velocity = { 
                    x: (Math.random() - 0.5) * 1.5, 
                    y: 1 + Math.random(), 
                    z: -0.5 
                };
                particle.life = 1.5;
                particle.maxLife = 1.5;
                break;
                
            default:
                return null;
        }
        
        return particle;
    }
    
    /**
     * 更新粒子
     * @param {number} delta 帧间隔时间
     * @param {number} playerZ 玩家Z坐标
     */
    function updateParticles(delta, playerZ) {
        for (var i = sceneParticles.length - 1; i >= 0; i--) {
            var p = sceneParticles[i];
            
            // 更新位置
            p.mesh.position.x += p.velocity.x * delta;
            p.mesh.position.y += p.velocity.y * delta;
            p.mesh.position.z += p.velocity.z * delta;
            
            // 重力（泥浆和草籽）
            if (currentConfig.particleType === 'splash' || currentConfig.particleType === 'seeds') {
                p.velocity.y -= 5 * delta;
                if (p.mesh.position.y < 0.1) {
                    p.mesh.position.y = 0.1;
                    p.velocity.y = 0;
                }
            }
            
            // 更新生命周期
            p.life -= delta;
            
            // 淡出
            if (p.mesh.material) {
                p.mesh.material.opacity = (p.life / p.maxLife) * 0.7;
            }
            
            // 清理
            if (p.life <= 0 || p.mesh.position.z < playerZ - 20) {
                sceneRef.remove(p.mesh);
                sceneParticles.splice(i, 1);
            }
        }
    }
    
    /**
     * 清除所有粒子
     */
    function clearParticles() {
        sceneParticles.forEach(function(p) {
            sceneRef.remove(p.mesh);
        });
        sceneParticles = [];
    }
    
    // =========================================================
    // 工具函数
    // =========================================================
    
    /**
     * 颜色数值转十六进制字符串
     * @param {number} color 颜色数值
     * @returns {string} 十六进制颜色字符串
     */
    function colorToHex(color) {
        return '#' + ('000000' + color.toString(16)).slice(-6);
    }
    
    /**
     * 使颜色变亮
     * @param {number} color 颜色数值
     * @param {number} amount 增亮量 (0-1)
     * @returns {number} 变亮后的颜色
     */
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
    // 获取器
    // =========================================================
    
    /**
     * 获取当前场景类型
     * @returns {string} 场景类型
     */
    function getCurrentType() {
        return currentSceneType;
    }
    
    /**
     * 获取当前场景配置
     * @returns {Object} 场景配置
     */
    function getCurrentConfig() {
        return currentConfig;
    }
    
    /**
     * 获取速度修正系数
     * @returns {number} 速度修正系数
     */
    function getSpeedModifier() {
        return currentConfig ? currentConfig.speedModifier : 1.0;
    }
    
    /**
     * 获取横向移动阻尼
     * @returns {number} 阻尼系数
     */
    function getDamping() {
        return currentConfig ? currentConfig.damping : 1.0;
    }
    
    /**
     * 获取敌人生成频率修正
     * @returns {number} 生成频率修正系数
     */
    function getEnemySpawnModifier() {
        return currentConfig ? currentConfig.enemySpawnModifier : 1.0;
    }
    
    /**
     * 重置场景管理器
     */
    function reset() {
        currentSceneIndex = 0;
        currentSceneType = 'rail';
        currentConfig = SCENES.rail;
        clearParticles();
        
        // 重新应用初始场景
        if (sceneRef) {
            applySceneConfig(currentConfig);
        }
    }
    
    // =========================================================
    // 公共接口
    // =========================================================
    return {
        init: init,
        loadNextScene: loadNextScene,
        transitionToScene: transitionToScene,
        update: update,
        getCurrentType: getCurrentType,
        getCurrentConfig: getCurrentConfig,
        getSpeedModifier: getSpeedModifier,
        getDamping: getDamping,
        getEnemySpawnModifier: getEnemySpawnModifier,
        reset: reset,
        SCENES: SCENES
    };
    
})();

