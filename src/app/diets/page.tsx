"use client";

import { useState, useEffect } from "react";
import { Apple, ArrowLeft, Loader2, Calendar, Check, History, Share2, Trash2, Eye } from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

interface DietHistoryItem {
  id: string;
  title: string;
  content: string;
  duration_weeks: number;
  goal: string;
  meals_per_day: string;
  activity_level: string;
  created_at: string;
  is_shared: boolean;
}

export default function DietsPage() {
  const [loading, setLoading] = useState(false);
  const [diet, setDiet] = useState<string | null>(null);
  const [dietDuration, setDietDuration] = useState<number>(4);
  const [addingToCalendar, setAddingToCalendar] = useState(false);
  const [addedToCalendar, setAddedToCalendar] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<DietHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<DietHistoryItem | null>(null);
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

  useEffect(() => {
    if (showHistory) {
      loadHistory();
    }
  }, [showHistory]);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from('diet_history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const saveToHistory = async (dietContent: string, duration: number) => {
    try {
      const goalLabels: Record<string, string> = {
        weight_loss: 'Perda de Peso',
        muscle_gain: 'Ganho de Massa',
        maintenance: 'Manutenção',
        health: 'Saúde Geral'
      };

      const title = `Dieta ${goalLabels[formData.goal]} - ${new Date().toLocaleDateString('pt-BR')}`;

      const { error } = await supabase
        .from('diet_history')
        .insert({
          user_id: userId,
          title,
          content: dietContent,
          duration_weeks: duration,
          goal: formData.goal,
          meals_per_day: formData.mealsPerDay,
          activity_level: formData.activityLevel
        });

      if (error) throw error;
    } catch (error) {
      console.error('Erro ao salvar no histórico:', error);
    }
  };

  const deleteHistoryItem = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta dieta do histórico?')) return;

    try {
      const { error } = await supabase
        .from('diet_history')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadHistory();
    } catch (error) {
      console.error('Erro ao excluir:', error);
      alert('Erro ao excluir dieta');
    }
  };

  const toggleShare = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('diet_history')
        .update({ is_shared: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      loadHistory();
      alert(!currentStatus ? 'Dieta compartilhada com a comunidade!' : 'Compartilhamento removido');
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
      alert('Erro ao compartilhar dieta');
    }
  };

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
        // Salvar automaticamente no histórico
        await saveToHistory(data.diet, data.duration || 4);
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

  const goalLabels: Record<string, string> = {
    weight_loss: 'Perda de Peso',
    muscle_gain: 'Ganho de Massa',
    maintenance: 'Manutenção',
    health: 'Saúde Geral'
  };

  const activityLabels: Record<string, string> = {
    sedentary: 'Sedentário',
    light: 'Levemente Ativo',
    moderate: 'Moderadamente Ativo',
    very_active: 'Muito Ativo',
    extra_active: 'Extremamente Ativo'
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

          {/* Botão Ver Histórico */}
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="w-full mt-4 px-6 py-3 bg-gray-800 hover:bg-gray-700 text-white font-medium rounded-xl transition-all duration-300 flex items-center justify-center gap-3 border border-gray-700"
          >
            <History className="w-5 h-5" />
            {showHistory ? 'Ocultar Histórico' : 'Ver Histórico de Dietas'}
          </button>

          {/* Histórico */}
          {showHistory && (
            <div className="mt-6 p-6 bg-gray-800/50 rounded-xl border border-gray-700">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <History className="w-6 h-6 text-[#00FFFF]" />
                Minhas Dietas Salvas
              </h3>

              {loadingHistory ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-[#00FFFF]" />
                </div>
              ) : history.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-8">
                  Nenhuma dieta salva ainda. Gere sua primeira dieta!
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 bg-gray-900/50 rounded-lg border border-gray-700 hover:border-[#00FFFF] transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="font-semibold text-sm line-clamp-2">{item.title}</h4>
                        <button
                          onClick={() => setSelectedHistoryItem(item)}
                          className="p-1 hover:bg-gray-700 rounded transition-colors flex-shrink-0"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-3">
                        <span className="text-xs px-2 py-1 bg-blue-900/50 text-blue-300 rounded">
                          {goalLabels[item.goal]}
                        </span>
                        <span className="text-xs px-2 py-1 bg-purple-900/50 text-purple-300 rounded">
                          {item.meals_per_day} refeições/dia
                        </span>
                        <span className="text-xs px-2 py-1 bg-green-900/50 text-green-300 rounded">
                          {item.duration_weeks} semanas
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleShare(item.id, item.is_shared)}
                          className={`flex-1 px-3 py-2 rounded text-xs font-medium transition-colors ${
                            item.is_shared
                              ? 'bg-green-600 hover:bg-green-700 text-white'
                              : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                          }`}
                        >
                          <Share2 className="w-3 h-3 inline mr-1" />
                          {item.is_shared ? 'Compartilhado' : 'Compartilhar'}
                        </button>
                        <button
                          onClick={() => deleteHistoryItem(item.id)}
                          className="p-2 bg-red-900/50 hover:bg-red-900 text-red-300 rounded transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(item.created_at).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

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

        {/* Modal de Visualização */}
        {selectedHistoryItem && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setSelectedHistoryItem(null)}>
            <div className="bg-gray-900 rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-gray-700" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-[#00FFFF] mb-2">{selectedHistoryItem.title}</h3>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-sm px-3 py-1 bg-blue-900/50 text-blue-300 rounded-full">
                      {goalLabels[selectedHistoryItem.goal]}
                    </span>
                    <span className="text-sm px-3 py-1 bg-purple-900/50 text-purple-300 rounded-full">
                      {activityLabels[selectedHistoryItem.activity_level]}
                    </span>
                    <span className="text-sm px-3 py-1 bg-green-900/50 text-green-300 rounded-full">
                      {selectedHistoryItem.meals_per_day} refeições/dia
                    </span>
                    <span className="text-sm px-3 py-1 bg-orange-900/50 text-orange-300 rounded-full">
                      {selectedHistoryItem.duration_weeks} semanas
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedHistoryItem(null)}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
              </div>
              <div className="prose prose-invert max-w-none">
                <pre className="whitespace-pre-wrap text-gray-300 font-sans bg-gray-800/50 p-6 rounded-xl">
                  {selectedHistoryItem.content}
                </pre>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
