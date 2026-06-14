class GestureTarotApp {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.cards = [];
        this.selectedCardIndex = 0;
        this.currentSpread = null;
        this.selectedCards = [];
        this.hands = null;
        this.cameraVideo = null;
        this.handCanvas = null;
        this.handCtx = null;
        
        // 手势状态
        this.handDetected = false;
        this.palmX = 0;
        this.lastPalmX = 0;
        this.isPinching = false;
        this.pinchingStartTime = 0;
        this.isTwoFingerPinch = false;
        this.lastGestureTime = 0;
        this.gestureCooldown = 500;
        
        // 塔罗牌数据
        this.tarotCards = this.generateTarotData();
        
        this.init();
    }

    generateTarotData() {
        const majorArcana = [
            { name: '愚者', symbol: '🃏', meaning: '新的开始，冒险精神，天真无邪' },
            { name: '魔术师', symbol: '✨', meaning: '创造力，意志力，技能展现' },
            { name: '女祭司', symbol: '🌙', meaning: '直觉，神秘，内在智慧' },
            { name: '女皇', symbol: '👑', meaning: '丰饶，母性，自然之美' },
            { name: '皇帝', symbol: '🏛️', meaning: '权威，结构，控制力' },
            { name: '教皇', symbol: '⛪', meaning: '传统，信仰，精神指导' },
            { name: '恋人', symbol: '💕', meaning: '爱情，选择，和谐关系' },
            { name: '战车', symbol: '⚔️', meaning: '胜利，决心，前进动力' },
            { name: '力量', symbol: '🦁', meaning: '勇气，耐心，内在力量' },
            { name: '隐士', symbol: '🏮', meaning: '内省，寻求，独处智慧' },
            { name: '命运之轮', symbol: '☸️', meaning: '变化，周期，命运转折' },
            { name: '正义', symbol: '⚖️', meaning: '公平，真理，因果报应' },
            { name: '倒吊人', symbol: '🔮', meaning: '牺牲，放手，新视角' },
            { name: '死神', symbol: '💀', meaning: '结束，转变，重生' },
            { name: '节制', symbol: '⚗️', meaning: '平衡，耐心，调和' },
            { name: '恶魔', symbol: '😈', meaning: '束缚，欲望，阴暗面' },
            { name: '塔', symbol: '🗼', meaning: '突变，觉醒，打破旧有' },
            { name: '星星', symbol: '⭐', meaning: '希望，灵感，平静' },
            { name: '月亮', symbol: '🌕', meaning: '幻觉，恐惧，潜意识' },
            { name: '太阳', symbol: '☀️', meaning: '成功，快乐，活力' },
            { name: '审判', symbol: '📯', meaning: '觉醒，重生，召唤' },
            { name: '世界', symbol: '🌍', meaning: '完成，整合，成就' }
        ];
        return majorArcana;
    }

    init() {
        this.createBackgroundParticles();
        this.bindEvents();
        this.shuffleCards();
    }

    createBackgroundParticles() {
        const container = document.getElementById('particles-bg');
        for (let i = 0; i < 50; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.top = Math.random() * 100 + '%';
            particle.style.animationDelay = Math.random() * 8 + 's';
            particle.style.animationDuration = (6 + Math.random() * 4) + 's';
            container.appendChild(particle);
        }
    }

    bindEvents() {
        document.getElementById('start-btn').addEventListener('click', () => this.showSpreadSelect());
        document.getElementById('back-btn').addEventListener('click', () => this.showMainMenu());
        document.getElementById('restart-btn').addEventListener('click', () => this.restart());
        
        document.querySelectorAll('.spread-card').forEach(card => {
            card.addEventListener('click', (e) => this.selectSpread(e.currentTarget.dataset.spread));
        });
    }

    shuffleCards() {
        for (let i = this.tarotCards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.tarotCards[i], this.tarotCards[j]] = [this.tarotCards[j], this.tarotCards[i]];
        }
    }

    showMainMenu() {
        document.getElementById('main-menu').classList.remove('hidden');
        document.getElementById('spread-select').classList.add('hidden');
        document.getElementById('scene-container').classList.add('hidden');
        document.getElementById('gesture-ui').classList.add('hidden');
        document.getElementById('result-screen').classList.add('hidden');
    }

    showSpreadSelect() {
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('spread-select').classList.remove('hidden');
    }

    selectSpread(spreadType) {
        this.currentSpread = spreadType;
        document.querySelectorAll('.spread-card').forEach(c => c.classList.remove('selected'));
        document.querySelector(`[data-spread="${spreadType}"]`).classList.add('selected');
        
        setTimeout(() => {
            this.startReading();
        }, 500);
    }

    async startReading() {
        document.getElementById('spread-select').classList.add('hidden');
        document.getElementById('loading').classList.remove('hidden');
        
        await this.initThreeJS();
        await this.initMediaPipe();
        
        document.getElementById('loading').classList.add('hidden');
        document.getElementById('scene-container').classList.remove('hidden');
        document.getElementById('gesture-ui').classList.remove('hidden');
        
        this.createCards();
        this.animate();
    }

    async initThreeJS() {
        const container = document.getElementById('scene-container');
        const canvas = document.getElementById('three-canvas');
        
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0c0c1e);
        
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.z = 8;
        
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        
        // 光照
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);
        
        const pointLight1 = new THREE.PointLight(0x6c5ce7, 1, 100);
        pointLight1.position.set(5, 5, 5);
        this.scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0x00d4ff, 0.8, 100);
        pointLight2.position.set(-5, -3, 3);
        this.scene.add(pointLight2);
        
        // 环境雾效
        this.scene.fog = new THREE.Fog(0x0c0c1e, 5, 15);
        
        window.addEventListener('resize', () => this.onWindowResize());
    }

    async initMediaPipe() {
        this.cameraVideo = document.getElementById('webcam');
        this.handCanvas = document.getElementById('hand-canvas');
        this.handCtx = this.handCanvas.getContext('2d');
        
        this.hands = new Hands({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });
        
        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.5
        });
        
        this.hands.onResults((results) => this.onHandResults(results));
        
        // 启动摄像头
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { width: 640, height: 480, facingMode: 'user' } 
            });
            this.cameraVideo.srcObject = stream;
            
            this.cameraVideo.onloadedmetadata = () => {
                this.handCanvas.width = this.cameraVideo.videoWidth;
                this.handCanvas.height = this.cameraVideo.videoHeight;
                this.processCamera();
            };
        } catch (e) {
            console.warn('摄像头无法启动，使用鼠标控制');
            this.useMouseControl();
        }
    }

    async processCamera() {
        try {
            await this.hands.send({ image: this.cameraVideo });
        } catch (e) {}
        requestAnimationFrame(() => this.processCamera());
    }

    onHandResults(results) {
        this.handCtx.clearRect(0, 0, this.handCanvas.width, this.handCanvas.height);
        
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            this.handDetected = true;
            const landmarks = results.multiHandLandmarks[0];
            
            // 绘制手部骨架
            this.drawHandLandmarks(landmarks);
            
            // 计算手掌中心位置（使用手腕点）
            const palm = landmarks[0];
            this.palmX = palm.x;
            
            // 检测手势
            this.detectGestures(landmarks);
            
            this.updateHandStatus('检测到手部');
        } else {
            this.handDetected = false;
            this.updateHandStatus('等待手势...');
        }
    }

    drawHandLandmarks(landmarks) {
        // 绘制关键点
        landmarks.forEach(point => {
            const x = point.x * this.handCanvas.width;
            const y = point.y * this.handCanvas.height;
            
            this.handCtx.beginPath();
            this.handCtx.arc(x, y, 3, 0, 2 * Math.PI);
            this.handCtx.fillStyle = '#00d4ff';
            this.handCtx.fill();
        });
        
        // 绘制连接线
        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4], // 拇指
            [0, 5], [5, 6], [6, 7], [7, 8], // 食指
            [0, 9], [9, 10], [10, 11], [11, 12], // 中指
            [0, 13], [13, 14], [14, 15], [15, 16], // 无名指
            [0, 17], [17, 18], [18, 19], [19, 20], // 小指
            [5, 9], [9, 13], [13, 17] // 手掌
        ];
        
        connections.forEach(([a, b]) => {
            const p1 = landmarks[a];
            const p2 = landmarks[b];
            
            this.handCtx.beginPath();
            this.handCtx.moveTo(p1.x * this.handCanvas.width, p1.y * this.handCanvas.height);
            this.handCtx.lineTo(p2.x * this.handCanvas.width, p2.y * this.handCanvas.height);
            this.handCtx.strokeStyle = 'rgba(108, 92, 231, 0.6)';
            this.handCtx.lineWidth = 2;
            this.handCtx.stroke();
        });
    }

    detectGestures(landmarks) {
        const now = Date.now();
        if (now - this.lastGestureTime < this.gestureCooldown) return;
        
        // 拇指和食指指尖距离
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const middleTip = landmarks[12];
        
        const pinchDistance = Math.hypot(
            thumbTip.x - indexTip.x,
            thumbTip.y - indexTip.y
        );
        
        // 检测捏合手势（选择确认）
        if (pinchDistance < 0.05) {
            if (!this.isPinching) {
                this.isPinching = true;
                this.pinchingStartTime = now;
            } else if (now - this.pinchingStartTime > 300) {
                this.confirmSelection();
                this.lastGestureTime = now;
                this.isPinching = false;
            }
        } else {
            this.isPinching = false;
        }
        
        // 检测双指捏合（旋转）
        const twoFingerDistance = Math.hypot(
            indexTip.x - middleTip.x,
            indexTip.y - middleTip.y
        );
        
        if (twoFingerDistance < 0.05 && pinchDistance > 0.1) {
            this.isTwoFingerPinch = true;
            this.rotateSelectedCard();
            this.updateGestureAction('双指捏合 - 旋转卡牌');
        } else {
            this.isTwoFingerPinch = false;
        }
        
        // 手掌左右滑动选择卡牌
        if (Math.abs(this.palmX - this.lastPalmX) > 0.02) {
            if (this.palmX < this.lastPalmX - 0.03) {
                this.selectNextCard();
                this.lastGestureTime = now;
                this.updateGestureAction('向左滑动 - 下一张');
            } else if (this.palmX > this.lastPalmX + 0.03) {
                this.selectPrevCard();
                this.lastGestureTime = now;
                this.updateGestureAction('向右滑动 - 上一张');
            }
        }
        
        this.lastPalmX = this.palmX;
    }

    useMouseControl() {
        document.addEventListener('mousemove', (e) => {
            const x = e.clientX / window.innerWidth;
            this.palmX = x;
            
            if (Math.abs(this.palmX - this.lastPalmX) > 0.05) {
                if (this.palmX > this.lastPalmX) {
                    this.selectNextCard();
                } else {
                    this.selectPrevCard();
                }
                this.lastPalmX = this.palmX;
            }
        });
        
        document.addEventListener('click', () => this.confirmSelection());
    }

    createCards() {
        const cardCount = this.getCardCountForSpread();
        const spacing = 2.5;
        const startX = -(cardCount - 1) * spacing / 2;
        
        for (let i = 0; i < cardCount; i++) {
            const card = this.createTarotCard(i);
            card.position.x = startX + i * spacing;
            card.position.y = 0;
            card.userData.originalX = card.position.x;
            this.cards.push(card);
            this.scene.add(card);
        }
        
        this.highlightSelectedCard();
    }

    getCardCountForSpread() {
        switch (this.currentSpread) {
            case 'single': return 1;
            case 'three': return 3;
            case 'celtic': return 5;
            case 'love': return 4;
            default: return 3;
        }
    }

    createTarotCard(index) {
        const group = new THREE.Group();
        
        // 卡牌主体
        const cardGeometry = new THREE.BoxGeometry(1.2, 2, 0.08);
        const cardMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x2a2a4a,
            metalness: 0.3,
            roughness: 0.4,
            clearcoat: 0.8,
            clearcoatRoughness: 0.2
        });
        const cardMesh = new THREE.Mesh(cardGeometry, cardMaterial);
        group.add(cardMesh);
        
        // 卡牌边框
        const borderGeometry = new THREE.BoxGeometry(1.25, 2.05, 0.09);
        const borderMaterial = new THREE.MeshBasicMaterial({
            color: 0xd4af37,
            side: THREE.BackSide
        });
        const borderMesh = new THREE.Mesh(borderGeometry, borderMaterial);
        group.add(borderMesh);
        
        // 卡牌符号
        const symbolGeometry = new THREE.PlaneGeometry(0.8, 0.8);
        const symbolCanvas = document.createElement('canvas');
        symbolCanvas.width = 256;
        symbolCanvas.height = 256;
        const ctx = symbolCanvas.getContext('2d');
        
        ctx.fillStyle = '#d4af37';
        ctx.font = 'bold 120px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.tarotCards[index % this.tarotCards.length].symbol, 128, 128);
        
        const symbolTexture = new THREE.CanvasTexture(symbolCanvas);
        const symbolMaterial = new THREE.MeshBasicMaterial({
            map: symbolTexture,
            transparent: true
        });
        const symbolMesh = new THREE.Mesh(symbolGeometry, symbolMaterial);
        symbolMesh.position.z = 0.05;
        group.add(symbolMesh);
        
        // 卡牌数据
        group.userData.index = index;
        group.userData.cardData = this.tarotCards[index % this.tarotCards.length];
        
        return group;
    }

    selectNextCard() {
        if (this.selectedCardIndex < this.cards.length - 1) {
            this.selectedCardIndex++;
            this.highlightSelectedCard();
        }
    }

    selectPrevCard() {
        if (this.selectedCardIndex > 0) {
            this.selectedCardIndex--;
            this.highlightSelectedCard();
        }
    }

    highlightSelectedCard() {
        this.cards.forEach((card, index) => {
            const targetY = index === this.selectedCardIndex ? 0.8 : 0;
            const targetScale = index === this.selectedCardIndex ? 1.15 : 1;
            const targetRotation = index === this.selectedCardIndex ? 0 : (index - this.selectedCardIndex) * 0.1;
            
            card.userData.targetY = targetY;
            card.userData.targetScale = targetScale;
            card.userData.targetRotation = targetRotation;
        });
    }

    rotateSelectedCard() {
        if (this.cards[this.selectedCardIndex]) {
            this.cards[this.selectedCardIndex].rotation.y += 0.05;
        }
    }

    confirmSelection() {
        const card = this.cards[this.selectedCardIndex];
        if (!card || card.userData.selected) return;
        
        card.userData.selected = true;
        this.selectedCards.push(card.userData.cardData);
        
        // 粒子魔法效果
        this.createMagicParticles(card.position.clone());
        
        // 卡牌消失动画
        card.userData.fading = true;
        card.userData.fadeStartTime = Date.now();
        
        // 检查是否完成选择
        setTimeout(() => {
            if (this.selectedCards.length >= this.getCardCountForSpread()) {
                this.showResults();
            }
        }, 500);
    }

    createMagicParticles(position) {
        const particleCount = 50;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const velocities = [];
        const colors = [];
        
        for (let i = 0; i < particleCount; i++) {
            positions.push(position.x, position.y, position.z);
            
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const speed = 0.02 + Math.random() * 0.03;
            velocities.push(
                Math.sin(phi) * Math.cos(theta) * speed,
                Math.sin(phi) * Math.sin(theta) * speed,
                Math.cos(phi) * speed
            );
            
            const color = new THREE.Color();
            color.setHSL(0.7 + Math.random() * 0.2, 1, 0.6);
            colors.push(color.r, color.g, color.b);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        
        const material = new THREE.PointsMaterial({
            size: 0.1,
            vertexColors: true,
            transparent: true,
            opacity: 1
        });
        
        const particles = new THREE.Points(geometry, material);
        particles.userData.velocities = velocities;
        particles.userData.life = 1;
        this.scene.add(particles);
        
        // 动画粒子
        const animateParticles = () => {
            particles.userData.life -= 0.02;
            material.opacity = particles.userData.life;
            
            const posAttr = geometry.getAttribute('position');
            for (let i = 0; i < particleCount; i++) {
                posAttr.array[i * 3] += velocities[i * 3];
                posAttr.array[i * 3 + 1] += velocities[i * 3 + 1];
                posAttr.array[i * 3 + 2] += velocities[i * 3 + 2];
            }
            posAttr.needsUpdate = true;
            
            if (particles.userData.life > 0) {
                requestAnimationFrame(animateParticles);
            } else {
                this.scene.remove(particles);
            }
        };
        animateParticles();
    }

    showResults() {
        document.getElementById('scene-container').classList.add('hidden');
        document.getElementById('gesture-ui').classList.add('hidden');
        document.getElementById('result-screen').classList.remove('hidden');
        
        const cardsContainer = document.getElementById('result-cards');
        const meaningContainer = document.getElementById('result-meaning');
        
        cardsContainer.innerHTML = '';
        const positions = this.getSpreadPositions();
        
        this.selectedCards.forEach((card, index) => {
            const cardEl = document.createElement('div');
            cardEl.className = 'result-card';
            cardEl.innerHTML = `
                <div class="card-symbol">${card.symbol}</div>
                <div class="card-name">${card.name}</div>
                <div class="card-position">${positions[index]}</div>
            `;
            cardsContainer.appendChild(cardEl);
        });
        
        meaningContainer.innerHTML = this.selectedCards.map((card, index) => 
            `<p><strong>${positions[index]} - ${card.name}：</strong>${card.meaning}</p>`
        ).join('');
    }

    getSpreadPositions() {
        switch (this.currentSpread) {
            case 'single':
                return ['当下指引'];
            case 'three':
                return ['过去', '现在', '未来'];
            case 'celtic':
                return ['现状', '挑战', '潜意识', '过去', '未来'];
            case 'love':
                return ['你', '对方', '关系现状', '发展趋势'];
            default:
                return ['卡牌1', '卡牌2', '卡牌3'];
        }
    }

    updateHandStatus(text) {
        const status = document.querySelector('#hand-status span:last-child');
        if (status) status.textContent = text;
    }

    updateGestureAction(text) {
        const action = document.querySelector('#gesture-action span:last-child');
        if (action) action.textContent = text;
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        
        // 更新卡牌动画
        this.cards.forEach(card => {
            if (card.userData.fading) {
                card.scale.multiplyScalar(0.95);
                card.position.y += 0.05;
                card.rotation.z += 0.05;
                return;
            }
            
            // 平滑位置动画
            if (card.userData.targetY !== undefined) {
                card.position.y += (card.userData.targetY - card.position.y) * 0.1;
            }
            
            // 平滑缩放
            if (card.userData.targetScale !== undefined) {
                const targetScale = card.userData.targetScale;
                card.scale.x += (targetScale - card.scale.x) * 0.1;
                card.scale.y += (targetScale - card.scale.y) * 0.1;
                card.scale.z += (targetScale - card.scale.z) * 0.1;
            }
            
            // 平滑旋转
            if (card.userData.targetRotation !== undefined) {
                card.rotation.z += (card.userData.targetRotation - card.rotation.z) * 0.1;
            }
            
            // 浮动效果
            card.position.y += Math.sin(Date.now() * 0.002 + card.userData.index) * 0.002;
        });
        
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    restart() {
        // 清理场景
        this.cards.forEach(card => this.scene.remove(card));
        this.cards = [];
        this.selectedCards = [];
        this.selectedCardIndex = 0;
        
        this.shuffleCards();
        this.showMainMenu();
    }
}

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
    new GestureTarotApp();
});