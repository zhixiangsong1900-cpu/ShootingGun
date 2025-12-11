/**
 * =========================================================
 * 搜打撤 - 3D跑酷射击游戏 配置文件
 * config.js - 必须第一个加载
 * =========================================================
 */

var CONFIG = (function() {
    'use strict';
    
    return {
        // =====================================================
        // 屏幕与渲染配置
        // =====================================================
        SCREEN: {
            WIDTH: 720,
            HEIGHT: 1280,
            ASPECT: 9 / 16
        },
        
        // =====================================================
        // 相机配置
        // =====================================================
        CAMERA: {
            FOV: 65,
            NEAR: 0.1,
            FAR: 1000,
            // 相机相对于玩家的偏移
            OFFSET_Y: 6,      // 高度
            OFFSET_Z: -8,     // 后方距离
            LOOK_AHEAD: 15    // 看向玩家前方的距离
        },
        
        // =====================================================
        // 跑道配置
        // =====================================================
        LANE: {
            COUNT: 3,           // 跑道数量
            WIDTH: 4,           // 单条跑道宽度
            SPACING: 4.5,       // 跑道间距（中心到中心）
            LENGTH: 200,        // 单段地面长度
            SEGMENTS: 3         // 地面分段数（用于无限滚动）
        },
        
        // =====================================================
        // 玩家配置
        // =====================================================
        PLAYER: {
            SIZE: {
                WIDTH: 1,
                HEIGHT: 2,
                DEPTH: 0.8
            },
            START_LANE: 1,      // 初始跑道 (0, 1, 2)
            BASE_SPEED: 15,     // 基础前进速度
            LANE_SWITCH_SPEED: 8, // 切换跑道速度
            MAX_HP: 100,
            COLOR: 0x00ff88,    // 玩家颜色
            // 跳跃配置
            JUMP_SPEED: 14,         // 起跳速度
            GRAVITY: -35,           // 重力加速度
            // 滑铲配置
            SLIDE_DURATION: 0.6,    // 滑铲持续时间（秒）
            SLIDE_SCALE_Y: 0.4,     // 滑铲时Y轴缩放
            SLIDE_Y_OFFSET: -0.5    // 滑铲时Y轴偏移
        },
        
        // =====================================================
        // 武器配置
        // =====================================================
        WEAPON: {
            BASE_DAMAGE: 20,
            BASE_FIRE_RATE: 2,   // 每秒射击次数
            BASE_RANGE: 50,      // 射程
            BULLET_SPEED: 52,    // 子弹速度（提升30%）
            BULLET_SIZE: 0.35,   // 子弹尺寸（略增）
            BULLET_LENGTH: 1.2,  // 子弹长度（射线形态）
            BULLET_COLOR: 0xffff00,
            BULLET_GLOW: 0xffffaa,
            AUTO_AIM_ANGLE: 30   // 自动瞄准角度范围（度）
        },
        
        // =====================================================
        // 敌人配置
        // =====================================================
        ENEMY: {
            SIZE: {
                WIDTH: 1.2,
                HEIGHT: 1.8,
                DEPTH: 1.2
            },
            BASE_HP: 40,
            BASE_SPEED: 2,        // 普通敌人后退速度
            CHASE_SPEED: 4,       // 追踪型敌人速度（降低）
            SPAWN_DISTANCE: 80,   // 生成距离（玩家前方）
            SPAWN_INTERVAL: 20,   // 生成间隔（距离单位，增大降低密度）
            // 成排生成配置
            ROW_PATTERN: {
                MIN_PER_ROW: 1,   // 每排最少敌人
                MAX_PER_ROW: 2,   // 每排最多敌人（降低）
                FULL_ROW_CHANCE: 0.08  // 满排概率（降低）
            },
            // 追踪敌人配置
            CHASER_CHANCE: 0.12,  // 追踪型敌人概率（降低）
            CHASER_COLOR: 0xff2244,  // 追踪敌人颜色（更红）
            COLOR: 0xff4466,
            DAMAGE: 15,           // 碰撞伤害（降低）
            KILL_GOLD: 10,        // 击杀金币
            // 障碍类型配置（地铁跑酷风格）
            OBSTACLE_TYPES: {
                // low: 矮障碍，可跳跃越过
                LOW: {
                    HEIGHT: 1.0,
                    COLOR: 0xffaa00,
                    CHANCE: 0.35    // 35% 概率
                },
                // high: 高障碍，可滑铲钻过
                HIGH: {
                    HEIGHT: 2.5,
                    BOTTOM_GAP: 0.8, // 底部空隙高度
                    COLOR: 0xff00aa,
                    CHANCE: 0.25    // 25% 概率
                },
                // full: 完整障碍，必须换道或射击
                FULL: {
                    HEIGHT: 2.0,
                    COLOR: 0xff4466,
                    CHANCE: 0.40    // 40% 概率
                }
            }
        },
        
        // =====================================================
        // 宝箱配置
        // =====================================================
        CHEST: {
            SIZE: 1.4,
            BASE_COLOR: 0xccaa55,   // 统一的神秘宝箱颜色
            GLOW_COLOR: 0xffdd66,
            SPAWN_CHANCE: 0.35,     // 敌人死亡掉落概率
            PICKUP_DISTANCE: 2.5,   // 触发距离
            // 搜索配置
            SEARCH_DURATION: 0.8,   // 搜索时长（秒）- 缩短
            SEARCH_SPEED_FACTOR: 0.2,  // 搜索时速度降为20%
            ROLL_DURATION: 0.8,     // 抽奖滚动时长（秒）- 缩短
            // 物品数量概率
            ITEM_COUNT_CHANCES: {
                1: 0.50,  // 50% 获得1件
                2: 0.35,  // 35% 获得2件
                3: 0.15   // 15% 获得3件
            },
            // 稀有度颜色
            RARITY_COLORS: {
                common: 0x888888,     // 灰色
                uncommon: 0x44ff44,   // 绿色
                rare: 0x4488ff,       // 蓝色
                epic: 0xaa44ff        // 紫色
            },
            // 稀有度概率（根据深入程度调整）
            RARITY_CHANCES_BY_DEPTH: [
                { common: 0.60, uncommon: 0.25, rare: 0.10, epic: 0.05 },  // 难度1
                { common: 0.30, uncommon: 0.40, rare: 0.20, epic: 0.10 },  // 难度2
                { common: 0.00, uncommon: 0.30, rare: 0.50, epic: 0.20 },  // 难度3
                { common: 0.00, uncommon: 0.15, rare: 0.50, epic: 0.35 }   // 难度4+
            ]
        },
        
        // =====================================================
        // 背包配置
        // =====================================================
        INVENTORY: {
            MAX_SLOTS: 8,           // 普通背包容量
            SECURE_SLOTS: 4,        // 安全箱容量（死亡不掉落）
            SLOT_SIZE: 70           // 格子大小(px)
        },
        
        // =====================================================
        // 物品模板库（含出售价格）
        // =====================================================
        LOOT_TEMPLATES: {
            common: [
                { name: '破旧弹夹', icon: '📦', desc: '伤害+5%', stats: { damageBonus: 0.05 }, sellPrice: 15 },
                { name: '简易护甲', icon: '🛡️', desc: '最大生命+10', stats: { maxHpBonus: 10 }, sellPrice: 20 },
                { name: '旧运动鞋', icon: '👟', desc: '移速+5%', stats: { speedBonus: 0.05 }, sellPrice: 15 },
                { name: '急救包', icon: '💊', desc: '恢复20生命', stats: { healAmount: 20 }, sellPrice: 25 }
            ],
            uncommon: [
                { name: '强化弹夹', icon: '🔫', desc: '伤害+10%, 射速+5%', stats: { damageBonus: 0.10, fireRateBonus: 0.05 }, sellPrice: 50 },
                { name: '战术背心', icon: '🦺', desc: '最大生命+25', stats: { maxHpBonus: 25 }, sellPrice: 60 },
                { name: '轻量战靴', icon: '🥾', desc: '移速+10%', stats: { speedBonus: 0.10 }, sellPrice: 55 },
                { name: '瞄准镜', icon: '🎯', desc: '射程+15%', stats: { rangeBonus: 0.15 }, sellPrice: 45 }
            ],
            rare: [
                { name: '穿甲弹', icon: '💥', desc: '伤害+20%, 射速+10%', stats: { damageBonus: 0.20, fireRateBonus: 0.10 }, sellPrice: 120 },
                { name: '重型护甲', icon: '🛡️', desc: '最大生命+50', stats: { maxHpBonus: 50 }, sellPrice: 150 },
                { name: '动力外骨骼', icon: '⚡', desc: '移速+20%', stats: { speedBonus: 0.20 }, sellPrice: 130 },
                { name: '高级医疗包', icon: '❤️', desc: '恢复50生命', stats: { healAmount: 50 }, sellPrice: 100 }
            ],
            epic: [
                { name: '毁灭者弹夹', icon: '☠️', desc: '伤害+35%, 射速+20%', stats: { damageBonus: 0.35, fireRateBonus: 0.20 }, sellPrice: 300 },
                { name: '纳米护盾', icon: '🔰', desc: '最大生命+80, 恢复30', stats: { maxHpBonus: 80, healAmount: 30 }, sellPrice: 350 },
                { name: '超级推进器', icon: '🚀', desc: '移速+30%, 射程+20%', stats: { speedBonus: 0.30, rangeBonus: 0.20 }, sellPrice: 320 },
                { name: '全能强化剂', icon: '⭐', desc: '全属性+15%', stats: { damageBonus: 0.15, fireRateBonus: 0.15, speedBonus: 0.15 }, sellPrice: 400 }
            ]
        },
        
        // =====================================================
        // 市场商品配置
        // =====================================================
        MARKET_GOODS: [
            { id: 'ammo_9mm', name: '9mm弹药 x20', icon: '🔫', price: 30, rarity: 'common', desc: '标准手枪弹药', stats: { damageBonus: 0.05 } },
            { id: 'medkit_small', name: '小型医疗包', icon: '💊', price: 50, rarity: 'common', desc: '恢复30生命', stats: { healAmount: 30 } },
            { id: 'armor_light', name: '轻型护甲', icon: '🦺', price: 80, rarity: 'uncommon', desc: '最大生命+20', stats: { maxHpBonus: 20 } },
            { id: 'battery', name: '战术电池', icon: '🔋', price: 60, rarity: 'uncommon', desc: '射程+10%', stats: { rangeBonus: 0.10 } },
            { id: 'scope_adv', name: '高级瞄准镜', icon: '🎯', price: 150, rarity: 'rare', desc: '射程+25%', stats: { rangeBonus: 0.25 } },
            { id: 'stim_combat', name: '战斗兴奋剂', icon: '💉', price: 120, rarity: 'rare', desc: '移速+15%, 伤害+10%', stats: { speedBonus: 0.15, damageBonus: 0.10 } },
            { id: 'mod_rare', name: '稀有改装件', icon: '💠', price: 250, rarity: 'rare', desc: '射速+20%', stats: { fireRateBonus: 0.20 } },
            { id: 'armor_heavy', name: '重型防弹衣', icon: '🛡️', price: 300, rarity: 'epic', desc: '最大生命+60', stats: { maxHpBonus: 60 } },
            { id: 'mod_elite', name: '精英改装件', icon: '⭐', price: 500, rarity: 'epic', desc: '全属性+12%', stats: { damageBonus: 0.12, fireRateBonus: 0.12, speedBonus: 0.12 } }
        ],
        
        // =====================================================
        // 局外系统配置
        // =====================================================
        HUB: {
            STARTING_GOLD: 100,           // 新玩家初始金币
            INVENTORY_SLOTS: 20,          // 持久背包格子数
            SELL_PRICE_MULTIPLIER: {      // 出售价格 = 基础价 * 稀有度倍率
                common: 1.0,
                uncommon: 1.5,
                rare: 2.0,
                epic: 3.0
            }
        },
        
        // =====================================================
        // 撤离点配置
        // =====================================================
        EXTRACTION: {
            SPAWN_INTERVAL: 350, // 每隔多少距离生成撤离点（增加至350）
            TRIGGER_DISTANCE: 8, // 触发距离
            GATE_WIDTH: 6,
            GATE_HEIGHT: 5,
            PILLAR_WIDTH: 0.6,
            // 发光门框颜色（青绿色）
            COLOR_PILLAR: 0x00ffaa,
            COLOR_PILLAR_GLOW: 0x00ff88,
            COLOR_PORTAL: 0x00ffcc,
            COLOR_PORTAL_CORE: 0xaaffee,
            // 慢动作效果
            SLOW_MOTION_FACTOR: 0.7,  // 速度降低到70%
            SLOW_MOTION_DURATION: 0.8 // 慢动作持续时间（秒）
        },
        
        // =====================================================
        // 难度配置
        // =====================================================
        DIFFICULTY: {
            START_LEVEL: 1,
            // 每级难度增加的倍率
            HP_MULTIPLIER: 1.3,      // 敌人血量
            SPAWN_MULTIPLIER: 0.85,  // 生成间隔（越小越密集）
            SPEED_MULTIPLIER: 1.1    // 玩家速度
        },
        
        // =====================================================
        // 升级选项配置
        // =====================================================
        UPGRADES: [
            {
                id: 'damage',
                name: '💥 攻击强化',
                description: '伤害 +25%',
                apply: function(player) {
                    player.weapon.damage *= 1.25;
                }
            },
            {
                id: 'fireRate',
                name: '⚡ 射速提升',
                description: '射速 +30%',
                apply: function(player) {
                    player.weapon.fireRate *= 1.3;
                }
            },
            {
                id: 'speed',
                name: '🏃 移动加速',
                description: '移动速度 +20%',
                apply: function(player) {
                    player.speed *= 1.2;
                }
            },
            {
                id: 'hp',
                name: '❤️ 生命恢复',
                description: '恢复50点生命',
                apply: function(player) {
                    player.hp = Math.min(player.hp + 50, player.maxHp);
                }
            },
            {
                id: 'maxHp',
                name: '🛡️ 生命上限',
                description: '最大生命 +30',
                apply: function(player) {
                    player.maxHp += 30;
                    player.hp += 30;
                }
            },
            {
                id: 'range',
                name: '🎯 射程延伸',
                description: '射程 +40%',
                apply: function(player) {
                    player.weapon.range *= 1.4;
                }
            }
        ],
        
        // =====================================================
        // 视觉效果配置
        // =====================================================
        VISUAL: {
            // 场景背景色（明亮深蓝）
            BG_COLOR: 0x1e3a5f,
            // 地面颜色（深灰蓝）
            GROUND_COLOR: 0x2a3a4a,
            // 跑道颜色（浅灰青）
            LANE_COLOR: 0x4a6a7a,
            LANE_LINE_COLOR: 0x00ffaa,
            // 跑道纹理
            LANE_STRIPE_COLOR: 0x5a8090,
            LANE_STRIPE_SPEED: 8,  // UV滚动速度
            // 环境光（增强）
            AMBIENT_LIGHT: 0x6688aa,
            AMBIENT_INTENSITY: 0.8,
            // 方向光（从上方偏前照射）
            DIR_LIGHT: 0xffffff,
            DIR_INTENSITY: 1.0,
            DIR_POSITION: { x: 0, y: 15, z: 10 },
            // 补光
            FILL_LIGHT: 0x4488cc,
            FILL_INTENSITY: 0.4,
            // 雾效果（调亮）
            FOG_COLOR: 0x1e3a5f,
            FOG_NEAR: 40,
            FOG_FAR: 180,
            // 路灯/路标配置
            PILLAR_SPACING: 25,    // 柱子间距
            PILLAR_HEIGHT: 4,
            PILLAR_COLOR: 0x556677,
            PILLAR_LIGHT_COLOR: 0x00ffcc
        },
        
        // =====================================================
        // 特效配置
        // =====================================================
        EFFECTS: {
            // 敌人受击
            HIT_FLASH_DURATION: 0.05,  // 闪白时长（秒）
            HIT_KNOCKBACK: 1.5,        // 击退距离
            // 死亡爆炸
            EXPLOSION_DURATION: 0.3,   // 爆炸时长（秒）
            EXPLOSION_SCALE: 3,        // 爆炸最大缩放
            EXPLOSION_COLOR: 0xff6644
        },
        
        // =====================================================
        // 游戏状态
        // =====================================================
        GAME_STATES: {
            LOADING: 'loading',
            MENU: 'menu',
            HUB: 'hub',                   // 局外主界面
            HUB_INVENTORY: 'hubInventory', // 局外背包
            HUB_MARKET: 'hubMarket',      // 交易市场
            PLAYING: 'playing',
            SEARCHING: 'searching',
            LOOT_UI: 'lootUI',
            INVENTORY_UI: 'inventoryUI',
            UPGRADE: 'upgrade',
            EXTRACTION: 'extraction',
            GAMEOVER: 'gameover'
        }
    };
})();

