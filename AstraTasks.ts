<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AstraTasks - Gère tes tâches et progresse !</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
        }
        .fade-in {
            animation: fadeIn 0.3s ease-in;
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .scroll-smooth {
            scroll-behavior: smooth;
        }
    </style>
</head>
<body class="bg-gray-950 text-gray-100">
    <div id="app"></div>

    <script>
        // État de l'application
        let state = {
            tasks: [],
            newTask: '',
            xp: 0,
            level: 1,
            isDark: true,
            user: null,
            username: '',
            showLeaderboard: false,
            leaderboard: [],
            lastTaskTime: 0,
            showRules: false,
            acceptedRules: false
        };

        // Fonctions de stockage
        const storage = {
            get: (key) => {
                const value = localStorage.getItem(key);
                return value ? JSON.parse(value) : null;
            },
            set: (key, value) => {
                localStorage.setItem(key, JSON.stringify(value));
            },
            remove: (key) => {
                localStorage.removeItem(key);
            }
        };

        // Charger les données au démarrage
        function loadData() {
            const userData = storage.get('user');
            if (userData) {
                state.user = userData;
                state.xp = userData.xp;
                state.level = userData.level;
                state.tasks = userData.tasks || [];
                state.lastTaskTime = userData.lastTaskTime || 0;
            }
            
            const rulesAccepted = storage.get('rules-accepted');
            if (rulesAccepted) {
                state.acceptedRules = true;
            }
        }

        // Sauvegarder les données utilisateur
        function saveUserData(userData) {
            storage.set('user', userData);
        }

        // Mettre à jour le classement
        function updateLeaderboard(userData) {
            let leaderboard = storage.get('leaderboard') || [];
            const existingIndex = leaderboard.findIndex(p => p.username === userData.username);
            
            const playerData = {
                username: userData.username,
                xp: userData.xp,
                level: userData.level,
                tasksCompleted: userData.tasksCompleted || 0
            };
            
            if (existingIndex >= 0) {
                leaderboard[existingIndex] = playerData;
            } else {
                leaderboard.push(playerData);
            }
            
            storage.set('leaderboard', leaderboard);
        }

        // Charger le classement
        function loadLeaderboard() {
            let leaderboard = storage.get('leaderboard') || [];
            leaderboard.sort((a, b) => {
                if (b.level !== a.level) return b.level - a.level;
                return b.xp - a.xp;
            });
            state.leaderboard = leaderboard;
            render();
        }

        // Gestion de la connexion
        function handleLogin() {
            if (state.username.trim() && state.acceptedRules) {
                const newUser = {
                    username: state.username.trim(),
                    xp: 0,
                    level: 1,
                    tasks: [],
                    tasksCompleted: 0,
                    createdAt: Date.now(),
                    lastTaskTime: 0
                };
                state.user = newUser;
                state.xp = 0;
                state.level = 1;
                saveUserData(newUser);
                updateLeaderboard(newUser);
                storage.set('rules-accepted', true);
                render();
            }
        }

        // Déconnexion
        function handleLogout() {
            state.user = null;
            state.tasks = [];
            state.xp = 0;
            state.level = 1;
            state.username = '';
            render();
        }

        // Ajouter une tâche
        function addTask() {
            if (state.newTask.trim() && state.user) {
                const task = {
                    id: Date.now(),
                    text: state.newTask,
                    completed: false,
                    createdAt: Date.now()
                };
                state.tasks.push(task);
                state.newTask = '';
                state.user.tasks = state.tasks;
                saveUserData(state.user);
                render();
            }
        }

        // Basculer l'état d'une tâche
        function toggleTask(id) {
            const task = state.tasks.find(t => t.id === id);
            if (!task || !state.user) return;

            const now = Date.now();
            
            if (!task.completed && now - state.lastTaskTime < 5000) {
                alert('⚠️ Ralentis un peu ! Attends quelques secondes entre chaque tâche.');
                return;
            }

            if (!task.completed && now - task.createdAt < 3000) {
                alert('⚠️ Prends le temps de vraiment faire ta tâche ! 😉');
                return;
            }

            if (!task.completed) {
                state.xp += 25;
                state.user.tasksCompleted = (state.user.tasksCompleted || 0) + 1;
                state.lastTaskTime = now;
            }

            task.completed = !task.completed;
            
            const xpForNextLevel = state.level * 100;
            if (state.xp >= xpForNextLevel) {
                state.level += 1;
                state.xp -= xpForNextLevel;
            }

            state.user.tasks = state.tasks;
            state.user.xp = state.xp;
            state.user.level = state.level;
            state.user.lastTaskTime = now;
            
            saveUserData(state.user);
            updateLeaderboard(state.user);
            render();
        }

        // Supprimer une tâche
        function deleteTask(id) {
            if (!state.user) return;
            state.tasks = state.tasks.filter(t => t.id !== id);
            state.user.tasks = state.tasks;
            saveUserData(state.user);
            render();
        }

        // Icônes SVG
        const icons = {
            star: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>',
            sun: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>',
            moon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
            trophy: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>',
            zap: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>',
            users: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
            logout: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>',
            medal: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"></circle><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"></path></svg>',
            plus: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>',
            circle: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle></svg>',
            checkCircle: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
            trash: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>'
        };

        // Rendu de l'interface
        function render() {
            const app = document.getElementById('app');
            const theme = state.isDark ? 'dark' : 'light';
            
            if (!state.user) {
                app.innerHTML = renderLoginScreen();
            } else {
                app.innerHTML = renderMainScreen();
            }
            
            attachEventListeners();
        }

        // Écran de connexion
        function renderLoginScreen() {
            const bg = state.isDark ? 'bg-gray-950' : 'bg-gray-50';
            const card = state.isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200 shadow-sm';
            const text = state.isDark ? 'text-gray-100' : 'text-gray-900';
            const textMuted = state.isDark ? 'text-gray-400' : 'text-gray-600';
            const button = state.isDark ? 'bg-gray-100 hover:bg-gray-200 text-gray-900' : 'bg-gray-900 hover:bg-gray-800 text-white';
            const input = state.isDark ? 'bg-gray-800 border-gray-700 text-gray-100 placeholder-gray-500' : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400';
            const iconBg = state.isDark ? 'bg-gray-800' : 'bg-gray-100';

            if (state.showRules) {
                return `
                    <div class="min-h-screen ${bg} flex items-center justify-center p-4 transition-all duration-500">
                        <div class="${card} rounded-2xl p-8 border max-w-md w-full">
                            <h2 class="text-2xl font-bold ${text} mb-4">📜 Règlement</h2>
                            <div class="${textMuted} text-sm space-y-3 max-h-96 overflow-y-auto pr-2">
                                <div>
                                    <h3 class="${text} font-semibold mb-1">1. Objectif du jeu</h3>
                                    <p>AstraTasks est une application de gestion de tâches gamifiée. Complète tes tâches pour gagner de l'XP et monter de niveau.</p>
                                </div>
                                <div>
                                    <h3 class="${text} font-semibold mb-1">2. Système de points</h3>
                                    <p>• Chaque tâche complétée rapporte 25 XP</p>
                                    <p>• Il faut 100 XP × ton niveau actuel pour passer au niveau suivant</p>
                                    <p>• Ton score est enregistré dans le classement global</p>
                                </div>
                                <div>
                                    <h3 class="${text} font-semibold mb-1">3. Règles anti-triche</h3>
                                    <p>• Minimum 5 secondes entre chaque complétion de tâche</p>
                                    <p>• Les tâches doivent exister depuis au moins 3 secondes avant d'être complétées</p>
                                    <p>• Toute tentative de triche sera détectée et bloquée</p>
                                </div>
                                <div>
                                    <h3 class="${text} font-semibold mb-1">4. Sauvegarde des données</h3>
                                    <p>• Tes données sont sauvegardées automatiquement</p>
                                    <p>• Le classement est partagé entre tous les utilisateurs</p>
                                    <p>• Tes progrès sont conservés même après une mise à jour</p>
                                </div>
                                <div>
                                    <h3 class="${text} font-semibold mb-1">5. Fair-play</h3>
                                    <p>• Sois honnête avec toi-même : complète vraiment tes tâches</p>
                                    <p>• Respecte les autres joueurs dans le classement</p>
                                    <p>• Utilise l'application pour améliorer ta productivité</p>
                                </div>
                                <div>
                                    <h3 class="${text} font-semibold mb-1">6. Compte utilisateur</h3>
                                    <p>• Un pseudo unique par utilisateur</p>
                                    <p>• Les données sont liées à ton navigateur</p>
                                    <p>• Tu peux te déconnecter à tout moment</p>
                                </div>
                            </div>
                            <button onclick="state.showRules = false; render();" class="w-full mt-6 px-6 py-3 ${button} rounded-xl font-semibold transition-all shadow-lg">
                                Retour
                            </button>
                        </div>
                    </div>
                `;
            }

            return `
                <div class="min-h-screen ${bg} flex items-center justify-center p-4 transition-all duration-500">
                    <div class="${card} rounded-2xl p-8 border max-w-md w-full">
                        <div class="text-center mb-8">
                            <div class="${iconBg} rounded-full p-4 inline-block mb-4">
                                ${icons.star}
                            </div>
                            <h1 class="text-4xl font-bold ${text} mb-2">AstraTasks</h1>
                            <p class="${textMuted}">Gère tes tâches et progresse !</p>
                        </div>
                        
                        <div class="space-y-4">
                            <input
                                type="text"
                                id="username"
                                placeholder="Choisis ton nom d'utilisateur"
                                class="w-full px-4 py-3 rounded-xl border ${input} focus:outline-none focus:ring-2"
                            />
                            
                            <div class="flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    id="acceptRules"
                                    class="mt-1 w-4 h-4 rounded"
                                />
                                <label for="acceptRules" class="${textMuted} text-sm cursor-pointer">
                                    J'accepte les 
                                    <button onclick="state.showRules = true; render();" class="text-blue-400 hover:text-blue-300 underline">
                                        règles d'utilisation
                                    </button>
                                </label>
                            </div>

                            <button
                                id="loginBtn"
                                class="w-full px-6 py-3 ${button} rounded-xl font-semibold transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Commencer
                            </button>
                        </div>

                        <button onclick="state.isDark = !state.isDark; render();" class="${card} border rounded-full p-3 transition-all hover:scale-110 mt-6 mx-auto block">
                            ${state.isDark ? icons.sun : icons.moon}
                        </button>
                    </div>
                </div>
            `;
        }

        // Écran principal
        function renderMainScreen() {
            const bg = state.isDark ? 'bg-gray-950' : 'bg-gray-50';
            const card = state.isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200 shadow-sm';
            const text = state.isDark ? 'text-gray-100' : 'text-gray-900';
            const textMuted = state.isDark ? 'text-gray-400' : 'text-gray-600';
            const button = state.isDark ? 'bg-gray-100 hover:bg-gray-200 text-gray-900' : 'bg-gray-900 hover:bg-gray-800 text-white';
            const input = state.isDark ? 'bg-gray-800 border-gray-700 text-gray-100 placeholder-gray-500' : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400';
            const taskBg = state.isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200';
            const completed = state.isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300';
            const iconBg = state.isDark ? 'bg-gray-800' : 'bg-gray-100';
            const progressBg = state.isDark ? 'bg-gray-800' : 'bg-gray-200';
            const progressGradient = state.isDark ? 'from-gray-200 to-gray-100' : 'from-gray-800 to-gray-900';

            const xpForNextLevel = state.level * 100;
            const xpProgress = (state.xp / xpForNextLevel) * 100;
            const completedCount = state.tasks.filter(t => t.completed).length;

            return `
                <div class="min-h-screen ${bg} p-4 transition-all duration-500">
                    <div class="max-w-2xl mx-auto">
                        <!-- En-tête -->
                        <div class="flex items-center justify-between mb-6">
                            <div class="flex items-center gap-3">
                                <div class="${iconBg} rounded-full p-2">
                                    ${icons.star}
                                </div>
                                <div>
                                    <h1 class="text-2xl font-bold ${text}">${state.user.username}</h1>
                                    <p class="${textMuted} text-xs">AstraTasks</p>
                                </div>
                            </div>
                            <div class="flex items-center gap-2">
                                <button onclick="toggleLeaderboard()" class="${card} border rounded-full p-3 transition-all hover:scale-110">
                                    ${icons.users}
                                </button>
                                <button onclick="state.isDark = !state.isDark; render();" class="${card} border rounded-full p-3 transition-all hover:scale-110">
                                    ${state.isDark ? icons.sun : icons.moon}
                                </button>
                                <button onclick="handleLogout()" class="${card} border rounded-full p-3 transition-all hover:scale-110 text-red-400 hover:text-red-300">
                                    ${icons.logout}
                                </button>
                            </div>
                        </div>

                        ${state.showLeaderboard ? renderLeaderboard(card, text, textMuted, taskBg) : ''}

                        <!-- Niveau -->
                        <div class="${card} rounded-2xl p-6 mb-6 border">
                            <div class="flex items-center justify-between mb-4">
                                <div class="flex items-center gap-3">
                                    <div class="${iconBg} rounded-full p-3">
                                        ${icons.trophy}
                                    </div>
                                    <div>
                                        <h2 class="text-3xl font-bold ${text}">Niveau ${state.level}</h2>
                                        <p class="${textMuted} text-sm">Continue comme ça !</p>
                                    </div>
                                </div>
                                <div class="text-right">
                                    <div class="text-2xl font-bold ${text}">${state.xp} XP</div>
                                    <div class="text-xs ${textMuted}">/ ${xpForNextLevel} XP</div>
                                </div>
                            </div>
                            <div class="relative h-4 ${progressBg} rounded-full overflow-hidden">
                                <div class="absolute top-0 left-0 h-full bg-gradient-to-r ${progressGradient} transition-all duration-500 flex items-center justify-end pr-2" style="width: ${xpProgress}%">
                                    ${xpProgress > 20 ? icons.zap : ''}
                                </div>
                            </div>
                        </div>

                        <!-- Stats -->
                        <div class="grid grid-cols-2 gap-4 mb-6">
                            <div class="${card} rounded-xl p-4 border">
                                <div class="flex items-center gap-2 mb-1">
                                    ${icons.star}
                                    <span class="${textMuted} text-sm">Tâches totales</span>
                                </div>
                                <div class="text-3xl font-bold ${text}">${state.tasks.length}</div>
                            </div>
                            <div class="${card} rounded-xl p-4 border">
                                <div class="flex items-center gap-2 mb-1">
                                    ${icons.checkCircle}
                                    <span class="${textMuted} text-sm">Complétées</span>
                                </div>
                                <div class="text-3xl font-bold ${text}">${completedCount}</div>
                            </div>
                        </div>

                        <!-- Ajout tâche -->
                        <div class="${card} rounded-2xl p-6 mb-6 border">
                            <h3 class="text-xl font-bold ${text} mb-4">Nouvelle Tâche</h3>
                            <div class="flex gap-2">
                                <input
                                    type="text"
                                    id="newTaskInput"
                                    placeholder="Qu'est-ce que tu dois faire ?"
                                    class="flex-1 px-4 py-3 rounded-xl border ${input} focus:outline-none focus:ring-2"
                                />
                                <button onclick="addTask()" class="px-6 py-3 ${button} rounded-xl font-semibold transition-all flex items-center gap-2 shadow-lg">
                                    ${icons.plus}
                                    Ajouter
                                </button>
                            </div>
                        </div>

                        <!-- Liste tâches -->
                        <div class="${card} rounded-2xl p-6 border">
                            <h3 class="text-xl font-bold ${text} mb-4">Mes Tâches</h3>
                            ${state.tasks.length === 0 ? `
                                <div class="text-center py-12">
                                    <div class="${textMuted} opacity-30 mx-auto mb-4">${icons.circle}</div>
                                    <p class="${textMuted}">Aucune tâche pour le moment</p>
                                    <p class="${textMuted} opacity-60 text-sm">Ajoute une tâche pour gagner de l'XP !</p>
                                </div>
                            ` : `
                                <div class="space-y-2">
                                    ${state.tasks.map(task => `
                                        <div class="flex items-center gap-3 p-4 rounded-xl border ${task.completed ? completed : taskBg}">
                                            <button onclick="toggleTask(${task.id})" class="flex-shrink-0 transition-transform hover:scale-110">
                                                ${task.completed ? icons.checkCircle : icons.circle}
                                            </button>
                                            <span class="flex-1 ${task.completed ? textMuted + ' line-through' : text}">
                                                ${task.text}
                                            </span>
                                            ${task.completed ? `<span class="${text} font-semibold text-sm">+25 XP</span>` : ''}
                                            <button onclick="deleteTask(${task.id})" class="flex-shrink-0 text-gray-500 hover:text-gray-300 transition-colors">
                                                ${icons.trash}
                                            </button>
                                        </div>
                                    `).join('')}
                                </div>
                            `}
                        </div>

                        ${state.level > 1 ? `
                            <div class="mt-6 text-center">
                                <p class="${textMuted} text-sm">🎉 Niveau ${state.level} atteint ! Continue comme ça !</p>
                            </div>
                        ` : ''}

                        <div class="mt-8 text-center">
                            <p class="${textMuted} text-xs">Made with ⚡ by AstraTasks</p>
                        </div>
                    </div>
                </div>
            `;
        }

        function renderLeaderboard(card, text, textMuted, taskBg) {
            return `
                <div class="${card} rounded-2xl p-6 mb-6 border fade-in">
                    <div class="flex items-center gap-2 mb-4">
                        ${icons.trophy}
                        <h3 class="text-xl font-bold ${text}">Classement</h3>
                    </div>
                    <div class="space-y-2">
                        ${state.leaderboard.length === 0 ? `
                            <p class="${textMuted} text-center py-4">Aucun joueur pour le moment</p>
                        ` : state.leaderboard.map((player, index) => {
                            const isCurrentUser = player.username === state.user.username;
                            const bgClass = isCurrentUser ? 'bg-blue-500/20 border border-blue-500/30' : taskBg;
                            return `
                                <div class="flex items-center gap-3 p-3 rounded-xl ${bgClass}">
                                    <div class="flex items-center justify-center w-8">
                                        ${index === 0 ? `<span class="text-yellow-400">${icons.medal}</span>` : 
                                          index === 1 ? `<span class="text-gray-400">${icons.medal}</span>` :
                                          index === 2 ? `<span class="text-amber-600">${icons.medal}</span>` :
                                          `<span class="${textMuted}">#${index + 1}</span>`}
                                    </div>
                                    <span class="flex-1 font-semibold ${text}">
                                        ${player.username}${isCurrentUser ? ' (Toi)' : ''}
                                    </span>
                                    <div class="text-right">
                                        <div class="font-bold ${text}">Niv. ${player.level}</div>
                                        <div class="text-xs ${textMuted}">${player.xp} XP</div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        function toggleLeaderboard() {
            state.showLeaderboard = !state.showLeaderboard;
            if (state.showLeaderboard) {
                loadLeaderboard();
            } else {
                render();
            }
        }

        function attachEventListeners() {
            const usernameInput = document.getElementById('username');
            const acceptRulesCheckbox = document.getElementById('acceptRules');
            const loginBtn = document.getElementById('loginBtn');
            const newTaskInput = document.getElementById('newTaskInput');

            if (usernameInput) {
                usernameInput.value = state.username;
                usernameInput.addEventListener('input', (e) => {
                    state.username = e.target.value;
                    if (loginBtn) {
                        loginBtn.disabled = !state.username.trim() || !state.acceptedRules;
                    }
                });
                usernameInput.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter' && state.acceptedRules && state.username.trim()) {
                        handleLogin();
                    }
                });
            }

            if (acceptRulesCheckbox) {
                acceptRulesCheckbox.checked = state.acceptedRules;
                acceptRulesCheckbox.addEventListener('change', (e) => {
                    state.acceptedRules = e.target.checked;
                    if (loginBtn) {
                        loginBtn.disabled = !state.username.trim() || !state.acceptedRules;
                    }
                });
            }

            if (loginBtn) {
                loginBtn.disabled = !state.username.trim() || !state.acceptedRules;
            }

            if (newTaskInput) {
                newTaskInput.value = state.newTask;
                newTaskInput.addEventListener('input', (e) => {
                    state.newTask = e.target.value;
                });
                newTaskInput.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        addTask();
                    }
                });
            }
        }

        // Initialisation
        loadData();
        render();
    </script>
</body>
</html>