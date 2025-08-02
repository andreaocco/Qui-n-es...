// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAoO7d5L5EHaWZvp8YUNz4jbquuftMdLGo",
  authDomain: "qempq-ba73f.firebaseapp.com",
  databaseURL: "https://qempq-ba73f-default-rtdb.firebaseio.com",
  projectId: "qempq-ba73f",
  storageBucket: "qempq-ba73f.firebasestorage.app",
  messagingSenderId: "770641182886",
  appId: "1:770641182886:web:a3260f95182187bf677467",
  measurementId: "G-YX8STYPMJP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Realtime Database and get a reference to the service
import { getDatabase } from "firebase/database";
const database = getDatabase(app);

// Datos del juego
const gameData = {
    questions: [
        "¿Quién es más probable que llegue tarde?",
        "¿Quién es más probable que mande un mensaje al grupo equivocado?",
        "¿Quién es más probable que organice una fiesta sorpresa?",
        "¿Quién es más probable que se ría en medio de una situación seria?",
        "¿Quién es más probable que se le olvide cerrar el micrófono en una reunión virtual?",
        "¿Quién es más probable que tenga comida escondida en la maleta?",
        "¿Quién es más probable que tome en una integración laboral?",
        "¿Quién es más probable que sea el primero en probar algo nuevo?",
        "¿Quién es más probable que organice una salida después del trabajo?",
        "¿Quién es más probable que tenga la mejor colección de memes o stickers?",
        "¿Quién es más probable que sea el más competitivo en juegos?",
        "¿Quién es más probable que recuerde todos los cumpleaños?",
        "¿Quién es más probable que cante en voz alta sin darse cuenta?",
        "¿Quién es más probable que haga amigos en cualquier parte?",
        "¿Quién es más probable que se desmaye?
?"
    ],
    players: [],
    currentRound: 1,
    currentQuestion: 1,
    votes: {},
    scores: {},
    timer: null,
    timeLeft: 30,
    isAdmin: false,
    currentPlayer: null,
    gameId: null,
    playerId: null
};

// Elementos del DOM
const screens = {
    welcome: document.getElementById('welcomeScreen'),
    game: document.getElementById('gameScreen'),
    results: document.getElementById('resultsScreen')
};

const elements = {
    playerName: document.getElementById('playerName'),
    joinBtn: document.getElementById('joinBtn'),
    playersConnected: document.getElementById('playersConnected'),
    adminControls: document.getElementById('adminControls'),
    startBtn: document.getElementById('startBtn'),
    roundDisplay: document.getElementById('roundDisplay'),
    questionDisplay: document.getElementById('questionDisplay'),
    currentQuestion: document.getElementById('currentQuestion'),
    playersGrid: document.getElementById('playersGrid'),
    submitVote: document.getElementById('submitVote'),
    resultsArea: document.getElementById('resultsArea'),
    liveResults: document.getElementById('liveResults'),
    nextQuestion: document.getElementById('nextQuestion'),
    timer: document.getElementById('timer'),
    winnerName: document.getElementById('winnerName'),
    winnerScore: document.getElementById('winnerScore'),
    finalStandings: document.getElementById('finalStandings'),
    playAgain: document.getElementById('playAgain')
};

// Función para generar ID único
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Unirse al juego
function joinGame() {
    const name = elements.playerName.value.trim();
    if (name) {
        // Generar ID único para este jugador
        gameData.playerId = generateId();
        gameData.currentPlayer = name;
        
        // Crear o unirse a un juego
        createOrJoinGame(name);
    }
}

// Crear o unirse a un juego
function createOrJoinGame(playerName) {
    // Primero, buscar juegos activos
    const gamesRef = ref(database, 'games');
    const queryRef = query(gamesRef, orderByChild('status'), equalTo('waiting'), limitToFirst(1));
    
    get(queryRef)
        .then((snapshot) => {
            if (snapshot.exists()) {
                // Unirse a un juego existente
                const gameId = Object.keys(snapshot.val())[0];
                joinExistingGame(gameId, playerName);
            } else {
                // Crear un nuevo juego
                createNewGame(playerName);
            }
        })
        .catch((error) => {
            console.log("Creando nuevo juego por error:", error);
            createNewGame(playerName);
        });
}

