"use client";

import { useState } from "react";
import { Dumbbell, ArrowLeft, Loader2, Calendar, Check } from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function WorkoutsPage() {
  const [loading, setLoading] = useState(false);
  const [workout, setWorkout] = useState<string | null>(null);
  const [workoutDuration, setWorkoutDuration] = useState<number>(4);
  const [addingToCalendar, setAddingToCalendar] = useState(false);
  const [addedToCalendar, setAddedToCalendar] = useState(false);
  const [formData, setFormData] = useState({
    age: "",
    weight: "",
    height: "",
    fitnessLevel: "beginner",
    goal: "weight_loss",
    daysPerWeek: "3",
    equipment: "gym",
  });

  const userId = 'user-123'; // Simular ID do usuário

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setWorkout(null);
    setAddedToCalendar(false);

    try {
      const response = await fetch("/api/generate-workout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      
      if (data.workout) {
        setWorkout(data.workout);
        setWorkoutDuration(data.duration || 4);
      } else {
        alert("Erro ao gerar treino. Tente novamente.");
      }
    } catch (error) {
      console.error("Erro:", error);
      alert("Erro ao gerar treino. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCalendar = async () => {
    setAddingToCalendar(true);
    
    try {
      const today = new Date();
      const daysPerWeek = parseInt(formData.daysPerWeek);
      const totalWeeks = workoutDuration;
      const totalDays = totalWeeks * 7;
      
      // Calcular quais dias da semana terão treino
      // Distribuir uniformemente os dias de treino na semana
      const workoutDaysOfWeek: number[] = [];
      if (daysPerWeek === 2) {
        workoutDaysOfWeek.push(1, 4); // Segunda e Quinta
      } else if (daysPerWeek === 3) {
        workoutDaysOfWeek.push(1, 3, 5); // Segunda, Quarta, Sexta
      } else if (daysPerWeek === 4) {
        workoutDaysOfWeek.push(1, 2, 4, 5); // Segunda, Terça, Quinta, Sexta
      } else if (daysPerWeek === 5) {
        workoutDaysOfWeek.push(1, 2, 3, 4, 5); // Segunda a Sexta
      } else if (daysPerWeek === 6) {
        workoutDaysOfWeek.push(1, 2, 3, 4, 5, 6); // Segunda a Sábado
      }

      const activitiesToInsert = [];
      
      // Criar atividades para cada dia de treino no período
      for (let week = 0; week < totalWeeks; week++) {
        for (const dayOfWeek of workoutDaysOfWeek) {
          const activityDate = new Date(today);
          activityDate.setDate(today.getDate() + (week * 7) + (dayOfWeek - today.getDay()));
          
          const dateStr = activityDate.toISOString().split('T')[0];
          
          // Verificar se já existe uma atividade para este dia
          const { data: existingActivity } = await supabase
            .from('calendar_activities')
            .select('*')
            .eq('user_id', userId)
            .eq('activity_date', dateStr)
            .single();

          if (existingActivity) {
            // Se já existe, atualizar para incluir treino
            const newType = existingActivity.activity_type === 'diet' ? 'both' : 'workout';
            await supabase
              .from('calendar_activities')
              .update({
                activity_type: newType,
                notes: existingActivity.notes 
                  ? `${existingActivity.notes}\n\nTreino: Semana ${week + 1} - ${formData.goal === 'weight_loss' ? 'Perda de Peso' : formData.goal === 'muscle_gain' ? 'Ganho de Massa' : formData.goal === 'endurance' ? 'Resistência' : 'Condicionamento Geral'}`
                  : `Treino: Semana ${week + 1} - ${formData.goal === 'weight_loss' ? 'Perda de Peso' : formData.goal === 'muscle_gain' ? 'Ganho de Massa' : formData.goal === 'endurance' ? 'Resistência' : 'Condicionamento Geral'}`
              })
              .eq('id', existingActivity.id);
          } else {
            // Se não existe, adicionar à lista para inserção em lote
            activitiesToInsert.push({
              user_id: userId,
              activity_type: 'workout',
              activity_date: dateStr,
              notes: `Treino: Semana ${week + 1} - ${formData.goal === 'weight_loss' ? 'Perda de Peso' : formData.goal === 'muscle_gain' ? 'Ganho de Massa' : formData.goal === 'endurance' ? 'Resistência' : 'Condicionamento Geral'} (${formData.daysPerWeek} dias/semana)`
            });
          }
        }
      }

      // Inserir todas as novas atividades de uma vez
      if (activitiesToInsert.length > 0) {
        const { error: insertError } = await supabase
          .from('calendar_activities')
          .insert(activitiesToInsert);

        if (insertError) throw insertError;
      }

      setAddedToCalendar(true);
      setTimeout(() => setAddedToCalendar(false), 3000);
    } catch (error) {
      console.error('Erro ao adicionar ao calendário:', error);
      alert('Erro ao adicionar ao calendário. Tente novamente.');
    } finally {
      setAddingToCalendar(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-[#0D0D0D]/95 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <button className="p-2 hover:bg-gray-800 rounded-lg transition-colors">
                <ArrowLeft className="w-6 h-6" />
              </button>
            </Link>
            <h1 className="text-2xl font-bold flex items-center gap-3">
              <Dumbbell className="w-8 h-8 text-[#00FFFF]" />
              Treinos Personalizados
            </h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
          <h2 className="text-2xl font-bold mb-6">Gerar Treino com IA</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">Idade</label>
                <input
                  type="number"
                  required
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                  placeholder="Ex: 25"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Peso (kg)</label>
                <input
                  type="number"
                  required
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                  placeholder="Ex: 70"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Altura (cm)</label>
                <input
                  type="number"
                  required
                  value={formData.height}
                  onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                  placeholder="Ex: 175"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Nível de Condicionamento</label>
                <select
                  value={formData.fitnessLevel}
                  onChange={(e) => setFormData({ ...formData, fitnessLevel: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                >
                  <option value="beginner">Iniciante</option>
                  <option value="intermediate">Intermediário</option>
                  <option value="advanced">Avançado</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Objetivo Principal</label>
                <select
                  value={formData.goal}
                  onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                >
                  <option value="weight_loss">Perda de Peso</option>
                  <option value="muscle_gain">Ganho de Massa</option>
                  <option value="endurance">Resistência</option>
                  <option value="general_fitness">Condicionamento Geral</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Dias por Semana</label>
                <select
                  value={formData.daysPerWeek}
                  onChange={(e) => setFormData({ ...formData, daysPerWeek: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                >
                  <option value="2">2 dias</option>
                  <option value="3">3 dias</option>
                  <option value="4">4 dias</option>
                  <option value="5">5 dias</option>
                  <option value="6">6 dias</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Equipamentos Disponíveis</label>
                <select
                  value={formData.equipment}
                  onChange={(e) => setFormData({ ...formData, equipment: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                >
                  <option value="gym">Academia Completa</option>
                  <option value="home_basic">Casa (Equipamentos Básicos)</option>
                  <option value="bodyweight">Apenas Peso Corporal</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-8 py-4 bg-gradient-to-r from-[#00FFFF] to-[#0099FF] text-black font-bold rounded-xl hover:shadow-lg hover:shadow-[#00FFFF]/50 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Gerando seu treino...
                </>
              ) : (
                "Gerar Treino Personalizado"
              )}
            </button>
          </form>

          {/* Workout Result */}
          {workout && (
            <div className="mt-8 space-y-4">
              <div className="p-6 bg-gray-800/50 rounded-xl border border-[#00FFFF]">
                <h3 className="text-xl font-bold mb-4 text-[#00FFFF]">Seu Treino Personalizado</h3>
                <div className="prose prose-invert max-w-none">
                  <pre className="whitespace-pre-wrap text-gray-300 font-sans">{workout}</pre>
                </div>
              </div>

              {/* Info sobre duração */}
              <div className="p-4 bg-blue-900/30 border border-blue-700 rounded-xl">
                <p className="text-sm text-blue-300">
                  📅 Este plano tem duração de <span className="font-bold">{workoutDuration} semanas</span> com treinos {formData.daysPerWeek}x por semana.
                  Ao adicionar ao calendário, todas as sessões serão agendadas automaticamente!
                </p>
              </div>

              {/* Botão Adicionar ao Calendário */}
              <button
                onClick={handleAddToCalendar}
                disabled={addingToCalendar || addedToCalendar}
                className={`w-full px-6 py-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-3 ${
                  addedToCalendar
                    ? 'bg-green-600 text-white'
                    : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:shadow-lg hover:shadow-purple-500/50 hover:scale-105'
                } disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100`}
              >
                {addingToCalendar ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Adicionando {workoutDuration} semanas ao calendário...
                  </>
                ) : addedToCalendar ? (
                  <>
                    <Check className="w-5 h-5" />
                    {workoutDuration} semanas adicionadas ao calendário!
                  </>
                ) : (
                  <>
                    <Calendar className="w-5 h-5" />
                    Adicionar {workoutDuration} Semanas ao Calendário
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
