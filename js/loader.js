/**
 * =========================================================
 * 搜打撤 - 3D跑酷射击游戏 资源加载器
 * loader.js
 * =========================================================
 */

var Loader = (function() {
    'use strict';
    
    // 资源缓存
    var imageCache = {};
    var audioCache = {};
    var loadedCount = 0;
    var totalCount = 0;
    
    return {
        /**
         * 获取图片资源
         * @param {string} name 资源名称
         * @returns {Image|HTMLCanvasElement} 图片或fallback
         */
        getImage: function(name) {
            if (imageCache[name]) {
                return imageCache[name];
            }
            // 返回fallback占位图
            return Loader.createFallbackImage(64, 64, '#ff00ff');
        },
        
        /**
         * 创建fallback占位图
         * @param {number} width 宽度
         * @param {number} height 高度
         * @param {string} color 颜色
         * @returns {HTMLCanvasElement}
         */
        createFallbackImage: function(width, height, color) {
            var canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            var ctx = canvas.getContext('2d');
            
            // 绘制棋盘格图案表示缺失资源
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, width, height);
            ctx.fillStyle = '#000000';
            var size = 8;
            for (var y = 0; y < height; y += size * 2) {
                for (var x = 0; x < width; x += size * 2) {
                    ctx.fillRect(x, y, size, size);
                    ctx.fillRect(x + size, y + size, size, size);
                }
            }
            
            return canvas;
        },
        
        /**
         * 预加载图片
         * @param {string} name 资源名称
         * @param {string} path 资源路径
         * @returns {Promise}
         */
        loadImage: function(name, path) {
            totalCount++;
            return new Promise(function(resolve) {
                var img = new Image();
                img.onload = function() {
                    imageCache[name] = img;
                    loadedCount++;
                    resolve(img);
                };
                img.onerror = function() {
                    console.error('[Loader][loadImage] 图片加载失败：' + path);
                    imageCache[name] = Loader.createFallbackImage(64, 64, '#ff00ff');
                    loadedCount++;
                    resolve(imageCache[name]);
                };
                img.src = path;
            });
        },
        
        /**
         * 获取加载进度
         * @returns {number} 0-1
         */
        getProgress: function() {
            if (totalCount === 0) return 1;
            return loadedCount / totalCount;
        },
        
        /**
         * 创建3D几何体材质
         * 用于在没有贴图时创建纯色材质
         * @param {number} color 十六进制颜色
         * @param {Object} options 选项
         * @returns {THREE.MeshLambertMaterial}
         */
        createMaterial: function(color, options) {
            options = options || {};
            return new THREE.MeshLambertMaterial({
                color: color,
                transparent: options.transparent || false,
                opacity: options.opacity !== undefined ? options.opacity : 1,
                emissive: options.emissive || 0x000000,
                emissiveIntensity: options.emissiveIntensity || 0
            });
        },
        
        /**
         * 创建发光材质（用于特效）
         * @param {number} color 十六进制颜色
         * @param {number} intensity 发光强度
         * @returns {THREE.MeshBasicMaterial}
         */
        createGlowMaterial: function(color, intensity) {
            intensity = intensity || 1;
            return new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.8 * intensity
            });
        },
        
        /**
         * 输出加载报告
         */
        logReport: function() {
            console.log('[Loader] 加载完成：' + loadedCount + '/' + totalCount + ' 资源');
        }
    };
})();