// Crear nuevo juego
function createNewGame(playerName) {
    gameData.gameId = generateId();
    gameData.isAdmin = true;
    
    const gameRef = ref(database, `games/${gameData.gameId}`);
    
    // Crear el juego
    set(gameRef, {
        id: gameData.gameId,
        status: 'waiting',
        createdAt: serverTimestamp(),
        currentRound: 1,
        currentQuestion: 1,
        hostId: gameData.playerId
    }).then(() => {
        // Agregar jugador al juego
        addPlayerToGame(playerName);
        setupGameListeners();
        alert(`¡Hola ${playerName}! Eres el administrador. Cuando todos se hayan unido, haz clic en "Iniciar Juego"`);
    });
}

// Unirse a juego existente
function joinExistingGame(gameId, playerName) {
    gameData.gameId = gameId;
    gameData.isAdmin = false;
    
    // Verificar si el juego aún está esperando
    const gameRef = ref(database, `games/${gameId}`);
    get(gameRef).then((snapshot) => {
        const game = snapshot.val();
        if (game && game.status === 'waiting') {
            addPlayerToGame(playerName);
            setupGameListeners();
            alert(`¡Hola ${playerName}! Espera a que el administrador inicie el juego`);
        } else {
            // Si el juego ya empezó o no existe, crear uno nuevo
            createNewGame(playerName);
        }
    });
}

// Agregar jugador al juego
function addPlayerToGame(playerName) {
    const playerRef = ref(database, `games/${gameData.gameId}/players/${gameData.playerId}`);
    set(playerRef, {
        id: gameData.playerId,
        name: playerName,
        joinedAt: serverTimestamp()
    });
}

// Configurar listeners en tiempo real
function setupGameListeners() {
    // Listener para jugadores conectados
    const playersRef = ref(database, `games/${gameData.gameId}/players`);
    onValue(playersRef, (snapshot) => {
        if (snapshot.exists()) {
            gameData.players = Object.values(snapshot.val());
            updatePlayersList();
            
            // Mostrar controles de admin si es necesario
            if (gameData.isAdmin) {
                elements.adminControls.style.display = 'block';
            }
        }
    });
    
    // Listener para estado del juego
    const gameRef = ref(database, `games/${gameData.gameId}`);
    onValue(gameRef, (snapshot) => {
        if (snapshot.exists()) {
            const game = snapshot.val();
            
            // Si el juego empieza
            if (game.status === 'playing' && screens.welcome.classList.contains('active')) {
                screens.welcome.classList.remove('active');
                screens.game.classList.add('active');
                gameData.currentRound = game.currentRound;
                gameData.currentQuestion = game.currentQuestion;
                startRound();
            }
            
            // Si hay cambios en ronda/pregunta
            if (game.status === 'playing') {
                if (game.currentRound !== gameData.currentRound || game.currentQuestion !== gameData.currentQuestion) {
                    gameData.currentRound = game.currentRound;
                    gameData.currentQuestion = game.currentQuestion;
                    updateRoundDisplay();
                }
            }
        }
    });
    
    // Listener para votos en tiempo real
    const votesRef = ref(database, `games/${gameData.gameId}/votes`);
    onValue(votesRef, (snapshot) => {
        if (snapshot.exists()) {
            gameData.votes = snapshot.val();
            // Actualizar resultados si estamos en la pantalla de resultados
            if (elements.resultsArea.style.display !== 'none') {
                updateLiveResults();
            }
        }
    });
}

// Actualizar lista de jugadores
function updatePlayersList() {
    elements.playersConnected.innerHTML = '';
    gameData.players.forEach(player => {
        const li = document.createElement('li');
        li.textContent = player.name;
        if (player.name === gameData.currentPlayer) {
            li.innerHTML += ' ← (Tú)';
        }
        if (gameData.isAdmin && player.id === gameData.playerId) {
            li.innerHTML += ' (Admin)';
        }
        elements.playersConnected.appendChild(li);
    });
}

