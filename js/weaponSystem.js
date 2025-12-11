/**
 * =========================================================
 * 搜打撤 - 武器系统增强
 * weaponSystem.js
 * =========================================================
 * 
 * 功能：
 * - 手持武器Mesh
 * - 枪口闪光效果
 * - 击中/击杀反馈
 * - 武器升级外显
 */

var WeaponSystem = (function() {
    'use strict';
    
    // =========================================================
    // 武器等级配置
    // =========================================================
    var WEAPON_LEVELS = [
        { color: 0x44aa44, attachments: 0, name: '基础手枪' },
        { color: 0x4488ff, attachments: 1, name: '强化手枪' },
        { color: 0x8844ff, attachments: 2, name: '战术手枪' },
        { color: 0xff4488, attachments: 3, name: '精英武器' },
        { color: 0xffaa00, attachments: 4, name: '传奇武器' }
    ];
    
    // =========================================================
    // 状态
    // =========================================================
    var playerRef = null;
    var sceneRef = null;
    var muzzleFlashes = [];
    var currentLevel = 0;
    
    // =========================================================
    // 初始化
    // =========================================================
    
    /**
     * 初始化武器系统
     * @param {THREE.Scene} scene Three.js场景
     */
    function init(scene) {
        sceneRef = scene;
        currentLevel = 0;
        console.log('[WeaponSystem] 初始化完成');
    }
    
    /**
     * 为玩家创建武器Mesh
     * @param {Object} player 玩家对象
     */
    function createWeaponMesh(player) {
        if (!player || !player.mesh) return;
        
        playerRef = player;
        
        // 创建武器组
        var weaponGroup = new THREE.Group();
        
        // 枪身（长方形）
        var bodyGeo = new THREE.BoxGeometry(0.15, 0.2, 0.6);
        var bodyMat = new THREE.MeshLambertMaterial({
            color: WEAPON_LEVELS[0].color,
            emissive: WEAPON_LEVELS[0].color,
            emissiveIntensity: 0.2
        });
        var body = new THREE.Mesh(bodyGeo, bodyMat);
        weaponGroup.add(body);
        
        // 枪管（圆柱）
        var barrelGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.4, 8);
        var barrelMat = new THREE.MeshLambertMaterial({
            color: 0x333344,
            emissive: 0x111122,
            emissiveIntensity: 0.3
        });
        var barrel = new THREE.Mesh(barrelGeo, barrelMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.z = 0.5;
        weaponGroup.add(barrel);
        
        // 握把
        var gripGeo = new THREE.BoxGeometry(0.1, 0.25, 0.12);
        var gripMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
        var grip = new THREE.Mesh(gripGeo, gripMat);
        grip.position.y = -0.2;
        grip.position.z = -0.15;
        weaponGroup.add(grip);
        
        // 枪口闪光预留位置（初始隐藏）
        var flashGeo = new THREE.PlaneGeometry(0.4, 0.4);
        var flashMat = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide
        });
        var flash = new THREE.Mesh(flashGeo, flashMat);
        flash.position.z = 0.7;
        flash.rotation.y = Math.PI / 2;
        flash.name = 'muzzleFlash';
        weaponGroup.add(flash);
        
        // 定位武器到玩家右手位置
        weaponGroup.position.set(0.5, 0.3, 0.3);
        weaponGroup.rotation.y = 0.1;
        
        // 添加到玩家mesh
        player.mesh.add(weaponGroup);
        player.weaponMesh = weaponGroup;
        player.weaponBody = body;
        player.muzzleFlash = flash;
        
        console.log('[WeaponSystem] 武器Mesh创建完成');
    }
    
    /**
     * 触发枪口闪光
     * @param {Object} player 玩家对象
     */
    function triggerMuzzleFlash(player) {
        if (!player || !player.muzzleFlash) return;
        
        var flash = player.muzzleFlash;
        flash.material.opacity = 1.0;
        flash.scale.set(1.5, 1.5, 1.5);
        
        // 随机旋转
        flash.rotation.z = Math.random() * Math.PI * 2;
        
        // 添加到闪光列表以便淡出
        muzzleFlashes.push({
            mesh: flash,
            life: 0.08
        });
    }
    
    /**
     * 更新武器系统
     * @param {number} delta 帧间隔时间
     * @param {number} elapsedTime 总时间
     */
    function update(delta, elapsedTime) {
        // 更新枪口闪光淡出
        for (var i = muzzleFlashes.length - 1; i >= 0; i--) {
            var flash = muzzleFlashes[i];
            flash.life -= delta;
            
            if (flash.life <= 0) {
                flash.mesh.material.opacity = 0;
                flash.mesh.scale.set(1, 1, 1);
                muzzleFlashes.splice(i, 1);
            } else {
                flash.mesh.material.opacity = flash.life / 0.08;
                var scale = 1.5 - (1 - flash.life / 0.08) * 0.5;
                flash.mesh.scale.set(scale, scale, scale);
            }
        }
        
        // 武器轻微摆动
        if (playerRef && playerRef.weaponMesh) {
            var swing = Math.sin(elapsedTime * 4) * 0.02;
            playerRef.weaponMesh.rotation.x = swing;
            playerRef.weaponMesh.position.y = 0.3 + Math.sin(elapsedTime * 8) * 0.01;
        }
    }
    
    /**
     * 升级武器外观
     * @param {number} level 新等级 (0-4)
     */
    function upgradeVisual(level) {
        if (!playerRef || !playerRef.weaponMesh) return;
        if (level < 0 || level >= WEAPON_LEVELS.length) return;
        
        currentLevel = level;
        var config = WEAPON_LEVELS[level];
        
        // 更新武器颜色
        if (playerRef.weaponBody && playerRef.weaponBody.material) {
            playerRef.weaponBody.material.color = new THREE.Color(config.color);
            playerRef.weaponBody.material.emissive = new THREE.Color(config.color);
        }
        
        // 添加附件
        addAttachments(level);
        
        console.log('[WeaponSystem] 武器升级到:', config.name);
        
        if (typeof Utils !== 'undefined' && Utils.showToast) {
            Utils.showToast('武器升级: ' + config.name);
        }
    }
    
    /**
     * 添加武器附件
     * @param {number} level 等级
     */
    function addAttachments(level) {
        if (!playerRef || !playerRef.weaponMesh) return;
        
        // 移除旧附件
        var toRemove = [];
        playerRef.weaponMesh.children.forEach(function(child) {
            if (child.name && child.name.startsWith('attachment_')) {
                toRemove.push(child);
            }
        });
        toRemove.forEach(function(child) {
            playerRef.weaponMesh.remove(child);
        });
        
        var config = WEAPON_LEVELS[level];
        
        // 等级1+：侧边瞄准器
        if (level >= 1) {
            var sightGeo = new THREE.BoxGeometry(0.06, 0.08, 0.15);
            var sightMat = new THREE.MeshLambertMaterial({
                color: 0x666677,
                emissive: 0x223344,
                emissiveIntensity: 0.2
            });
            var sight = new THREE.Mesh(sightGeo, sightMat);
            sight.position.set(0, 0.15, 0.1);
            sight.name = 'attachment_sight';
            playerRef.weaponMesh.add(sight);
        }
        
        // 等级2+：消音器
        if (level >= 2) {
            var silencerGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.25, 8);
            var silencerMat = new THREE.MeshLambertMaterial({ color: 0x222233 });
            var silencer = new THREE.Mesh(silencerGeo, silencerMat);
            silencer.rotation.x = Math.PI / 2;
            silencer.position.z = 0.8;
            silencer.name = 'attachment_silencer';
            playerRef.weaponMesh.add(silencer);
        }
        
        // 等级3+：侧边激光瞄准器
        if (level >= 3) {
            var laserGeo = new THREE.BoxGeometry(0.04, 0.04, 0.15);
            var laserMat = new THREE.MeshBasicMaterial({
                color: 0xff0000,
                transparent: true,
                opacity: 0.8
            });
            var laser = new THREE.Mesh(laserGeo, laserMat);
            laser.position.set(0.1, 0, 0.2);
            laser.name = 'attachment_laser';
            playerRef.weaponMesh.add(laser);
        }
        
        // 等级4+：额外装饰
        if (level >= 4) {
            var decorGeo = new THREE.SphereGeometry(0.05, 6, 6);
            var decorMat = new THREE.MeshBasicMaterial({
                color: 0xffaa00,
                transparent: true,
                opacity: 0.9
            });
            var decor = new THREE.Mesh(decorGeo, decorMat);
            decor.position.set(-0.1, 0.1, -0.1);
            decor.name = 'attachment_decor';
            playerRef.weaponMesh.add(decor);
        }
    }
    
    /**
     * 创建击中特效
     * @param {THREE.Vector3} position 位置
     * @param {number} color 颜色
     * @returns {Object} 特效对象
     */
    function createHitEffect(position, color) {
        if (!sceneRef) return null;
        
        color = color || 0xffff00;
        
        // 创建小型爆炸效果
        var particleCount = 5;
        var particles = [];
        
        for (var i = 0; i < particleCount; i++) {
            var geo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
            var mat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 1
            });
            var particle = new THREE.Mesh(geo, mat);
            particle.position.copy(position);
            
            // 随机速度
            var angle = (i / particleCount) * Math.PI * 2;
            var speed = 3 + Math.random() * 2;
            particle.userData.velocity = {
                x: Math.cos(angle) * speed,
                y: 2 + Math.random() * 2,
                z: Math.sin(angle) * speed
            };
            particle.userData.life = 0.2;
            
            sceneRef.add(particle);
            particles.push(particle);
        }
        
        return {
            particles: particles,
            life: 0.2
        };
    }
    
    /**
     * 创建击杀爆炸特效
     * @param {THREE.Vector3} position 位置
     * @param {number} color 颜色
     * @returns {Object} 特效对象
     */
    function createKillExplosion(position, color) {
        if (!sceneRef) return null;
        
        color = color || 0xff6644;
        
        // 创建爆炸粒子（5-10个小cube随机飞散）
        var particleCount = 6 + Math.floor(Math.random() * 5);
        var particles = [];
        
        for (var i = 0; i < particleCount; i++) {
            var size = 0.15 + Math.random() * 0.15;
            var geo = new THREE.BoxGeometry(size, size, size);
            var mat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 1
            });
            var particle = new THREE.Mesh(geo, mat);
            particle.position.copy(position);
            
            // 随机速度（向外爆发）
            var theta = Math.random() * Math.PI * 2;
            var phi = Math.random() * Math.PI;
            var speed = 5 + Math.random() * 5;
            
            particle.userData.velocity = {
                x: Math.sin(phi) * Math.cos(theta) * speed,
                y: Math.cos(phi) * speed * 0.5 + 3,
                z: Math.sin(phi) * Math.sin(theta) * speed
            };
            particle.userData.life = 0.3;
            particle.userData.rotSpeed = {
                x: (Math.random() - 0.5) * 10,
                y: (Math.random() - 0.5) * 10,
                z: (Math.random() - 0.5) * 10
            };
            
            sceneRef.add(particle);
            particles.push(particle);
        }
        
        return {
            particles: particles,
            life: 0.3
        };
    }
    
    /**
     * 更新爆炸粒子
     * @param {Object} explosion 爆炸对象
     * @param {number} delta 帧间隔时间
     * @returns {boolean} 是否存活
     */
    function updateExplosion(explosion, delta) {
        if (!explosion || !explosion.particles) return false;
        
        explosion.life -= delta;
        var alive = explosion.life > 0;
        
        explosion.particles.forEach(function(p) {
            if (p.userData.life > 0) {
                p.userData.life -= delta;
                
                // 移动
                p.position.x += p.userData.velocity.x * delta;
                p.position.y += p.userData.velocity.y * delta;
                p.position.z += p.userData.velocity.z * delta;
                
                // 重力
                p.userData.velocity.y -= 15 * delta;
                
                // 旋转
                if (p.userData.rotSpeed) {
                    p.rotation.x += p.userData.rotSpeed.x * delta;
                    p.rotation.y += p.userData.rotSpeed.y * delta;
                    p.rotation.z += p.userData.rotSpeed.z * delta;
                }
                
                // 淡出
                p.material.opacity = p.userData.life / 0.3;
                
                // 缩放
                var scale = p.userData.life / 0.3;
                p.scale.set(scale, scale, scale);
            }
        });
        
        return alive;
    }
    
    /**
     * 清理爆炸粒子
     * @param {Object} explosion 爆炸对象
     */
    function cleanupExplosion(explosion) {
        if (!explosion || !explosion.particles) return;
        
        explosion.particles.forEach(function(p) {
            sceneRef.remove(p);
        });
    }
    
    /**
     * 重置武器系统
     */
    function reset() {
        currentLevel = 0;
        muzzleFlashes = [];
        playerRef = null;
    }
    
    /**
     * 获取当前武器等级
     * @returns {number} 当前等级
     */
    function getCurrentLevel() {
        return currentLevel;
    }
    
    // =========================================================
    // 公共接口
    // =========================================================
    return {
        init: init,
        createWeaponMesh: createWeaponMesh,
        triggerMuzzleFlash: triggerMuzzleFlash,
        update: update,
        upgradeVisual: upgradeVisual,
        createHitEffect: createHitEffect,
        createKillExplosion: createKillExplosion,
        updateExplosion: updateExplosion,
        cleanupExplosion: cleanupExplosion,
        reset: reset,
        getCurrentLevel: getCurrentLevel,
        WEAPON_LEVELS: WEAPON_LEVELS
    };
    
})();

