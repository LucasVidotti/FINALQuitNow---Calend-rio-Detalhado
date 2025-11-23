"use client";

import { useState, useEffect } from "react";
import { Trophy, Target, TrendingUp, Award, Users, HeadphonesIcon, Dumbbell, Apple, Menu, X, Calendar as CalendarIcon } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

interface CalendarActivity {
  id: string;
  user_id: string;
  activity_type: 'workout' | 'diet' | 'both';
  activity_date: string;
  notes?: string;
  created_at: string;
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);

  const userId = 'user-123'; // Simular ID do usuário

  // Dados simulados do usuário
  const userData = {
    name: "Usuário",
    level: 12,
    xp: 2450,
    xpToNextLevel: 3000,
    daysSmokeFree: 47,
    cigarettesAvoided: 940,
    moneySaved: 470.00,
    workoutsCompleted: 23,
    dietsFollowed: 15,
  };

  const achievements = [
    // Conquistas iniciais (fáceis)
    { id: 1, name: "Primeiro Passo", description: "Primeiro dia sem fumar", unlocked: true, icon: "🌟" },
    { id: 2, name: "Maço Fantasma", description: "Primeiro maço não fumado (20 cigarros)", unlocked: true, icon: "👻" },
    { id: 3, name: "Centavo Guardado", description: "Primeiros R$100 economizados", unlocked: true, icon: "💵" },
    { id: 4, name: "Atleta Iniciante", description: "Primeiro treino gerado", unlocked: true, icon: "🏃" },
    { id: 5, name: "Chef Saudável", description: "Primeira dieta gerada", unlocked: true, icon: "👨‍🍳" },
    
    // Conquistas intermediárias
    { id: 6, name: "A Nuvem Sem Fumaça", description: "7 dias sem fumar", unlocked: true, icon: "🌤️" },
    { id: 7, name: "Quinzena Vitoriosa", description: "15 dias sem fumar", unlocked: true, icon: "🎯" },
    { id: 8, name: "Guerreiro", description: "30 dias sem fumar", unlocked: true, icon: "⚔️" },
    { id: 9, name: "Pulmões de Aço", description: "50 cigarros evitados", unlocked: true, icon: "💪" },
    { id: 10, name: "Colecionador de Treinos", description: "5 treinos completos", unlocked: true, icon: "📚" },
    { id: 11, name: "Nutrição em Dia", description: "5 dietas cumpridas", unlocked: true, icon: "🥗" },
    
    // Conquistas avançadas
    { id: 12, name: "Economista", description: "R$500 economizados", unlocked: false, icon: "💰" },
    { id: 13, name: "Mestre da Disciplina", description: "60 dias sem fumar", unlocked: false, icon: "🎖️" },
    { id: 14, name: "Centenário Limpo", description: "100 dias sem fumar", unlocked: false, icon: "💎" },
    { id: 15, name: "Treinador do Ano", description: "30 treinos completos", unlocked: false, icon: "🏆" },
    { id: 16, name: "Nutricionista Pro", description: "20 dietas cumpridas", unlocked: false, icon: "🥇" },
    { id: 17, name: "Milionário da Saúde", description: "R$1000 economizados", unlocked: false, icon: "💸" },
    { id: 18, name: "Lenda Viva", description: "365 dias sem fumar", unlocked: false, icon: "👑" },
  ];

  useEffect(() => {
    loadRecentActivities();
  }, []);

  const loadRecentActivities = async () => {
    try {
      // Carregar atividades do calendário dos últimos 7 dias
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data, error } = await supabase
        .from('calendar_activities')
        .select('*')
        .eq('user_id', userId)
        .gte('activity_date', sevenDaysAgo.toISOString().split('T')[0])
        .order('activity_date', { ascending: false })
        .limit(10);

      if (error) throw error;

      // Transformar atividades do calendário em formato de atividades recentes
      const formattedActivities = (data || []).map((activity: CalendarActivity) => {
        const activityDate = new Date(activity.activity_date);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - activityDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        let timeAgo = '';
        if (diffDays === 0) {
          timeAgo = 'Hoje';
        } else if (diffDays === 1) {
          timeAgo = '1 dia atrás';
        } else {
          timeAgo = `${diffDays} dias atrás`;
        }

        let description = '';
        let type = '';
        
        if (activity.activity_type === 'workout') {
          description = 'Treino concluído';
          type = 'workout';
        } else if (activity.activity_type === 'diet') {
          description = 'Dieta seguida';
          type = 'diet';
        } else if (activity.activity_type === 'both') {
          description = 'Treino e dieta concluídos';
          type = 'both';
        }

        if (activity.notes) {
          description += ` - ${activity.notes}`;
        }

        return {
          id: activity.id,
          type,
          description,
          time: timeAgo,
          date: activity.activity_date,
        };
      });

      setRecentActivities(formattedActivities);
    } catch (error) {
      console.error('Erro ao carregar atividades recentes:', error);
      // Fallback para atividades simuladas
      setRecentActivities([
        { id: 1, type: "workout", description: "Treino de peito concluído", time: "2h atrás" },
        { id: 2, type: "diet", description: "Dieta do dia seguida", time: "5h atrás" },
        { id: 3, type: "milestone", description: "45 dias sem fumar!", time: "1 dia atrás" },
      ]);
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'workout':
        return <Dumbbell className="w-5 h-5 text-blue-400" />;
      case 'diet':
        return <Apple className="w-5 h-5 text-green-400" />;
      case 'both':
        return <Trophy className="w-5 h-5 text-purple-400" />;
      default:
        return <Target className="w-5 h-5 text-[#00FFFF]" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white pb-20 md:pb-0">
      {/* Header */}
      <header className="border-b border-gray-800 bg-[#0D0D0D]/95 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Image 
                src="https://k6hrqrxuu8obbfwn.public.blob.vercel-storage.com/temp/a8cf3318-abe9-4ae6-a772-6a13492f8881.png" 
                alt="QuitNow+ Logo" 
                width={40}
                height={40}
                className="w-10 h-10"
              />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-[#00FFFF] to-[#0099FF] bg-clip-text text-transparent">
                QuitNow+
              </h1>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-6">
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`transition-colors ${activeTab === "dashboard" ? "text-[#00FFFF]" : "text-gray-400 hover:text-white"}`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab("profile")}
                className={`transition-colors ${activeTab === "profile" ? "text-[#00FFFF]" : "text-gray-400 hover:text-white"}`}
              >
                Perfil
              </button>
              <button
                onClick={() => setActiveTab("achievements")}
                className={`transition-colors ${activeTab === "achievements" ? "text-[#00FFFF]" : "text-gray-400 hover:text-white"}`}
              >
                Conquistas
              </button>
              <button
                onClick={() => setActiveTab("workouts")}
                className={`transition-colors ${activeTab === "workouts" ? "text-[#00FFFF]" : "text-gray-400 hover:text-white"}`}
              >
                Treinos
              </button>
              <button
                onClick={() => setActiveTab("diets")}
                className={`transition-colors ${activeTab === "diets" ? "text-[#00FFFF]" : "text-gray-400 hover:text-white"}`}
              >
                Dietas
              </button>
              <button
                onClick={() => setActiveTab("community")}
                className={`transition-colors ${activeTab === "community" ? "text-[#00FFFF]" : "text-gray-400 hover:text-white"}`}
              >
                Comunidade
              </button>
              <button
                onClick={() => setActiveTab("support")}
                className={`transition-colors ${activeTab === "support" ? "text-[#00FFFF]" : "text-gray-400 hover:text-white"}`}
              >
                Suporte
              </button>
            </nav>

            {/* Level Badge + Mobile Menu Button */}
            <div className="flex items-center gap-3">
              {/* Level Badge - visible on all screens */}
              <div className="flex items-center gap-2 bg-gradient-to-r from-[#00FFFF]/20 to-[#0099FF]/20 border border-[#00FFFF]/30 rounded-full px-3 py-1.5">
                <Trophy className="w-4 h-4 text-[#00FFFF]" />
                <span className="text-sm font-bold text-[#00FFFF]">Nv. {userData.level}</span>
              </div>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden text-white"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Dropdown Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-4 pb-4 space-y-2 border-t border-gray-800 pt-4">
              <button
                onClick={() => handleTabChange("dashboard")}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  activeTab === "dashboard" ? "bg-[#00FFFF]/10 text-[#00FFFF]" : "text-gray-400 hover:bg-gray-800"
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => handleTabChange("profile")}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  activeTab === "profile" ? "bg-[#00FFFF]/10 text-[#00FFFF]" : "text-gray-400 hover:bg-gray-800"
                }`}
              >
                Perfil
              </button>
              <button
                onClick={() => handleTabChange("achievements")}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  activeTab === "achievements" ? "bg-[#00FFFF]/10 text-[#00FFFF]" : "text-gray-400 hover:bg-gray-800"
                }`}
              >
                Conquistas
              </button>
              <button
                onClick={() => handleTabChange("workouts")}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  activeTab === "workouts" ? "bg-[#00FFFF]/10 text-[#00FFFF]" : "text-gray-400 hover:bg-gray-800"
                }`}
              >
                Treinos
              </button>
              <button
                onClick={() => handleTabChange("diets")}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  activeTab === "diets" ? "bg-[#00FFFF]/10 text-[#00FFFF]" : "text-gray-400 hover:bg-gray-800"
                }`}
              >
                Dietas
              </button>
              <button
                onClick={() => handleTabChange("community")}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  activeTab === "community" ? "bg-[#00FFFF]/10 text-[#00FFFF]" : "text-gray-400 hover:bg-gray-800"
                }`}
              >
                Comunidade
              </button>
              <button
                onClick={() => handleTabChange("support")}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  activeTab === "support" ? "bg-[#00FFFF]/10 text-[#00FFFF]" : "text-gray-400 hover:bg-gray-800"
                }`}
              >
                Suporte
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Dashboard */}
        {activeTab === "dashboard" && (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 border border-gray-700 hover:border-[#00FFFF] transition-all duration-300 hover:shadow-lg hover:shadow-[#00FFFF]/20">
                <div className="flex items-center justify-between mb-4">
                  <Target className="w-8 h-8 text-[#00FFFF]" />
                  <span className="text-3xl font-bold text-[#00FFFF]">{userData.daysSmokeFree}</span>
                </div>
                <h3 className="text-gray-400 text-sm">Dias sem fumar</h3>
              </div>

              <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 border border-gray-700 hover:border-[#00FFFF] transition-all duration-300 hover:shadow-lg hover:shadow-[#00FFFF]/20">
                <div className="flex items-center justify-between mb-4">
                  <TrendingUp className="w-8 h-8 text-[#00FFFF]" />
                  <span className="text-3xl font-bold text-[#00FFFF]">{userData.cigarettesAvoided}</span>
                </div>
                <h3 className="text-gray-400 text-sm">Cigarros evitados</h3>
              </div>

              <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 border border-gray-700 hover:border-[#00FFFF] transition-all duration-300 hover:shadow-lg hover:shadow-[#00FFFF]/20">
                <div className="flex items-center justify-between mb-4">
                  <Award className="w-8 h-8 text-[#00FFFF]" />
                  <span className="text-3xl font-bold text-[#00FFFF]">R$ {userData.moneySaved.toFixed(2)}</span>
                </div>
                <h3 className="text-gray-400 text-sm">Dinheiro economizado</h3>
              </div>

              <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 border border-gray-700 hover:border-[#00FFFF] transition-all duration-300 hover:shadow-lg hover:shadow-[#00FFFF]/20">
                <div className="flex items-center justify-between mb-4">
                  <Trophy className="w-8 h-8 text-[#00FFFF]" />
                  <span className="text-3xl font-bold text-[#00FFFF]">{userData.level}</span>
                </div>
                <h3 className="text-gray-400 text-sm">Nível atual</h3>
              </div>
            </div>

            {/* Progress Section */}
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <Trophy className="w-6 h-6 text-[#00FFFF]" />
                Seu Progresso
              </h2>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-400">Nível {userData.level}</span>
                    <span className="text-[#00FFFF]">{userData.xp} / {userData.xpToNextLevel} XP</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-[#00FFFF] to-[#0099FF] h-full rounded-full transition-all duration-500"
                      style={{ width: `${(userData.xp / userData.xpToNextLevel) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Calendário de Atividades - Link */}
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <CalendarIcon className="w-6 h-6 text-[#00FFFF]" />
                  Calendário de Atividades
                </h2>
                <Link href="/calendar">
                  <button className="px-6 py-2 bg-gradient-to-r from-[#00FFFF] to-[#0099FF] text-black font-bold rounded-lg hover:shadow-lg hover:shadow-[#00FFFF]/50 transition-all">
                    Ver Calendário
                  </button>
                </Link>
              </div>
              <p className="text-gray-400">
                Acompanhe seus treinos e dietas em um calendário visual. Marque os dias em que você completou suas atividades e visualize seu progresso ao longo do tempo.
              </p>
            </div>

            {/* Recent Activities */}
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Atividades Recentes</h2>
                <button
                  onClick={loadRecentActivities}
                  className="text-[#00FFFF] hover:text-[#00CCCC] text-sm transition-colors"
                >
                  Atualizar
                </button>
              </div>
              <div className="space-y-4">
                {recentActivities.length > 0 ? (
                  recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-center gap-4 p-4 bg-gray-800/50 rounded-xl border border-gray-700">
                      {getActivityIcon(activity.type)}
                      <div className="flex-1">
                        <p className="text-white">{activity.description}</p>
                        <p className="text-gray-400 text-sm">{activity.time}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    <CalendarIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Nenhuma atividade registrada ainda.</p>
                    <Link href="/calendar">
                      <button className="mt-4 px-6 py-2 bg-[#00FFFF]/20 text-[#00FFFF] rounded-lg hover:bg-[#00FFFF]/30 transition-colors">
                        Adicionar Atividade
                      </button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Profile */}
        {activeTab === "profile" && (
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
              <div className="flex items-center gap-6 mb-8">
                <div className="w-24 h-24 bg-gradient-to-br from-[#00FFFF] to-[#0099FF] rounded-full flex items-center justify-center text-4xl font-bold">
                  {userData.name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-3xl font-bold mb-2">{userData.name}</h2>
                  <p className="text-gray-400">Nível {userData.level} • {userData.xp} XP</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
                  <Dumbbell className="w-8 h-8 text-[#00FFFF] mb-3" />
                  <p className="text-2xl font-bold mb-1">{userData.workoutsCompleted}</p>
                  <p className="text-gray-400 text-sm">Treinos realizados</p>
                </div>
                <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
                  <Apple className="w-8 h-8 text-[#00FFFF] mb-3" />
                  <p className="text-2xl font-bold mb-1">{userData.dietsFollowed}</p>
                  <p className="text-gray-400 text-sm">Dietas cumpridas</p>
                </div>
                <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
                  <Trophy className="w-8 h-8 text-[#00FFFF] mb-3" />
                  <p className="text-2xl font-bold mb-1">{achievements.filter(a => a.unlocked).length}</p>
                  <p className="text-gray-400 text-sm">Conquistas desbloqueadas</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Achievements */}
        {activeTab === "achievements" && (
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
              <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <Trophy className="w-8 h-8 text-[#00FFFF]" />
                Conquistas
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {achievements.map((achievement) => (
                  <div
                    key={achievement.id}
                    className={`p-6 rounded-xl border transition-all duration-300 ${
                      achievement.unlocked
                        ? "bg-gradient-to-br from-gray-800 to-gray-900 border-[#00FFFF] shadow-lg shadow-[#00FFFF]/20"
                        : "bg-gray-800/30 border-gray-700 opacity-50"
                    }`}
                  >
                    <div className="text-5xl mb-4">{achievement.icon}</div>
                    <h3 className="text-xl font-bold mb-2">{achievement.name}</h3>
                    <p className="text-gray-400 text-sm">{achievement.description}</p>
                    {achievement.unlocked && (
                      <div className="mt-4 inline-block px-3 py-1 bg-[#00FFFF]/20 text-[#00FFFF] rounded-full text-xs font-semibold">
                        Desbloqueada
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Workouts */}
        {activeTab === "workouts" && (
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
              <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <Dumbbell className="w-8 h-8 text-[#00FFFF]" />
                Treinos Personalizados
              </h2>
              <Link href="/workouts">
                <button className="w-full md:w-auto px-8 py-4 bg-gradient-to-r from-[#00FFFF] to-[#0099FF] text-black font-bold rounded-xl hover:shadow-lg hover:shadow-[#00FFFF]/50 transition-all duration-300 hover:scale-105">
                  Gerar Novo Treino com IA
                </button>
              </Link>
              <p className="text-gray-400 mt-4">
                Crie treinos personalizados com base no seu perfil e objetivos usando inteligência artificial.
              </p>
            </div>
          </div>
        )}

        {/* Diets */}
        {activeTab === "diets" && (
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
              <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <Apple className="w-8 h-8 text-[#00FFFF]" />
                Dietas Personalizadas
              </h2>
              <Link href="/diets">
                <button className="w-full md:w-auto px-8 py-4 bg-gradient-to-r from-[#00FFFF] to-[#0099FF] text-black font-bold rounded-xl hover:shadow-lg hover:shadow-[#00FFFF]/50 transition-all duration-300 hover:scale-105">
                  Gerar Nova Dieta com IA
                </button>
              </Link>
              <p className="text-gray-400 mt-4">
                Receba planos alimentares personalizados com base nas suas necessidades e preferências.
              </p>
            </div>
          </div>
        )}

        {/* Community */}
        {activeTab === "community" && (
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
              <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <Users className="w-8 h-8 text-[#00FFFF]" />
                Comunidade
              </h2>
              <p className="text-gray-400 mb-6">
                Conecte-se com outras pessoas que também estão na jornada de parar de fumar. Compartilhe experiências, dicas e motivação!
              </p>
              <div className="space-y-4">
                <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700">
                  <div className="flex items-center gap-4 mb-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-[#00FFFF] to-[#0099FF] rounded-full flex items-center justify-center font-bold">
                      M
                    </div>
                    <div>
                      <p className="font-bold">Maria Silva</p>
                      <p className="text-gray-400 text-sm">Há 2 horas</p>
                    </div>
                  </div>
                  <p className="text-gray-300">
                    Completei 30 dias sem fumar hoje! Não foi fácil, mas com o apoio da comunidade consegui. Obrigada a todos! 🎉
                  </p>
                </div>

                <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700">
                  <div className="flex items-center gap-4 mb-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-[#00FFFF] to-[#0099FF] rounded-full flex items-center justify-center font-bold">
                      J
                    </div>
                    <div>
                      <p className="font-bold">João Santos</p>
                      <p className="text-gray-400 text-sm">Há 5 horas</p>
                    </div>
                  </div>
                  <p className="text-gray-300">
                    Alguém tem dicas para lidar com a ansiedade nos primeiros dias? Estou no dia 3 e está difícil...
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Support */}
        {activeTab === "support" && (
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 border border-gray-700">
              <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <HeadphonesIcon className="w-8 h-8 text-[#00FFFF]" />
                Suporte
              </h2>
              <p className="text-gray-400 mb-6">
                Precisa de ajuda? Entre em contato com nossa equipe de suporte. Estamos aqui para ajudar você!
              </p>
              <div className="space-y-4">
                <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700">
                  <h3 className="text-xl font-bold mb-2">Email</h3>
                  <p className="text-[#00FFFF]">suporte@quitnow.app</p>
                </div>
                <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700">
                  <h3 className="text-xl font-bold mb-2">FAQ</h3>
                  <p className="text-gray-400">Confira as perguntas mais frequentes em nossa central de ajuda.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0D0D0D] border-t border-gray-800 px-2 py-3 safe-area-bottom">
        <div className="flex justify-around items-center">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg transition-colors ${
              activeTab === "dashboard" ? "text-[#00FFFF]" : "text-gray-400"
            }`}
          >
            <Target className="w-5 h-5" />
            <span className="text-xs">Dashboard</span>
          </button>
          <button
            onClick={() => setActiveTab("profile")}
            className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg transition-colors ${
              activeTab === "profile" ? "text-[#00FFFF]" : "text-gray-400"
            }`}
          >
            <Users className="w-5 h-5" />
            <span className="text-xs">Perfil</span>
          </button>
          <button
            onClick={() => setActiveTab("achievements")}
            className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg transition-colors ${
              activeTab === "achievements" ? "text-[#00FFFF]" : "text-gray-400"
            }`}
          >
            <Trophy className="w-5 h-5" />
            <span className="text-xs">Conquistas</span>
          </button>
          <button
            onClick={() => setActiveTab("workouts")}
            className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg transition-colors ${
              activeTab === "workouts" ? "text-[#00FFFF]" : "text-gray-400"
            }`}
          >
            <Dumbbell className="w-5 h-5" />
            <span className="text-xs">Treinos</span>
          </button>
          <button
            onClick={() => setActiveTab("diets")}
            className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg transition-colors ${
              activeTab === "diets" ? "text-[#00FFFF]" : "text-gray-400"
            }`}
          >
            <Apple className="w-5 h-5" />
            <span className="text-xs">Dietas</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
