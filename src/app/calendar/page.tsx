'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar as CalendarIcon, Check, Dumbbell, Apple, ChevronLeft, ChevronRight, Plus, X, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface CalendarActivity {
  id: string;
  user_id: string;
  activity_type: 'workout' | 'diet' | 'both';
  activity_date: string;
  notes?: string;
  workout_details?: string;
  diet_details?: string;
  created_at: string;
}

export default function CalendarPage() {
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activities, setActivities] = useState<CalendarActivity[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<CalendarActivity | null>(null);
  const [activityType, setActivityType] = useState<'workout' | 'diet' | 'both'>('both');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const userId = 'user-123'; // Simular ID do usuário

  useEffect(() => {
    loadActivities();
  }, [currentDate]);

  const loadActivities = async () => {
    try {
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

      const { data, error } = await supabase
        .from('calendar_activities')
        .select('*')
        .eq('user_id', userId)
        .gte('activity_date', startOfMonth.toISOString().split('T')[0])
        .lte('activity_date', endOfMonth.toISOString().split('T')[0])
        .order('activity_date', { ascending: true });

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Erro ao carregar atividades:', error);
    }
  };

  const handleAddActivity = async () => {
    if (!selectedDate) return;

    try {
      setLoading(true);
      const dateStr = selectedDate.toISOString().split('T')[0];

      const { error } = await supabase
        .from('calendar_activities')
        .insert([{
          user_id: userId,
          activity_type: activityType,
          activity_date: dateStr,
          notes: notes || null,
        }]);

      if (error) throw error;

      await loadActivities();
      setShowModal(false);
      setNotes('');
      setSelectedDate(null);
    } catch (error) {
      console.error('Erro ao adicionar atividade:', error);
      alert('Erro ao adicionar atividade. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveActivity = async (activityId: string) => {
    try {
      const { error } = await supabase
        .from('calendar_activities')
        .delete()
        .eq('id', activityId);

      if (error) throw error;
      await loadActivities();
      setShowDetailsModal(false);
      setSelectedActivity(null);
    } catch (error) {
      console.error('Erro ao remover atividade:', error);
    }
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Adicionar dias vazios do início
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Adicionar dias do mês
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    
    return days;
  };

  const getActivitiesForDate = (date: Date | null) => {
    if (!date) return [];
    const dateStr = date.toISOString().split('T')[0];
    return activities.filter(a => a.activity_date === dateStr);
  };

  const handleDayClick = (date: Date) => {
    const dayActivities = getActivitiesForDate(date);
    if (dayActivities.length > 0) {
      // Se há atividades, mostrar detalhes
      setSelectedActivity(dayActivities[0]); // Mostrar primeira atividade
      setShowDetailsModal(true);
    } else {
      // Se não há atividades, abrir modal para adicionar
      setSelectedDate(date);
      setShowModal(true);
    }
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const isToday = (date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  // Função para formatar detalhes de treino
  const formatWorkoutDetails = (details: string) => {
    const lines = details.split('\n').filter(line => line.trim());
    return lines.map((line, index) => (
      <p key={index} className="mb-2 text-sm leading-relaxed">
        {line}
      </p>
    ));
  };

  // Função para formatar detalhes de dieta
  const formatDietDetails = (details: string) => {
    const lines = details.split('\n').filter(line => line.trim());
    return lines.map((line, index) => (
      <p key={index} className="mb-2 text-sm leading-relaxed">
        {line}
      </p>
    ));
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-[#0D0D0D]/95 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.push('/')}
              className="text-gray-400 hover:text-white transition-colors"
            >
              ← Voltar
            </button>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <CalendarIcon className="w-6 h-6 text-[#00FFFF]" />
              Calendário de Atividades
            </h1>
            <div className="w-16" />
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Controles do calendário */}
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 border border-gray-700 mb-6">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={previousMonth}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h2 className="text-2xl font-bold">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h2>
            <button
              onClick={nextMonth}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Legenda */}
          <div className="flex flex-wrap gap-4 mb-6 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-500 rounded" />
              <span className="text-gray-400">Treino</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded" />
              <span className="text-gray-400">Dieta</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-purple-500 rounded" />
              <span className="text-gray-400">Ambos</span>
            </div>
          </div>

          {/* Grid do calendário */}
          <div className="grid grid-cols-7 gap-2">
            {/* Cabeçalho dos dias da semana */}
            {weekDays.map(day => (
              <div key={day} className="text-center text-gray-400 text-sm font-semibold py-2">
                {day}
              </div>
            ))}

            {/* Dias do mês */}
            {getDaysInMonth().map((date, index) => {
              const dayActivities = getActivitiesForDate(date);
              const hasWorkout = dayActivities.some(a => a.activity_type === 'workout' || a.activity_type === 'both');
              const hasDiet = dayActivities.some(a => a.activity_type === 'diet' || a.activity_type === 'both');
              const hasBoth = dayActivities.some(a => a.activity_type === 'both');

              return (
                <div
                  key={index}
                  className={`aspect-square p-2 rounded-lg border transition-all ${
                    date
                      ? isToday(date)
                        ? 'border-[#00FFFF] bg-[#00FFFF]/10 cursor-pointer hover:bg-[#00FFFF]/20'
                        : 'border-gray-700 hover:border-gray-600 cursor-pointer hover:bg-gray-800/50'
                      : 'border-transparent'
                  }`}
                  onClick={() => {
                    if (date) {
                      handleDayClick(date);
                    }
                  }}
                >
                  {date && (
                    <>
                      <div className="text-sm font-semibold mb-1">
                        {date.getDate()}
                      </div>
                      <div className="flex gap-1 flex-wrap">
                        {hasBoth && (
                          <div className="w-2 h-2 bg-purple-500 rounded-full" />
                        )}
                        {!hasBoth && hasWorkout && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full" />
                        )}
                        {!hasBoth && hasDiet && (
                          <div className="w-2 h-2 bg-green-500 rounded-full" />
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Estatísticas do mês */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-blue-900/50 to-blue-800/50 rounded-xl p-6 border border-blue-700">
            <Dumbbell className="w-8 h-8 text-blue-400 mb-3" />
            <p className="text-3xl font-bold mb-1">
              {activities.filter(a => a.activity_type === 'workout' || a.activity_type === 'both').length}
            </p>
            <p className="text-gray-400 text-sm">Treinos este mês</p>
          </div>

          <div className="bg-gradient-to-br from-green-900/50 to-green-800/50 rounded-xl p-6 border border-green-700">
            <Apple className="w-8 h-8 text-green-400 mb-3" />
            <p className="text-3xl font-bold mb-1">
              {activities.filter(a => a.activity_type === 'diet' || a.activity_type === 'both').length}
            </p>
            <p className="text-gray-400 text-sm">Dietas seguidas</p>
          </div>

          <div className="bg-gradient-to-br from-purple-900/50 to-purple-800/50 rounded-xl p-6 border border-purple-700">
            <Check className="w-8 h-8 text-purple-400 mb-3" />
            <p className="text-3xl font-bold mb-1">
              {activities.length}
            </p>
            <p className="text-gray-400 text-sm">Total de atividades</p>
          </div>
        </div>
      </div>

      {/* Modal para adicionar atividade */}
      {showModal && selectedDate && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 rounded-2xl p-6 max-w-md w-full border border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">
                Adicionar Atividade
              </h3>
              <button
                onClick={() => {
                  setShowModal(false);
                  setSelectedDate(null);
                  setNotes('');
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-4">
              <p className="text-gray-400 mb-2">
                {selectedDate.toLocaleDateString('pt-BR', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>

            {/* Atividades existentes */}
            {getActivitiesForDate(selectedDate).length > 0 && (
              <div className="mb-4 space-y-2">
                <p className="text-sm text-gray-400 mb-2">Atividades registradas:</p>
                {getActivitiesForDate(selectedDate).map(activity => (
                  <div
                    key={activity.id}
                    className="flex items-center justify-between p-3 bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-700"
                    onClick={() => {
                      setSelectedActivity(activity);
                      setShowModal(false);
                      setShowDetailsModal(true);
                    }}
                  >
                    <div className="flex items-center gap-2">
                      {activity.activity_type === 'workout' && <Dumbbell className="w-4 h-4 text-blue-400" />}
                      {activity.activity_type === 'diet' && <Apple className="w-4 h-4 text-green-400" />}
                      {activity.activity_type === 'both' && <Check className="w-4 h-4 text-purple-400" />}
                      <span className="text-sm">
                        {activity.activity_type === 'workout' && 'Treino'}
                        {activity.activity_type === 'diet' && 'Dieta'}
                        {activity.activity_type === 'both' && 'Treino + Dieta'}
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveActivity(activity.id);
                      }}
                      className="text-red-400 hover:text-red-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Tipo de Atividade</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setActivityType('workout')}
                    className={`p-3 rounded-lg border transition-all ${
                      activityType === 'workout'
                        ? 'border-blue-500 bg-blue-500/20'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <Dumbbell className="w-6 h-6 mx-auto mb-1" />
                    <span className="text-xs">Treino</span>
                  </button>
                  <button
                    onClick={() => setActivityType('diet')}
                    className={`p-3 rounded-lg border transition-all ${
                      activityType === 'diet'
                        ? 'border-green-500 bg-green-500/20'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <Apple className="w-6 h-6 mx-auto mb-1" />
                    <span className="text-xs">Dieta</span>
                  </button>
                  <button
                    onClick={() => setActivityType('both')}
                    className={`p-3 rounded-lg border transition-all ${
                      activityType === 'both'
                        ? 'border-purple-500 bg-purple-500/20'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <Check className="w-6 h-6 mx-auto mb-1" />
                    <span className="text-xs">Ambos</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Notas (opcional)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Adicione observações sobre sua atividade..."
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:border-[#00FFFF] focus:outline-none resize-none"
                  rows={3}
                />
              </div>

              <button
                onClick={handleAddActivity}
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-[#00FFFF] to-[#0099FF] text-black font-bold rounded-lg hover:shadow-lg hover:shadow-[#00FFFF]/50 transition-all disabled:opacity-50"
              >
                {loading ? 'Salvando...' : 'Adicionar Atividade'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de detalhes da atividade */}
      {showDetailsModal && selectedActivity && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-gray-900 rounded-2xl p-6 max-w-3xl w-full border border-gray-700 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6 sticky top-0 bg-gray-900 pb-4 border-b border-gray-700">
              <h3 className="text-xl font-bold flex items-center gap-2">
                {selectedActivity.activity_type === 'workout' && (
                  <>
                    <Dumbbell className="w-6 h-6 text-blue-400" />
                    Detalhes do Treino
                  </>
                )}
                {selectedActivity.activity_type === 'diet' && (
                  <>
                    <Apple className="w-6 h-6 text-green-400" />
                    Detalhes da Dieta
                  </>
                )}
                {selectedActivity.activity_type === 'both' && (
                  <>
                    <Check className="w-6 h-6 text-purple-400" />
                    Treino + Dieta
                  </>
                )}
              </h3>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedActivity(null);
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-4 flex items-center gap-2 text-gray-400">
              <Clock className="w-4 h-4" />
              <span className="text-sm">
                {new Date(selectedActivity.activity_date).toLocaleDateString('pt-BR', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </span>
            </div>

            {/* Detalhes do treino */}
            {(selectedActivity.activity_type === 'workout' || selectedActivity.activity_type === 'both') && selectedActivity.workout_details && (
              <div className="mb-6">
                <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/30 rounded-xl p-6 border border-blue-700/50">
                  <h4 className="text-lg font-bold mb-4 flex items-center gap-2">
                    <Dumbbell className="w-5 h-5 text-blue-400" />
                    Treino do Dia
                  </h4>
                  <div className="text-gray-300 space-y-2">
                    {formatWorkoutDetails(selectedActivity.workout_details)}
                  </div>
                </div>
              </div>
            )}

            {/* Detalhes da dieta */}
            {(selectedActivity.activity_type === 'diet' || selectedActivity.activity_type === 'both') && selectedActivity.diet_details && (
              <div className="mb-6">
                <div className="bg-gradient-to-br from-green-900/30 to-green-800/30 rounded-xl p-6 border border-green-700/50">
                  <h4 className="text-lg font-bold mb-4 flex items-center gap-2">
                    <Apple className="w-5 h-5 text-green-400" />
                    Dieta do Dia
                  </h4>
                  <div className="text-gray-300 space-y-2">
                    {formatDietDetails(selectedActivity.diet_details)}
                  </div>
                </div>
              </div>
            )}

            {/* Notas adicionais */}
            {selectedActivity.notes && (
              <div className="mb-6">
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                  <h4 className="text-sm font-semibold mb-2 text-gray-400">Notas:</h4>
                  <p className="text-gray-300 text-sm">{selectedActivity.notes}</p>
                </div>
              </div>
            )}

            {/* Botão de remover */}
            <button
              onClick={() => handleRemoveActivity(selectedActivity.id)}
              className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-all"
            >
              Remover Atividade
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
