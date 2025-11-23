"use client";

import { useState } from "react";
import { Apple, ArrowLeft, Loader2, Calendar, Check } from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function DietsPage() {
  const [loading, setLoading] = useState(false);
  const [diet, setDiet] = useState<string | null>(null);
  const [dietDuration, setDietDuration] = useState<number>(4);
  const [addingToCalendar, setAddingToCalendar] = useState(false);
  const [addedToCalendar, setAddedToCalendar] = useState(false);
  const [formData, setFormData] = useState({
    age: "",
    weight: "",
    height: "",
    activityLevel: "moderate",
    goal: "weight_loss",
    restrictions: "",
    mealsPerDay: "3",
  });

  const userId = 'user-123'; // Simular ID do usuário

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setDiet(null);
    setAddedToCalendar(false);

    try {
      const response = await fetch("/api/generate-diet", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      
      if (data.diet) {
        setDiet(data.diet);
        setDietDuration(data.duration || 4);
      } else {
        alert("Erro ao gerar dieta. Tente novamente.");
      }
    } catch (error) {
      console.error("Erro:", error);
      alert("Erro ao gerar dieta. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCalendar = async () => {
    setAddingToCalendar(true);
    
    try {
      const today = new Date();
      const totalWeeks = dietDuration;
      const totalDays = totalWeeks * 7;
      
      const activitiesToInsert = [];
      
      // Criar atividades para todos os dias do período (dieta é diária)
      for (let day = 0; day < totalDays; day++) {
        const activityDate = new Date(today);
        activityDate.setDate(today.getDate() + day);
        
        const dateStr = activityDate.toISOString().split('T')[0];
        const weekNumber = Math.floor(day / 7) + 1;
        
        // Verificar se já existe uma atividade para este dia
        const { data: existingActivity } = await supabase
          .from('calendar_activities')
          .select('*')
          .eq('user_id', userId)
          .eq('activity_date', dateStr)
          .single();

        if (existingActivity) {
          // Se já existe, atualizar para incluir dieta
          const newType = existingActivity.activity_type === 'workout' ? 'both' : 'diet';
          await supabase
            .from('calendar_activities')
            .update({
              activity_type: newType,
              notes: existingActivity.notes 
                ? `${existingActivity.notes}\n\nDieta: Semana ${weekNumber} - ${formData.goal === 'weight_loss' ? 'Perda de Peso' : formData.goal === 'muscle_gain' ? 'Ganho de Massa' : formData.goal === 'maintenance' ? 'Manutenção' : 'Saúde Geral'}`
                : `Dieta: Semana ${weekNumber} - ${formData.goal === 'weight_loss' ? 'Perda de Peso' : formData.goal === 'muscle_gain' ? 'Ganho de Massa' : formData.goal === 'maintenance' ? 'Manutenção' : 'Saúde Geral'}`
            })
            .eq('id', existingActivity.id);
        } else {
          // Se não existe, adicionar à lista para inserção em lote
          activitiesToInsert.push({
            user_id: userId,
            activity_type: 'diet',
            activity_date: dateStr,
            notes: `Dieta: Semana ${weekNumber} - ${formData.goal === 'weight_loss' ? 'Perda de Peso' : formData.goal === 'muscle_gain' ? 'Ganho de Massa' : formData.goal === 'maintenance' ? 'Manutenção' : 'Saúde Geral'} (${formData.mealsPerDay} refeições/dia)`
          });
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
              <Apple className="w-8 h-8 text-[#00FFFF]" />
              Dietas Personalizadas
            </h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
          <h2 className="text-2xl font-bold mb-6">Gerar Dieta com IA</h2>
          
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
                <label className="block text-sm font-medium mb-2">Nível de Atividade</label>
                <select
                  value={formData.activityLevel}
                  onChange={(e) => setFormData({ ...formData, activityLevel: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                >
                  <option value="sedentary">Sedentário</option>
                  <option value="light">Levemente Ativo</option>
                  <option value="moderate">Moderadamente Ativo</option>
                  <option value="very_active">Muito Ativo</option>
                  <option value="extra_active">Extremamente Ativo</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Objetivo</label>
                <select
                  value={formData.goal}
                  onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                >
                  <option value="weight_loss">Perda de Peso</option>
                  <option value="muscle_gain">Ganho de Massa</option>
                  <option value="maintenance">Manutenção</option>
                  <option value="health">Saúde Geral</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Refeições por Dia</label>
                <select
                  value={formData.mealsPerDay}
                  onChange={(e) => setFormData({ ...formData, mealsPerDay: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                >
                  <option value="3">3 refeições</option>
                  <option value="4">4 refeições</option>
                  <option value="5">5 refeições</option>
                  <option value="6">6 refeições</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Restrições Alimentares</label>
                <input
                  type="text"
                  value={formData.restrictions}
                  onChange={(e) => setFormData({ ...formData, restrictions: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl focus:border-[#00FFFF] focus:outline-none transition-colors"
                  placeholder="Ex: vegetariano, intolerância à lactose, alergia a frutos do mar..."
                />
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
                  Gerando sua dieta...
                </>
              ) : (
                "Gerar Dieta Personalizada"
              )}
            </button>
          </form>

          {/* Diet Result */}
          {diet && (
            <div className="mt-8 space-y-4">
              <div className="p-6 bg-gray-800/50 rounded-xl border border-[#00FFFF]">
                <h3 className="text-xl font-bold mb-4 text-[#00FFFF]">Sua Dieta Personalizada</h3>
                <div className="prose prose-invert max-w-none">
                  <pre className="whitespace-pre-wrap text-gray-300 font-sans">{diet}</pre>
                </div>
              </div>

              {/* Info sobre duração */}
              <div className="p-4 bg-green-900/30 border border-green-700 rounded-xl">
                <p className="text-sm text-green-300">
                  📅 Este plano tem duração de <span className="font-bold">{dietDuration} semanas</span> com acompanhamento diário.
                  Ao adicionar ao calendário, todos os dias serão marcados automaticamente!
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
                    Adicionando {dietDuration} semanas ao calendário...
                  </>
                ) : addedToCalendar ? (
                  <>
                    <Check className="w-5 h-5" />
                    {dietDuration} semanas adicionadas ao calendário!
                  </>
                ) : (
                  <>
                    <Calendar className="w-5 h-5" />
                    Adicionar {dietDuration} Semanas ao Calendário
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
