 // Referencia al lienzo y su contexto de dibujo 2D
        const canvas = document.getElementById('game');
        const ctx = canvas.getContext('2d');
        const startScreen = document.getElementById('start-screen');
        const endScreen = document.getElementById('end-screen');
        const startButton = document.getElementById('start-button');
        const restartButton = document.getElementById('restart-button');
        const soundToggle = document.getElementById('sound-toggle');
        
        // Elementos de audio
        const startSound = document.getElementById('start-sound');
        const starSound = document.getElementById('star-sound');
        const levelSound = document.getElementById('level-sound');
        const winSound = document.getElementById('win-sound');
        
        // Control de sonido
        let soundEnabled = true;
        
        // Obtener posición central del canvas para el jugador
        const initialPlayerX = 50;
        const initialPlayerY = 50;
        
        // Objeto para rastrear teclas presionadas
        let keys = {};
        document.addEventListener('keydown', (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                keys[e.key] = true;
                e.preventDefault(); // Previene el desplazamiento con flechas
            }
        });
        document.addEventListener('keyup', (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                keys[e.key] = false;
            }
        });
        
        // Definición del jugador (triángulo)
        const player = { 
            x: initialPlayerX, 
            y: initialPlayerY, 
            size: 20, // Tamaño del triángulo
            color: '#FF5252', 
            speed: 4,
            direction: 0 // Dirección en radianes (0 = hacia la derecha)
        };
        
        // Definición de los niveles con obstáculos y estrellas
        const levels = [
            // Primer nivel
            {
                obstacles: [
                    { x: 100, y: 150, w: 400, h: 20 },
                    { x: 300, y: 250, w: 20, h: 100 }
                ],
                stars: [
                    { x: 500, y: 50, collected: false },
                    { x: 50, y: 300, collected: false }
                ]
            },
            // Segundo nivel
            {
                obstacles: [
                    { x: 200, y: 100, w: 200, h: 20 },
                    { x: 200, y: 200, w: 20, h: 100 },
                    { x: 400, y: 200, w: 20, h: 100 }
                ],
                stars: [
                    { x: 500, y: 50, collected: false },
                    { x: 550, y: 200, collected: false },
                    { x: 300, y: 180, collected: false }
                ]
            },
            // Tercer nivel
            {
                obstacles: [
                    { x: 100, y: 100, w: 200, h: 20 },
                    { x: 400, y: 100, w: 200, h: 20 },
                    { x: 300, y: 200, w: 20, h: 200 },
                    { x: 100, y: 300, w: 200, h: 20 },
                    { x: 400, y: 300, w: 200, h: 20 }
                ],
                stars: [
                    { x: 50, y: 50, collected: false },
                    { x: 700, y: 50, collected: false },
                    { x: 50, y: 500, collected: false },
                    { x: 700, y: 500, collected: false },
                    { x: 375, y: 375, collected: false }
                ]
            }
        ];
        
        // Índice del nivel actual
        let currentLevel = 0;
        let gameStarted = false;
        
        // Función para crear efecto de confeti
        function createConfetti() {
            const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
            const container = document.getElementById('game-container');
            
            for (let i = 0; i < 100; i++) {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.style.left = Math.random() * 800 + 'px';
                confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.animation = `fall ${Math.random() * 3 + 2}s linear forwards`;
                confetti.style.opacity = '0.8';
                container.appendChild(confetti);
                
                // Eliminar el confeti después de que termine la animación
                setTimeout(() => {
                    confetti.remove();
                }, 5000);
            }
        }
        
        // Función para detectar colisiones entre el triángulo y un rectángulo
        function triangleRectCollide(triangle, rect) {
            // Simplificación: tratar el triángulo como un círculo para la detección de colisiones
            const centerX = triangle.x;
            const centerY = triangle.y;
            const radius = triangle.size;
            
            // Encuentra el punto más cercano en el rectángulo al centro del círculo
            const closestX = Math.max(rect.x, Math.min(centerX, rect.x + rect.w));
            const closestY = Math.max(rect.y, Math.min(centerY, rect.y + rect.h));
            
            // Calcula la distancia entre el centro del círculo y el punto más cercano
            const distanceX = centerX - closestX;
            const distanceY = centerY - closestY;
            
            // Si la distancia es menor que el radio, hay colisión
            return (distanceX * distanceX + distanceY * distanceY) < (radius * radius);
        }
        
        // Función para detectar colisiones entre el triángulo y una estrella
        function triangleStarCollide(triangle, star) {
            const centerX = triangle.x;
            const centerY = triangle.y;
            const radius = triangle.size;
            
            // Calcula la distancia entre el centro del triángulo y la estrella
            const distanceX = centerX - (star.x + 10);
            const distanceY = centerY - (star.y + 10);
            
            // Si la distancia es menor que la suma de los radios, hay colisión
            return (distanceX * distanceX + distanceY * distanceY) < ((radius + 10) * (radius + 10));
        }
        
        // Función para dibujar un triángulo
        function drawTriangle(x, y, size, color, direction) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(direction);
            
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(size, 0);
            ctx.lineTo(-size/2, -size/2);
            ctx.lineTo(-size/2, size/2);
            ctx.closePath();
            ctx.fill();
            
            ctx.restore();
        }
        
        // Función para dibujar una estrella
        function drawStar(x, y, size, color) {
            ctx.save();
            ctx.translate(x, y);
            
            ctx.fillStyle = color;
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                ctx.lineTo(
                    Math.cos((18 + i * 72) * Math.PI / 180) * size,
                    -Math.sin((18 + i * 72) * Math.PI / 180) * size
                );
                ctx.lineTo(
                    Math.cos((54 + i * 72) * Math.PI / 180) * size / 2,
                    -Math.sin((54 + i * 72) * Math.PI / 180) * size / 2
                );
            }
            ctx.closePath();
            ctx.fill();
            
            ctx.restore();
        }
        
        // Función para dibujar un obstáculo
        function drawObstacle(obs) {
            ctx.fillStyle = '#34495e';
            ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
            
            // Añadir efecto 3D
            ctx.strokeStyle = '#2c3e50';
            ctx.lineWidth = 2;
            ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        }
        
        function update() {
            if (!gameStarted) return;
            
            const level = levels[currentLevel];
            
            // Actualizar dirección del triángulo según las teclas presionadas
            if (keys['ArrowUp']) player.direction = -Math.PI/2;
            if (keys['ArrowDown']) player.direction = Math.PI/2;
            if (keys['ArrowLeft']) player.direction = Math.PI;
            if (keys['ArrowRight']) player.direction = 0;
            
            // Movimiento del jugador según las teclas presionadas
            if (keys['ArrowUp']) player.y -= player.speed;
            if (keys['ArrowDown']) player.y += player.speed;
            if (keys['ArrowLeft']) player.x -= player.speed;
            if (keys['ArrowRight']) player.x += player.speed;
            
            // Limitar al jugador dentro del canvas
            if (player.x < player.size) player.x = player.size;
            if (player.y < player.size) player.y = player.size;
            if (player.x + player.size > canvas.width) player.x = canvas.width - player.size;
            if (player.y + player.size > canvas.height) player.y = canvas.height - player.size;
            
            // Comprobación de colisión con obstáculos y retroceso del movimiento
            for (let obs of level.obstacles) {
                if (triangleRectCollide(player, obs)) {
                    if (keys['ArrowUp']) player.y += player.speed;
                    if (keys['ArrowDown']) player.y -= player.speed;
                    if (keys['ArrowLeft']) player.x += player.speed;
                    if (keys['ArrowRight']) player.x -= player.speed;
                }
            }
            
            // Comprobación de colisión con estrellas y recolección
            for (let star of level.stars) {
                if (!star.collected) {
                    if (triangleStarCollide(player, star)) {
                        star.collected = true; // Marca la estrella como recogida
                        
                        // Reproducir sonido de estrella
                        if (soundEnabled) {
                            starSound.currentTime = 0;
                            starSound.play().catch(e => console.log("Error reproduciendo sonido de estrella: ", e));
                        }
                    }
                }
            }
            
            // Verifica si todas las estrellas del nivel han sido recogidas
            const allCollected = level.stars.every(s => s.collected);
            if (allCollected) {
                if (currentLevel < levels.length - 1) {
                    // Reproducir sonido de nivel completado
                    if (soundEnabled) {
                        levelSound.currentTime = 0;
                        levelSound.play().catch(e => console.log("Error reproduciendo sonido de nivel: ", e));
                    }
                    
                    currentLevel++; // Avanza al siguiente nivel
                    resetLevel(); // Reinicia la posición del jugador y estrellas
                } else {
                    // Fin del juego: muestra mensaje y reinicia
                    endScreen.style.display = 'flex';
                    gameStarted = false;
                    
                    // Reproducir sonido de victoria y crear confeti
                    if (soundEnabled) {
                        winSound.currentTime = 0;
                        winSound.play().catch(e => console.log("Error reproduciendo sonido de victoria: ", e));
                    }
                    createConfetti();
                }
            }
        }
        
        // Función para reiniciar la posición del jugador y el estado de las estrellas
        function resetLevel() {
            player.x = initialPlayerX;
            player.y = initialPlayerY;
            player.direction = 0;
            levels[currentLevel].stars.forEach(s => s.collected = false);
        }
        
        function draw() {
            // Limpia el lienzo
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Dibujar fondo con patrón de rejilla
            ctx.fillStyle = '#2c3e50';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // Dibujar rejilla de fondo
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.lineWidth = 1;
            
            for (let x = 0; x < canvas.width; x += 20) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, canvas.height);
                ctx.stroke();
            }
            
            for (let y = 0; y < canvas.height; y += 20) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(canvas.width, y);
                ctx.stroke();
            }
            
            if (!gameStarted) return;
            
            const level = levels[currentLevel];
            
            // Dibuja los obstáculos
            for (let obs of level.obstacles) {
                drawObstacle(obs);
            }
            
            // Dibuja las estrellas no recogidas
            for (let star of level.stars) {
                if (!star.collected) {
                    // Efecto de brillo intermitente
                    const pulse = Math.sin(Date.now() / 200) * 0.2 + 0.8;
                    drawStar(star.x + 10, star.y + 10, 10, `rgba(255, 204, 0, ${pulse})`);
                }
            }
            
            // Dibuja al jugador (triángulo)
            drawTriangle(player.x, player.y, player.size, player.color, player.direction);
            
            // Muestra el número del nivel actual
            ctx.fillStyle = 'white';
            ctx.font = 'bold 18px Arial';
            ctx.fillText(`Nivel: ${currentLevel + 1}`, 15, 25);
            
            // Muestra el progreso de estrellas recolectadas
            const collected = level.stars.filter(s => s.collected).length;
            const total = level.stars.length;
            ctx.fillText(`Estrellas: ${collected}/${total}`, 15, 50);
            
            // Dibuja un borde alrededor del canvas
            ctx.strokeStyle = '#ecf0f1';
            ctx.lineWidth = 2;
            ctx.strokeRect(0, 0, canvas.width, canvas.height);
        }
        
        // Bucle principal del juego (actualiza y dibuja en cada frame)
        function gameLoop() {
            update();
            draw();
            requestAnimationFrame(gameLoop); // Ejecuta de nuevo en el siguiente frame
        }
        
        // Inicializa el juego
        resetLevel();
        gameLoop();
        
        // Event listeners para los botones
        startButton.addEventListener('click', () => {
            // Reproducir sonido de inicio
            if (soundEnabled) {
                startSound.currentTime = 0;
                startSound.play().catch(e => console.log("Error reproduciendo sonido de inicio: ", e));
            }
            
            startScreen.classList.add('hidden');
            gameStarted = true;
        });
        
        restartButton.addEventListener('click', () => {
            endScreen.style.display = 'none';
            currentLevel = 0;
            resetLevel();
            gameStarted = true;
            
            // Reiniciar todas las estrellas de todos los niveles
            levels.forEach(level => {
                level.stars.forEach(star => {
                    star.collected = false;
                });
            });
        });
        
        // Control de sonido
        soundToggle.addEventListener('click', () => {
            soundEnabled = !soundEnabled;
            const icon = soundToggle.querySelector('i');
            
            if (soundEnabled) {
                icon.className = 'fas fa-volume-up';
            } else {
                icon.className = 'fas fa-volume-mute';
            }
        });
        
        // Previene el comportamiento predeterminado de las teclas de flecha
        window.addEventListener('keydown', function(e) {
            if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.key) > -1) {
                e.preventDefault();
            }
        }, false);