// Iniciar el juego (solo admin)
function startGame() {
    if (gameData.players.length < 3) {
        alert('Se necesitan al menos 3 jugadores para comenzar el juego.');
        return;
    }
    
    // Inicializar scores
    const initialScores = {};
    gameData.players.forEach(player => {
        initialScores[player.id] = { name: player.name, score: 0 };
    });
    
    // Actualizar estado del juego
    const gameRef = ref(database, `games/${gameData.gameId}`);
    update(gameRef, {
        status: 'playing',
        currentRound: 1,
        currentQuestion: 1,
        scores: initialScores
    });
}

// Iniciar ronda
function startRound() {
    updateRoundDisplay();
    showQuestion();
}

// Actualizar display de ronda
function updateRoundDisplay() {
    elements.roundDisplay.textContent = `Ronda ${gameData.currentRound}/3`;
    elements.questionDisplay.textContent = `Pregunta ${gameData.currentQuestion}/5`;
}

// Mostrar pregunta
function showQuestion() {
    const questionIndex = (gameData.currentRound - 1) * 5 + (gameData.currentQuestion - 1);
    elements.currentQuestion.textContent = gameData.questions[questionIndex];
    
    // Mostrar jugadores para votar
    showPlayerOptions();
    
    // Iniciar temporizador
    startTimer();
    
    // Mostrar área de votación
    elements.resultsArea.style.display = 'none';
    elements.nextQuestion.style.display = 'none';
    document.querySelector('.voting-area').style.display = 'block';
}

// Mostrar opciones de jugadores
function showPlayerOptions() {
    elements.playersGrid.innerHTML = '';
    elements.submitVote.disabled = true;
    
    gameData.players.forEach(player => {
        if (player.name !== gameData.currentPlayer) {
            const div = document.createElement('div');
            div.className = 'player-option';
            div.textContent = player.name;
            div.dataset.playerId = player.id;
            div.dataset.playerName = player.name;
            div.addEventListener('click', () => selectPlayer(div));
            elements.playersGrid.appendChild(div);
        }
    });
}

