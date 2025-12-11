import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle, Trash2, Plus, Zap, Trophy, Star, Moon, Sun, Medal, Users, LogOut } from 'lucide-react';

export default function AstraTasks() {
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  const [isDark, setIsDark] = useState(true);
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState('');
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [lastTaskTime, setLastTaskTime] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const [acceptedRules, setAcceptedRules] = useState(false);

  const theme = isDark ? {
    bg: 'bg-gray-950',
    card: 'bg-gray-900 border-gray-800',
    text: 'text-gray-100',
    textMuted: 'text-gray-400',
    button: 'bg-gray-100 hover:bg-gray-200 text-gray-900',
    accent: 'text-gray-100',
    progress: 'from-gray-200 to-gray-100',
    completed: 'bg-gray-800 border-gray-700',
    icon: 'text-gray-100',
    input: 'bg-gray-800 border-gray-700 text-gray-100 placeholder-gray-500 focus:ring-gray-500',
    taskBg: 'bg-gray-800 border-gray-700 hover:bg-gray-750',
    statIcon: 'text-gray-400',
    checkIcon: 'text-gray-300',
    deleteIcon: 'text-gray-500 hover:text-gray-300'
  } : {
    bg: 'bg-gray-50',
    card: 'bg-white border-gray-200 shadow-sm',
    text: 'text-gray-900',
    textMuted: 'text-gray-600',
    button: 'bg-gray-900 hover:bg-gray-800 text-white',
    accent: 'text-gray-900',
    progress: 'from-gray-800 to-gray-900',
    completed: 'bg-gray-100 border-gray-300',
    icon: 'text-gray-900',
    input: 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-gray-400',
    taskBg: 'bg-gray-50 border-gray-200 hover:bg-gray-100',
    statIcon: 'text-gray-500',
    checkIcon: 'text-gray-600',
    deleteIcon: 'text-gray-400 hover:text-gray-600'
  };

  const xpForNextLevel = level * 100;
  const xpProgress = (xp / xpForNextLevel) * 100;

  // Charger les données du stockage persistant
  useEffect(() => {
    const loadData = async () => {
      try {
        // Charger les données utilisateur
        const userData = await window.storage.get('user');
        if (userData) {
          const data = JSON.parse(userData.value);
          setUser(data);
          setXp(data.xp);
          setLevel(data.level);
          setTasks(data.tasks || []);
          setLastTaskTime(data.lastTaskTime || 0);
        }
        
        // Charger l'acceptation des règles
        try {
          const rulesData = await window.storage.get('rules-accepted');
          if (rulesData) {
            setAcceptedRules(true);
          }
        } catch {
          setAcceptedRules(false);
        }
      } catch (error) {
        console.log('Nouvel utilisateur');
      }
    };
    loadData();
  }, []);

  // Sauvegarder les données
  const saveUserData = async (userData) => {
    await window.storage.set('user', JSON.stringify(userData));
  };

  // Mettre à jour le classement
  const updateLeaderboard = async (userData) => {
    const leaderboardKey = `leaderboard:${userData.username}`;
    await window.storage.set(leaderboardKey, JSON.stringify({
      username: userData.username,
      xp: userData.xp,
      level: userData.level,
      tasksCompleted: userData.tasksCompleted || 0
    }), true);
  };

  // Charger le classement
  const loadLeaderboard = async () => {
    try {
      const keys = await window.storage.list('leaderboard:', true);
      if (keys && keys.keys) {
        const scores = await Promise.all(
          keys.keys.map(async (key) => {
            try {
              const data = await window.storage.get(key, true);
              return data ? JSON.parse(data.value) : null;
            } catch {
              return null;
            }
          })
        );
        const validScores = scores.filter(s => s !== null);
        validScores.sort((a, b) => {
          if (b.level !== a.level) return b.level - a.level;
          return b.xp - a.xp;
        });
        setLeaderboard(validScores);
      }
    } catch (error) {
      console.error('Erreur lors du chargement du classement:', error);
    }
  };

  useEffect(() => {
    if (xp >= xpForNextLevel && user) {
      const newLevel = level + 1;
      setLevel(newLevel);
      setXp(xp - xpForNextLevel);
      const updatedUser = { ...user, level: newLevel, xp: xp - xpForNextLevel };
      setUser(updatedUser);
      saveUserData(updatedUser);
      updateLeaderboard(updatedUser);
    }
  }, [xp, xpForNextLevel]);

  const handleLogin = async () => {
    if (username.trim() && acceptedRules) {
      const newUser = {
        username: username.trim(),
        xp: 0,
        level: 1,
        tasks: [],
        tasksCompleted: 0,
        createdAt: Date.now(),
        lastTaskTime: 0
      };
      setUser(newUser);
      await saveUserData(newUser);
      await updateLeaderboard(newUser);
      await window.storage.set('rules-accepted', 'true');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setTasks([]);
    setXp(0);
    setLevel(1);
    setUsername('');
  };

  const addTask = () => {
    if (newTask.trim() && user) {
      const task = { id: Date.now(), text: newTask, completed: false, createdAt: Date.now() };
      const updatedTasks = [...tasks, task];
      setTasks(updatedTasks);
      setNewTask('');
      const updatedUser = { ...user, tasks: updatedTasks };
      setUser(updatedUser);
      saveUserData(updatedUser);
    }
  };

  const toggleTask = async (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task || !user) return;

    // Anti-triche : vérifier le temps minimum entre les complétions (5 secondes)
    const now = Date.now();
    if (!task.completed && now - lastTaskTime < 5000) {
      alert('⚠️ Ralentis un peu ! Attends quelques secondes entre chaque tâche.');
      return;
    }

    // Anti-triche : vérifier que la tâche a été créée il y a au moins 3 secondes
    if (!task.completed && now - task.createdAt < 3000) {
      alert('⚠️ Prends le temps de vraiment faire ta tâche ! 😉');
      return;
    }

    let newXp = xp;
    let newTasksCompleted = user.tasksCompleted || 0;

    if (!task.completed) {
      newXp += 25;
      newTasksCompleted += 1;
      setLastTaskTime(now);
    }

    const updatedTasks = tasks.map(t => 
      t.id === id ? { ...t, completed: !t.completed } : t
    );
    
    setTasks(updatedTasks);
    setXp(newXp);

    const updatedUser = { 
      ...user, 
      tasks: updatedTasks, 
      xp: newXp, 
      level,
      tasksCompleted: newTasksCompleted,
      lastTaskTime: now
    };
    setUser(updatedUser);
    await saveUserData(updatedUser);
    await updateLeaderboard(updatedUser);
  };

  const deleteTask = (id) => {
    if (!user) return;
    const updatedTasks = tasks.filter(t => t.id !== id);
    setTasks(updatedTasks);
    const updatedUser = { ...user, tasks: updatedTasks };
    setUser(updatedUser);
    saveUserData(updatedUser);
  };

  const completedCount = tasks.filter(t => t.completed).length;

  // Écran de connexion
  if (!user) {
    return (
      <div className={`min-h-screen ${theme.bg} flex items-center justify-center p-4 transition-all duration-500`}>
        <div className={`${theme.card} rounded-2xl p-8 border max-w-md w-full`}>
          <div className="text-center mb-8">
            <div className={`${isDark ? 'bg-gray-800' : 'bg-gray-100'} rounded-full p-4 inline-block mb-4`}>
              <Star className={`w-12 h-12 ${theme.accent}`} />
            </div>
            <h1 className={`text-4xl font-bold ${theme.text} mb-2`}>AstraTasks</h1>
            <p className={theme.textMuted}>Gère tes tâches et progresse !</p>
          </div>

          {!showRules ? (
            <div className="space-y-4">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && acceptedRules && handleLogin()}
                placeholder="Choisis ton nom d'utilisateur"
                className={`w-full px-4 py-3 rounded-xl border ${theme.input} focus:outline-none focus:ring-2`}
              />
              
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="acceptRules"
                  checked={acceptedRules}
                  onChange={(e) => setAcceptedRules(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded"
                />
                <label htmlFor="acceptRules" className={`${theme.textMuted} text-sm cursor-pointer`}>
                  J'accepte les{' '}
                  <button
                    onClick={() => setShowRules(true)}
                    className="text-blue-400 hover:text-blue-300 underline"
                  >
                    règles d'utilisation
                  </button>
                </label>
              </div>

              <button
                onClick={handleLogin}
                disabled={!username.trim() || !acceptedRules}
                className={`w-full px-6 py-3 ${theme.button} rounded-xl font-semibold transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                Commencer
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className={`text-2xl font-bold ${theme.text} mb-4`}>📜 Règlement</h2>
              <div className={`${theme.textMuted} text-sm space-y-3 max-h-96 overflow-y-auto pr-2`}>
                <div>
                  <h3 className={`${theme.text} font-semibold mb-1`}>1. Objectif du jeu</h3>
                  <p>AstraTasks est une application de gestion de tâches gamifiée. Complète tes tâches pour gagner de l'XP et monter de niveau.</p>
                </div>
                
                <div>
                  <h3 className={`${theme.text} font-semibold mb-1`}>2. Système de points</h3>
                  <p>• Chaque tâche complétée rapporte 25 XP</p>
                  <p>• Il faut 100 XP × ton niveau actuel pour passer au niveau suivant</p>
                  <p>• Ton score est enregistré dans le classement global</p>
                </div>
                
                <div>
                  <h3 className={`${theme.text} font-semibold mb-1`}>3. Règles anti-triche</h3>
                  <p>• Minimum 5 secondes entre chaque complétion de tâche</p>
                  <p>• Les tâches doivent exister depuis au moins 3 secondes avant d'être complétées</p>
                  <p>• Toute tentative de triche sera détectée et bloquée</p>
                </div>
                
                <div>
                  <h3 className={`${theme.text} font-semibold mb-1`}>4. Sauvegarde des données</h3>
                  <p>• Tes données sont sauvegardées automatiquement</p>
                  <p>• Le classement est partagé entre tous les utilisateurs</p>
                  <p>• Tes progrès sont conservés même après une mise à jour</p>
                </div>
                
                <div>
                  <h3 className={`${theme.text} font-semibold mb-1`}>5. Fair-play</h3>
                  <p>• Sois honnête avec toi-même : complète vraiment tes tâches</p>
                  <p>• Respecte les autres joueurs dans le classement</p>
                  <p>• Utilise l'application pour améliorer ta productivité</p>
                </div>
                
                <div>
                  <h3 className={`${theme.text} font-semibold mb-1`}>6. Compte utilisateur</h3>
                  <p>• Un pseudo unique par utilisateur</p>
                  <p>• Les données sont liées à ton navigateur</p>
                  <p>• Tu peux te déconnecter à tout moment</p>
                </div>
              </div>
              
              <button
                onClick={() => setShowRules(false)}
                className={`w-full px-6 py-3 ${theme.button} rounded-xl font-semibold transition-all shadow-lg`}
              >
                Retour
              </button>
            </div>
          )}

          <button
            onClick={() => setIsDark(!isDark)}
            className={`${theme.card} border rounded-full p-3 transition-all hover:scale-110 mt-6 mx-auto block`}
          >
            {isDark ? (
              <Sun className="w-5 h-5 text-gray-400" />
            ) : (
              <Moon className="w-5 h-5 text-gray-600" />
            )}
          </button>
        </div>
      </div>
    );
  }

  // Interface principale
  return (
    <div className={`min-h-screen ${theme.bg} p-4 transition-all duration-500`}>
      <div className="max-w-2xl mx-auto">
        {/* En-tête avec nom d'utilisateur */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className={`${isDark ? 'bg-gray-800' : 'bg-gray-100'} rounded-full p-2 transition-all`}>
              <Star className={`w-6 h-6 ${theme.accent}`} />
            </div>
            <div>
              <h1 className={`text-2xl font-bold ${theme.text}`}>{user.username}</h1>
              <p className={`${theme.textMuted} text-xs`}>AstraTasks</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setShowLeaderboard(!showLeaderboard);
                if (!showLeaderboard) loadLeaderboard();
              }}
              className={`${theme.card} border rounded-full p-3 transition-all hover:scale-110`}
            >
              <Users className="w-5 h-5 text-gray-400" />
            </button>
            <button
              onClick={() => setIsDark(!isDark)}
              className={`${theme.card} border rounded-full p-3 transition-all hover:scale-110`}
            >
              {isDark ? (
                <Sun className="w-5 h-5 text-gray-400" />
              ) : (
                <Moon className="w-5 h-5 text-gray-600" />
              )}
            </button>
            <button
              onClick={handleLogout}
              className={`${theme.card} border rounded-full p-3 transition-all hover:scale-110 text-red-400 hover:text-red-300`}
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Classement */}
        {showLeaderboard && (
          <div className={`${theme.card} rounded-2xl p-6 mb-6 border transition-all`}>
            <div className="flex items-center gap-2 mb-4">
              <Trophy className={`w-6 h-6 ${theme.icon}`} />
              <h3 className={`text-xl font-bold ${theme.text}`}>Classement</h3>
            </div>
            <div className="space-y-2">
              {leaderboard.length === 0 ? (
                <p className={`${theme.textMuted} text-center py-4`}>Aucun joueur pour le moment</p>
              ) : (
                leaderboard.map((player, index) => (
                  <div
                    key={player.username}
                    className={`flex items-center gap-3 p-3 rounded-xl ${
                      player.username === user.username 
                        ? 'bg-blue-500/20 border border-blue-500/30'
                        : theme.taskBg
                    }`}
                  >
                    <div className="flex items-center justify-center w-8">
                      {index === 0 && <Medal className="w-6 h-6 text-yellow-400" />}
                      {index === 1 && <Medal className="w-6 h-6 text-gray-400" />}
                      {index === 2 && <Medal className="w-6 h-6 text-amber-600" />}
                      {index > 2 && <span className={theme.textMuted}>#{index + 1}</span>}
                    </div>
                    <span className={`flex-1 font-semibold ${theme.text}`}>
                      {player.username}
                      {player.username === user.username && ' (Toi)'}
                    </span>
                    <div className="text-right">
                      <div className={`font-bold ${theme.text}`}>Niv. {player.level}</div>
                      <div className={`text-xs ${theme.textMuted}`}>{player.xp} XP</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Carte de niveau */}
        <div className={`${theme.card} rounded-2xl p-6 mb-6 border transition-all`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`${isDark ? 'bg-gray-800' : 'bg-gray-100'} rounded-full p-3 transition-all`}>
                <Trophy className={`w-8 h-8 ${theme.icon}`} />
              </div>
              <div>
                <h2 className={`text-3xl font-bold ${theme.text}`}>Niveau {level}</h2>
                <p className={`${theme.textMuted} text-sm`}>Continue comme ça !</p>
              </div>
            </div>
            <div className="text-right">
              <div className={`text-2xl font-bold ${theme.accent}`}>{xp} XP</div>
              <div className={`text-xs ${theme.textMuted}`}>/ {xpForNextLevel} XP</div>
            </div>
          </div>
          
          <div className={`relative h-4 ${isDark ? 'bg-gray-800' : 'bg-gray-200'} rounded-full overflow-hidden`}>
            <div 
              className={`absolute top-0 left-0 h-full bg-gradient-to-r ${theme.progress} transition-all duration-500 ease-out flex items-center justify-end pr-2`}
              style={{ width: `${xpProgress}%` }}
            >
              {xpProgress > 20 && <Zap className="w-3 h-3 text-white" />}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className={`${theme.card} rounded-xl p-4 border transition-all`}>
            <div className="flex items-center gap-2 mb-1">
              <Star className={`w-5 h-5 ${theme.statIcon}`} />
              <span className={`${theme.textMuted} text-sm`}>Tâches totales</span>
            </div>
            <div className={`text-3xl font-bold ${theme.text}`}>{tasks.length}</div>
          </div>
          <div className={`${theme.card} rounded-xl p-4 border transition-all`}>
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className={`w-5 h-5 ${theme.statIcon}`} />
              <span className={`${theme.textMuted} text-sm`}>Complétées</span>
            </div>
            <div className={`text-3xl font-bold ${theme.text}`}>{completedCount}</div>
          </div>
        </div>

        {/* Ajout de tâche */}
        <div className={`${theme.card} rounded-2xl p-6 mb-6 border transition-all`}>
          <h3 className={`text-xl font-bold ${theme.text} mb-4`}>Nouvelle Tâche</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addTask()}
              placeholder="Qu'est-ce que tu dois faire ?"
              className={`flex-1 px-4 py-3 rounded-xl border ${theme.input} focus:outline-none focus:ring-2`}
            />
            <button
              onClick={addTask}
              className={`px-6 py-3 ${theme.button} rounded-xl font-semibold transition-all flex items-center gap-2 shadow-lg`}
            >
              <Plus className="w-5 h-5" />
              Ajouter
            </button>
          </div>
        </div>

        {/* Liste des tâches */}
        <div className={`${theme.card} rounded-2xl p-6 border transition-all`}>
          <h3 className={`text-xl font-bold ${theme.text} mb-4`}>Mes Tâches</h3>
          {tasks.length === 0 ? (
            <div className="text-center py-12">
              <Circle className={`w-16 h-16 ${theme.textMuted} opacity-30 mx-auto mb-4`} />
              <p className={theme.textMuted}>Aucune tâche pour le moment</p>
              <p className={`${theme.textMuted} opacity-60 text-sm`}>Ajoute une tâche pour gagner de l'XP !</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tasks.map(task => (
                <div
                  key={task.id}
                  className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${
                    task.completed ? theme.completed : theme.taskBg
                  }`}
                >
                  <button
                    onClick={() => toggleTask(task.id)}
                    className="flex-shrink-0 transition-transform hover:scale-110"
                  >
                    {task.completed ? (
                      <CheckCircle2 className={`w-6 h-6 ${theme.checkIcon}`} />
                    ) : (
                      <Circle className={`w-6 h-6 ${theme.textMuted} opacity-50`} />
                    )}
                  </button>
                  <span
                    className={`flex-1 ${
                      task.completed
                        ? `${theme.textMuted} line-through`
                        : theme.text
                    }`}
                  >
                    {task.text}
                  </span>
                  {task.completed && (
                    <span className={`${theme.icon} font-semibold text-sm`}>+25 XP</span>
                  )}
                  <button
                    onClick={() => deleteTask(task.id)}
                    className={`flex-shrink-0 ${theme.deleteIcon} transition-colors`}
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Motivation */}
        {level > 1 && (
          <div className="mt-6 text-center">
            <p className={`${theme.textMuted} text-sm`}>
              🎉 Niveau {level} atteint ! Continue comme ça !
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className={`${theme.textMuted} text-xs`}>
            Made with ⚡ by AstraTasks
          </p>
        </div>
      </div>
    </div>
  );
}