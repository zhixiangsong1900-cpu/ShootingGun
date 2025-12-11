/**
 * =========================================================
 * 搜打撤 - 3D跑酷射击游戏 工具函数
 * utils.js
 * =========================================================
 */

var Utils = (function() {
    'use strict';
    
    return {
        /**
         * 线性插值
         * @param {number} start 起始值
         * @param {number} end 目标值
         * @param {number} t 插值因子 (0-1)
         * @returns {number}
         */
        lerp: function(start, end, t) {
            return start + (end - start) * t;
        },
        
        /**
         * 限制值在范围内
         * @param {number} value 值
         * @param {number} min 最小值
         * @param {number} max 最大值
         * @returns {number}
         */
        clamp: function(value, min, max) {
            return Math.max(min, Math.min(max, value));
        },
        
        /**
         * 角度转弧度
         * @param {number} degrees 角度
         * @returns {number}
         */
        degToRad: function(degrees) {
            return degrees * Math.PI / 180;
        },
        
        /**
         * 弧度转角度
         * @param {number} radians 弧度
         * @returns {number}
         */
        radToDeg: function(radians) {
            return radians * 180 / Math.PI;
        },
        
        /**
         * 生成范围内随机数
         * @param {number} min 最小值
         * @param {number} max 最大值
         * @returns {number}
         */
        randomRange: function(min, max) {
            return Math.random() * (max - min) + min;
        },
        
        /**
         * 生成范围内随机整数
         * @param {number} min 最小值
         * @param {number} max 最大值
         * @returns {number}
         */
        randomInt: function(min, max) {
            return Math.floor(Math.random() * (max - min + 1)) + min;
        },
        
        /**
         * 从数组中随机选择
         * @param {Array} array 数组
         * @returns {*}
         */
        randomChoice: function(array) {
            return array[Math.floor(Math.random() * array.length)];
        },
        
        /**
         * 从数组中随机选择多个不重复元素
         * @param {Array} array 数组
         * @param {number} count 数量
         * @returns {Array}
         */
        randomChoices: function(array, count) {
            var shuffled = array.slice();
            var i = array.length;
            var min = i - count;
            var temp, index;
            while (i-- > min) {
                index = Math.floor((i + 1) * Math.random());
                temp = shuffled[index];
                shuffled[index] = shuffled[i];
                shuffled[i] = temp;
            }
            return shuffled.slice(min);
        },
        
        /**
         * 计算两点之间的距离
         * @param {Object} p1 点1 {x, y, z}
         * @param {Object} p2 点2 {x, y, z}
         * @returns {number}
         */
        distance3D: function(p1, p2) {
            var dx = p2.x - p1.x;
            var dy = p2.y - p1.y;
            var dz = p2.z - p1.z;
            return Math.sqrt(dx * dx + dy * dy + dz * dz);
        },
        
        /**
         * 计算XZ平面距离（忽略Y轴）
         * @param {Object} p1 点1 {x, z}
         * @param {Object} p2 点2 {x, z}
         * @returns {number}
         */
        distanceXZ: function(p1, p2) {
            var dx = p2.x - p1.x;
            var dz = p2.z - p1.z;
            return Math.sqrt(dx * dx + dz * dz);
        },
        
        /**
         * 获取跑道X坐标
         * @param {number} laneIndex 跑道索引 (0, 1, 2)
         * @returns {number}
         */
        getLaneX: function(laneIndex) {
            var center = (CONFIG.LANE.COUNT - 1) / 2;
            return (laneIndex - center) * CONFIG.LANE.SPACING;
        },
        
        /**
         * 根据X坐标获取最近的跑道索引
         * @param {number} x X坐标
         * @returns {number}
         */
        getNearestLane: function(x) {
            var center = (CONFIG.LANE.COUNT - 1) / 2;
            var laneIndex = Math.round(x / CONFIG.LANE.SPACING + center);
            return Utils.clamp(laneIndex, 0, CONFIG.LANE.COUNT - 1);
        },
        
        /**
         * 碰撞检测 - AABB
         * @param {Object} box1 边界盒1 {minX, maxX, minY, maxY, minZ, maxZ}
         * @param {Object} box2 边界盒2
         * @returns {boolean}
         */
        checkAABB: function(box1, box2) {
            return (
                box1.minX <= box2.maxX && box1.maxX >= box2.minX &&
                box1.minY <= box2.maxY && box1.maxY >= box2.minY &&
                box1.minZ <= box2.maxZ && box1.maxZ >= box2.minZ
            );
        },
        
        /**
         * 从mesh获取AABB边界盒
         * @param {THREE.Mesh} mesh Three.js网格对象
         * @param {Object} size {width, height, depth}
         * @returns {Object}
         */
        getMeshBounds: function(mesh, size) {
            var pos = mesh.position;
            var hw = size.width / 2;
            var hh = size.height / 2;
            var hd = size.depth / 2;
            return {
                minX: pos.x - hw,
                maxX: pos.x + hw,
                minY: pos.y - hh,
                maxY: pos.y + hh,
                minZ: pos.z - hd,
                maxZ: pos.z + hd
            };
        },
        
        /**
         * 显示Toast提示
         * @param {string} message 消息内容
         * @param {number} duration 显示时长(ms)
         */
        showToast: function(message, duration) {
            duration = duration || 2000;
            var container = document.getElementById('layer-ui-toast');
            var toast = document.createElement('div');
            toast.className = 'toast';
            toast.textContent = message;
            container.appendChild(toast);
            
            setTimeout(function() {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, duration);
        },
        
        /**
         * 格式化数字（添加千位分隔符）
         * @param {number} num 数字
         * @returns {string}
         */
        formatNumber: function(num) {
            return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        },
        
        /**
         * 防抖函数
         * @param {Function} func 函数
         * @param {number} wait 等待时间
         * @returns {Function}
         */
        debounce: function(func, wait) {
            var timeout;
            return function() {
                var context = this;
                var args = arguments;
                clearTimeout(timeout);
                timeout = setTimeout(function() {
                    func.apply(context, args);
                }, wait);
            };
        },
        
        /**
         * 节流函数
         * @param {Function} func 函数
         * @param {number} limit 限制时间
         * @returns {Function}
         */
        throttle: function(func, limit) {
            var inThrottle;
            return function() {
                var context = this;
                var args = arguments;
                if (!inThrottle) {
                    func.apply(context, args);
                    inThrottle = true;
                    setTimeout(function() {
                        inThrottle = false;
                    }, limit);
                }
            };
        }
    };
})();

