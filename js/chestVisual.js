/**
 * =========================================================
 * 搜打撤 - 宝箱视觉增强系统
 * chestVisual.js
 * =========================================================
 * 
 * 功能：
 * - 4种稀有度宝箱外观区分
 * - 宝箱动画效果（旋转、发光、粒子）
 * - 搜索/开启特效
 */

var ChestVisual = (function() {
    'use strict';
    
    // =========================================================
    // 稀有度配置
    // =========================================================
    var RARITY_CONFIGS = {
        common: {
            name: '普通',
            color: 0x777788,
            emissiveColor: 0x333344,
            emissiveIntensity: 0.1,
            hasRotation: false,
            hasParticles: false,
            hasBeam: false,
            rotationSpeed: 0
        },
        uncommon: {
            name: '优秀',
            color: 0x44cc44,
            emissiveColor: 0x22aa22,
            emissiveIntensity: 0.25,
            hasRotation: true,
            hasParticles: false,
            hasBeam: false,
            rotationSpeed: 0.5
        },
        rare: {
            name: '稀有',
            color: 0x4488ff,
            emissiveColor: 0x2266dd,
            emissiveIntensity: 0.4,
            hasRotation: true,
            hasParticles: true,
            hasBeam: false,
            rotationSpeed: 0.8,
            particleColor: 0x66aaff
        },
        epic: {
            name: '史诗',
            color: 0xaa44ff,
            emissiveColor: 0x8822dd,
            emissiveIntensity: 0.55,
            hasRotation: true,
            hasParticles: true,
            hasBeam: true,
            rotationSpeed: 1.2,
            particleColor: 0xcc66ff,
            beamColor: 0xaa44ff
        }
    };
    
    // =========================================================
    // 状态
    // =========================================================
    var sceneRef = null;
    var chestAnimations = [];   // 宝箱动画状态
    
    // =========================================================
    // 初始化
    // =========================================================
    
    /**
     * 初始化宝箱视觉系统
     * @param {THREE.Scene} scene Three.js场景
     */
    function init(scene) {
        sceneRef = scene;
        chestAnimations = [];
        console.log('[ChestVisual] 初始化完成');
    }
    
    /**
     * 创建宝箱Mesh
     * @param {string} rarity 稀有度
     * @param {number} size 尺寸
     * @returns {THREE.Group} 宝箱组
     */
    function createChestMesh(rarity, size) {
        rarity = rarity || 'common';
        size = size || 1.2;
        
        var config = RARITY_CONFIGS[rarity] || RARITY_CONFIGS.common;
        var group = new THREE.Group();
        
        // 宝箱主体（圆角方块效果）
        var bodyGeo = new THREE.BoxGeometry(size, size * 0.7, size * 0.8);
        var bodyMat = new THREE.MeshLambertMaterial({
            color: config.color,
            emissive: config.emissiveColor,
            emissiveIntensity: config.emissiveIntensity
        });
        var body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = size * 0.35;
        group.add(body);
        
        // 宝箱盖子
        var lidGeo = new THREE.BoxGeometry(size * 1.05, size * 0.25, size * 0.85);
        var lidMat = new THREE.MeshLambertMaterial({
            color: darkenColor(config.color, 0.2),
            emissive: config.emissiveColor,
            emissiveIntensity: config.emissiveIntensity * 0.8
        });
        var lid = new THREE.Mesh(lidGeo, lidMat);
        lid.position.y = size * 0.75;
        lid.name = 'lid';
        group.add(lid);
        
        // 宝箱锁扣
        var lockGeo = new THREE.BoxGeometry(size * 0.2, size * 0.25, size * 0.1);
        var lockMat = new THREE.MeshLambertMaterial({
            color: 0xffcc00,
            emissive: 0xffaa00,
            emissiveIntensity: 0.4
        });
        var lock = new THREE.Mesh(lockGeo, lockMat);
        lock.position.set(0, size * 0.55, size * 0.4);
        group.add(lock);
        
        // 边缘高亮
        var edgeColor = lightenColor(config.color, 0.4);
        var bodyEdges = new THREE.EdgesGeometry(bodyGeo);
        var edgesMat = new THREE.LineBasicMaterial({ color: edgeColor });
        var edges = new THREE.LineSegments(bodyEdges, edgesMat);
        edges.position.copy(body.position);
        group.add(edges);
        
        // 稀有度特效
        if (config.hasBeam) {
            addLightBeam(group, size, config.beamColor);
        }
        
        if (config.hasParticles) {
            addAmbientParticles(group, size, config.particleColor);
        }
        
        // 底部发光圈
        if (rarity !== 'common') {
            addGlowCircle(group, size, config.color);
        }
        
        // 保存动画状态
        var animState = {
            group: group,
            config: config,
            size: size,
            rarity: rarity,
            floatOffset: Math.random() * Math.PI * 2,
            particles: []
        };
        chestAnimations.push(animState);
        
        return group;
    }
    
    /**
     * 创建神秘宝箱（开启前不显示稀有度）
     * @param {number} size 尺寸
     * @returns {THREE.Group} 宝箱组
     */
    function createMysteryChest(size) {
        size = size || 1.2;
        var group = new THREE.Group();
        
        // 神秘宝箱 - 统一金色外观
        var mysteryColor = 0xccaa55;
        var glowColor = 0xffdd66;
        
        // 宝箱主体
        var bodyGeo = new THREE.BoxGeometry(size, size * 0.7, size * 0.8);
        var bodyMat = new THREE.MeshLambertMaterial({
            color: mysteryColor,
            emissive: glowColor,
            emissiveIntensity: 0.25
        });
        var body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = size * 0.35;
        group.add(body);
        
        // 宝箱盖子
        var lidGeo = new THREE.BoxGeometry(size * 1.05, size * 0.25, size * 0.85);
        var lidMat = new THREE.MeshLambertMaterial({
            color: darkenColor(mysteryColor, 0.15),
            emissive: glowColor,
            emissiveIntensity: 0.2
        });
        var lid = new THREE.Mesh(lidGeo, lidMat);
        lid.position.y = size * 0.75;
        lid.name = 'lid';
        group.add(lid);
        
        // 问号标记
        var questionGeo = new THREE.SphereGeometry(size * 0.15, 8, 8);
        var questionMat = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.8
        });
        var question = new THREE.Mesh(questionGeo, questionMat);
        question.position.set(0, size * 0.9, 0);
        question.name = 'mysteryMarker';
        group.add(question);
        
        // 锁扣
        var lockGeo = new THREE.BoxGeometry(size * 0.2, size * 0.25, size * 0.1);
        var lockMat = new THREE.MeshLambertMaterial({
            color: 0xffcc00,
            emissive: 0xffaa00,
            emissiveIntensity: 0.4
        });
        var lock = new THREE.Mesh(lockGeo, lockMat);
        lock.position.set(0, size * 0.55, size * 0.4);
        group.add(lock);
        
        // 边缘
        var edgesGeo = new THREE.EdgesGeometry(bodyGeo);
        var edgesMat = new THREE.LineBasicMaterial({ color: 0xffdd88 });
        var edges = new THREE.LineSegments(edgesGeo, edgesMat);
        edges.position.copy(body.position);
        group.add(edges);
        
        // 底部发光
        addGlowCircle(group, size, glowColor);
        
        // 保存动画状态
        var animState = {
            group: group,
            config: { hasRotation: true, rotationSpeed: 0.3 },
            size: size,
            rarity: 'mystery',
            floatOffset: Math.random() * Math.PI * 2,
            particles: []
        };
        chestAnimations.push(animState);
        
        return group;
    }
    
    /**
     * 添加光柱效果
     * @param {THREE.Group} group 宝箱组
     * @param {number} size 尺寸
     * @param {number} color 颜色
     */
    function addLightBeam(group, size, color) {
        // 光柱（透明平面）
        var beamGeo = new THREE.PlaneGeometry(size * 0.8, size * 4);
        var beamMat = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.25,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });
        
        // 两个交叉的平面形成光柱
        var beam1 = new THREE.Mesh(beamGeo, beamMat);
        beam1.position.y = size * 2.5;
        beam1.name = 'beam1';
        group.add(beam1);
        
        var beam2 = new THREE.Mesh(beamGeo, beamMat);
        beam2.rotation.y = Math.PI / 2;
        beam2.position.y = size * 2.5;
        beam2.name = 'beam2';
        group.add(beam2);
    }
    
    /**
     * 添加环境粒子
     * @param {THREE.Group} group 宝箱组
     * @param {number} size 尺寸
     * @param {number} color 颜色
     */
    function addAmbientParticles(group, size, color) {
        var particleCount = 6;
        
        for (var i = 0; i < particleCount; i++) {
            var pGeo = new THREE.SphereGeometry(0.06, 4, 4);
            var pMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.7
            });
            var particle = new THREE.Mesh(pGeo, pMat);
            
            // 随机分布在宝箱周围
            var angle = (i / particleCount) * Math.PI * 2;
            var radius = size * 0.6;
            particle.position.set(
                Math.cos(angle) * radius,
                size * 0.5 + Math.random() * size * 0.5,
                Math.sin(angle) * radius
            );
            particle.userData.angle = angle;
            particle.userData.baseY = particle.position.y;
            particle.name = 'ambientParticle_' + i;
            group.add(particle);
        }
    }
    
    /**
     * 添加底部发光圈
     * @param {THREE.Group} group 宝箱组
     * @param {number} size 尺寸
     * @param {number} color 颜色
     */
    function addGlowCircle(group, size, color) {
        var circleGeo = new THREE.RingGeometry(size * 0.5, size * 0.7, 24);
        var circleMat = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide
        });
        var circle = new THREE.Mesh(circleGeo, circleMat);
        circle.rotation.x = -Math.PI / 2;
        circle.position.y = 0.02;
        circle.name = 'glowCircle';
        group.add(circle);
    }
    
    /**
     * 更新宝箱动画
     * @param {number} delta 帧间隔时间
     * @param {number} elapsedTime 总时间
     */
    function update(delta, elapsedTime) {
        chestAnimations.forEach(function(anim) {
            if (!anim.group || !anim.group.parent) {
                return; // 宝箱已被移除
            }
            
            var config = anim.config;
            
            // 旋转动画
            if (config.hasRotation) {
                anim.group.rotation.y += config.rotationSpeed * delta;
            }
            
            // 浮动动画
            var floatY = Math.sin(elapsedTime * 2 + anim.floatOffset) * 0.1;
            anim.group.children.forEach(function(child) {
                if (child.name === 'lid') {
                    child.position.y = anim.size * 0.75 + floatY * 0.5;
                }
            });
            
            // 光柱旋转
            var beam1 = anim.group.getObjectByName('beam1');
            var beam2 = anim.group.getObjectByName('beam2');
            if (beam1) beam1.rotation.y = elapsedTime * 0.5;
            if (beam2) beam2.rotation.y = elapsedTime * 0.5 + Math.PI / 2;
            
            // 环境粒子动画
            for (var i = 0; i < 10; i++) {
                var particle = anim.group.getObjectByName('ambientParticle_' + i);
                if (particle) {
                    var angle = particle.userData.angle + elapsedTime * 0.5;
                    var radius = anim.size * 0.6;
                    particle.position.x = Math.cos(angle) * radius;
                    particle.position.z = Math.sin(angle) * radius;
                    particle.position.y = particle.userData.baseY + Math.sin(elapsedTime * 3 + i) * 0.15;
                    particle.material.opacity = 0.5 + Math.sin(elapsedTime * 4 + i * 0.5) * 0.25;
                }
            }
            
            // 神秘标记脉动
            var mysteryMarker = anim.group.getObjectByName('mysteryMarker');
            if (mysteryMarker) {
                var pulse = 1 + Math.sin(elapsedTime * 4) * 0.2;
                mysteryMarker.scale.set(pulse, pulse, pulse);
                mysteryMarker.material.opacity = 0.6 + Math.sin(elapsedTime * 3) * 0.2;
            }
            
            // 发光圈脉动
            var glowCircle = anim.group.getObjectByName('glowCircle');
            if (glowCircle) {
                var glow = 0.3 + Math.sin(elapsedTime * 2 + anim.floatOffset) * 0.1;
                glowCircle.material.opacity = glow;
            }
        });
    }
    
    /**
     * 创建开箱粒子效果
     * @param {THREE.Vector3} position 位置
     * @param {string} rarity 稀有度
     * @returns {Array} 粒子数组
     */
    function createOpeningEffect(position, rarity) {
        if (!sceneRef) return [];
        
        var config = RARITY_CONFIGS[rarity] || RARITY_CONFIGS.common;
        var particles = [];
        var particleCount = rarity === 'epic' ? 15 : rarity === 'rare' ? 10 : 6;
        
        for (var i = 0; i < particleCount; i++) {
            var size = 0.1 + Math.random() * 0.1;
            var geo = new THREE.BoxGeometry(size, size, size);
            var mat = new THREE.MeshBasicMaterial({
                color: config.color,
                transparent: true,
                opacity: 1
            });
            var particle = new THREE.Mesh(geo, mat);
            particle.position.copy(position);
            particle.position.y += 0.5;
            
            // 随机向外爆发
            var theta = Math.random() * Math.PI * 2;
            var phi = Math.random() * Math.PI * 0.5;
            var speed = 3 + Math.random() * 3;
            
            particle.userData.velocity = {
                x: Math.sin(phi) * Math.cos(theta) * speed,
                y: Math.cos(phi) * speed + 2,
                z: Math.sin(phi) * Math.sin(theta) * speed
            };
            particle.userData.life = 0.6;
            particle.userData.maxLife = 0.6;
            particle.userData.rotSpeed = {
                x: (Math.random() - 0.5) * 8,
                y: (Math.random() - 0.5) * 8,
                z: (Math.random() - 0.5) * 8
            };
            
            sceneRef.add(particle);
            particles.push(particle);
        }
        
        return particles;
    }
    
    /**
     * 更新开箱粒子
     * @param {Array} particles 粒子数组
     * @param {number} delta 帧间隔时间
     * @returns {boolean} 是否仍有存活粒子
     */
    function updateOpeningParticles(particles, delta) {
        var alive = false;
        
        for (var i = particles.length - 1; i >= 0; i--) {
            var p = particles[i];
            
            if (p.userData.life > 0) {
                p.userData.life -= delta;
                alive = true;
                
                // 移动
                p.position.x += p.userData.velocity.x * delta;
                p.position.y += p.userData.velocity.y * delta;
                p.position.z += p.userData.velocity.z * delta;
                
                // 重力
                p.userData.velocity.y -= 10 * delta;
                
                // 旋转
                p.rotation.x += p.userData.rotSpeed.x * delta;
                p.rotation.y += p.userData.rotSpeed.y * delta;
                p.rotation.z += p.userData.rotSpeed.z * delta;
                
                // 淡出和缩小
                var lifeRatio = p.userData.life / p.userData.maxLife;
                p.material.opacity = lifeRatio;
                p.scale.set(lifeRatio, lifeRatio, lifeRatio);
            } else {
                sceneRef.remove(p);
                particles.splice(i, 1);
            }
        }
        
        return alive;
    }
    
    /**
     * 移除宝箱动画状态
     * @param {THREE.Group} group 宝箱组
     */
    function removeChestAnimation(group) {
        for (var i = chestAnimations.length - 1; i >= 0; i--) {
            if (chestAnimations[i].group === group) {
                chestAnimations.splice(i, 1);
                break;
            }
        }
    }
    
    /**
     * 获取稀有度配置
     * @param {string} rarity 稀有度
     * @returns {Object} 配置
     */
    function getRarityConfig(rarity) {
        return RARITY_CONFIGS[rarity] || RARITY_CONFIGS.common;
    }
    
    /**
     * 重置宝箱视觉系统
     */
    function reset() {
        chestAnimations = [];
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
        createChestMesh: createChestMesh,
        createMysteryChest: createMysteryChest,
        update: update,
        createOpeningEffect: createOpeningEffect,
        updateOpeningParticles: updateOpeningParticles,
        removeChestAnimation: removeChestAnimation,
        getRarityConfig: getRarityConfig,
        reset: reset,
        RARITY_CONFIGS: RARITY_CONFIGS
    };
    
})();