// Seleccionar jugador
function selectPlayer(element) {
    // Remover selección anterior
    document.querySelectorAll('.player-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    
    // Marcar como seleccionado
    element.classList.add('selected');
    elements.submitVote.disabled = false;
}

// Iniciar temporizador
function startTimer() {
    gameData.timeLeft = 30;
    elements.timer.textContent = gameData.timeLeft;
    
    gameData.timer = setInterval(() => {
        gameData.timeLeft--;
        elements.timer.textContent = gameData.timeLeft;
        
        if (gameData.timeLeft <= 0) {
            clearInterval(gameData.timer);
            // Si se acaba el tiempo, mostrar resultados
            if (document.querySelector('.player-option.selected')) {
                submitVote();
            } else {
                showResults();
            }
        }
    }, 1000);
}

// Enviar voto
function submitVote() {
    const selected = document.querySelector('.player-option.selected');
    if (selected) {
        const votedPlayerId = selected.dataset.playerId;
        const votedPlayerName = selected.dataset.playerName;
        const questionIndex = (gameData.currentRound - 1) * 5 + (gameData.currentQuestion - 1);
        const voteKey = `${questionIndex}_${gameData.playerId}`;
        
        // Guardar voto en Firebase
        const voteRef = ref(database, `games/${gameData.gameId}/votes/${voteKey}`);
        set(voteRef, {
            voterId: gameData.playerId,
            voterName: gameData.currentPlayer,
            votedId: votedPlayerId,
            votedName: votedPlayerName,
            questionIndex: questionIndex,
            timestamp: serverTimestamp()
        }).then(() => {
            // Detener temporizador
            clearInterval(gameData.timer);
            showResults();
        });
    }
}

// Mostrar resultados
function showResults() {
    // Ocultar área de votación
    document.querySelector('.voting-area').style.display = 'none';
    elements.resultsArea.style.display = 'block';
    
    // Calcular y mostrar resultados
    updateLiveResults();
    
    // Si no es la última pregunta, mostrar botón siguiente (solo admin)
    if (gameData.isAdmin) {
        if (!(gameData.currentQuestion === 5 && gameData.currentRound === 3)) {
            elements.nextQuestion.style.display = 'inline-block';
        } else {
            elements.nextQuestion.textContent = 'Ver Resultados Finales';
            elements.nextQuestion.style.display = 'inline-block';
        }
    }
}

// Actualizar resultados en vivo
function updateLiveResults() {
    const questionIndex = (gameData.currentRound - 1) * 5 + (gameData.currentQuestion - 1);
    
    // Filtrar votos para esta pregunta
    const votesForThisQuestion = Object.values(gameData.votes || {}).filter(vote => 
        vote.questionIndex === questionIndex
    );
    
    // Mostrar resultados en vivo
    elements.liveResults.innerHTML = '<h4>Votos recibidos:</h4>';
    
    // Mostrar quién votó por quién
    votesForThisQuestion.forEach(vote => {
        const div = document.createElement('div');
        div.className = 'vote-item';
        div.innerHTML = `<span class="voter-name">${vote.voterName}</span> → <span class="player-name">${vote.votedName}</span>`;
        elements.liveResults.appendChild(div);
    });
}

// Siguiente pregunta (solo admin)
function nextQuestion() {
    // Si es la última pregunta de la última ronda
    if (gameData.currentQuestion === 5 && gameData.currentRound === 3) {
        endGame();
        return;
    }
    
    let nextRound = gameData.currentRound;
    let nextQuestion = gameData.currentQuestion + 1;
    
    if (nextQuestion > 5) {
        nextRound++;
        nextQuestion = 1;
    }
    
    // Actualizar juego en Firebase
    const gameRef = ref(database, `games/${gameData.gameId}`);
    update(gameRef, {
        currentRound: nextRound,
        currentQuestion: nextQuestion
    });
}

// Terminar juego
function endGame() {
    const gameRef = ref(database, `games/${gameData.gameId}`);
    update(gameRef, {
        status: 'finished'
    }).then(() => {
        showFinalResults();
    });
}

// Mostrar resultados finales
function showFinalResults() {
    screens.game.classList.remove('active');
    screens.results.classList.add('active');
    
    // Calcular puntajes finales
    const finalScores = {};
    Object.values(gameData.votes || {}).forEach(vote => {
        if (!finalScores[vote.votedName]) {
            finalScores[vote.votedName] = 0;
        }
        finalScores[vote.votedName]++;
    });
    
    // Encontrar ganador
    let winner = '';
    let maxScore = -1;
    
    for (let player in finalScores) {
        if (finalScores[player] > maxScore) {
            maxScore = finalScores[player];
            winner = player;
        }
    }
    
    elements.winnerName.textContent = winner;
    elements.winnerScore.textContent = `Con ${maxScore} puntos`;
    
    // Mostrar clasificación final
    const sortedPlayers = Object.keys(finalScores)
        .map(player => ({ name: player, score: finalScores[player] }))
        .sort((a, b) => b.score - a.score);
    
    elements.finalStandings.innerHTML = '';
    sortedPlayers.forEach((player, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span class="standing-name">${index + 1}. ${player.name}</span>
            <span class="standing-score">${player.score} pts</span>
        `;
        elements.finalStandings.appendChild(li);
    });
}

// Jugar de nuevo
function playAgain() {
    // Solo el admin puede reiniciar
    if (gameData.isAdmin) {
        // Eliminar juego anterior
        const gameRef = ref(database, `games/${gameData.gameId}`);
        remove(gameRef).then(() => {
            // Reiniciar datos
            gameData.players = [];
            gameData.currentRound = 1;
            gameData.currentQuestion = 1;
            gameData.votes = {};
            gameData.scores = {};
            gameData.isAdmin = false;
            gameData.gameId = null;
            
            // Volver a pantalla de inicio
            screens.results.classList.remove('active');
            screens.welcome.classList.add('active');
            elements.adminControls.style.display = 'none';
            elements.playerName.value = '';
        });
    }
}

// Event Listeners
elements.joinBtn.addEventListener('click', joinGame);
elements.startBtn.addEventListener('click', startGame);
elements.submitVote.addEventListener('click', submitVote);
elements.nextQuestion.addEventListener('click', nextQuestion);
elements.playAgain.addEventListener('click', playAgain);

// Permitir unirse con Enter
elements.playerName.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        joinGame();
    }
});

// Importaciones de Firebase Database
import { ref, set, update, remove, onValue, get, query, orderByChild, equalTo, limitToFirst, serverTimestamp } from "firebase/database";

// Inicializar
updatePlayersList();