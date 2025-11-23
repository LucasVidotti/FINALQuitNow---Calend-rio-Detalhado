'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, MapPin, Calendar, Edit2, Save, X, Trophy, Flame, Heart, Dumbbell } from 'lucide-react';
import { supabase, Profile } from '@/lib/supabase';

export default function ProfilePage() {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Dados do perfil
  const [profile, setProfile] = useState<Profile | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    full_name: '',
    bio: '',
    location: '',
    quit_date: '',
  });

  // Dados de gamificação (mock - você pode integrar com seu sistema real)
  const [stats] = useState({
    level: 12,
    xp: 2450,
    maxXp: 3000,
    achievements: 18,
    daysSmokeFree: 45,
    moneySaved: 1350,
    cigarettesAvoided: 900,
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      // Simular ID do usuário (você deve pegar do sistema de autenticação real)
      const userId = 'user-123';
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao carregar perfil:', error);
        return;
      }

      if (data) {
        setProfile(data);
        setFormData({
          username: data.username || '',
          full_name: data.full_name || '',
          bio: data.bio || '',
          location: data.location || '',
          quit_date: data.quit_date || '',
        });
      }
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;

      setUploading(true);
      const userId = 'user-123';
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      // Atualizar perfil com nova URL do avatar
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
        .eq('user_id', userId);

      if (updateError) throw updateError;

      await loadProfile();
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      alert('Erro ao fazer upload da foto. Tente novamente.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      const userId = 'user-123';

      if (!profile) {
        // Criar novo perfil
        const { error } = await supabase
          .from('profiles')
          .insert([{
            user_id: userId,
            username: formData.username,
            full_name: formData.full_name,
            bio: formData.bio,
            location: formData.location,
            quit_date: formData.quit_date,
          }]);

        if (error) throw error;
      } else {
        // Atualizar perfil existente
        const { error } = await supabase
          .from('profiles')
          .update({
            username: formData.username,
            full_name: formData.full_name,
            bio: formData.bio,
            location: formData.location,
            quit_date: formData.quit_date,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId);

        if (error) throw error;
      }

      await loadProfile();
      setIsEditing(false);
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      alert('Erro ao salvar perfil. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50">
      {/* Header com navegação */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button
              onClick={() => router.push('/')}
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              ← Voltar
            </button>
            <h1 className="text-xl font-bold text-gray-900">Meu Perfil</h1>
            <div className="w-16" />
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Card do Perfil */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden mb-6">
          {/* Banner com gradiente */}
          <div className="h-32 bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500" />
          
          {/* Informações do perfil */}
          <div className="px-6 pb-6">
            {/* Avatar */}
            <div className="relative -mt-16 mb-4">
              <div className="relative inline-block">
                <div className="w-32 h-32 rounded-full border-4 border-white bg-gray-200 overflow-hidden shadow-lg">
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-400 to-blue-500 text-white text-4xl font-bold">
                      {formData.username?.[0]?.toUpperCase() || '?'}
                    </div>
                  )}
                </div>
                
                {/* Botão de upload */}
                <label className="absolute bottom-0 right-0 bg-emerald-500 hover:bg-emerald-600 text-white p-2 rounded-full cursor-pointer shadow-lg transition-colors">
                  <Camera className="w-5 h-5" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              </div>

              {/* Badge de nível */}
              <div className="absolute top-0 right-0 bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-4 py-2 rounded-full font-bold shadow-lg">
                <span className="text-sm">Nível</span>
                <span className="text-2xl ml-2">{stats.level}</span>
              </div>
            </div>

            {/* Informações principais */}
            <div className="space-y-4">
              {isEditing ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nome de usuário
                    </label>
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      placeholder="seu_usuario"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nome completo
                    </label>
                    <input
                      type="text"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      placeholder="Seu Nome Completo"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Bio
                    </label>
                    <textarea
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      placeholder="Conte um pouco sobre você..."
                      rows={3}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Localização
                    </label>
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      placeholder="Cidade, Estado"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Data que parou de fumar
                    </label>
                    <input
                      type="date"
                      value={formData.quit_date}
                      onChange={(e) => setFormData({ ...formData, quit_date: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={handleSave}
                      disabled={loading}
                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-xl font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <Save className="w-5 h-5" />
                      {loading ? 'Salvando...' : 'Salvar'}
                    </button>
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        if (profile) {
                          setFormData({
                            username: profile.username || '',
                            full_name: profile.full_name || '',
                            bio: profile.bio || '',
                            location: profile.location || '',
                            quit_date: profile.quit_date || '',
                          });
                        }
                      }}
                      className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                    >
                      <X className="w-5 h-5" />
                      Cancelar
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      {formData.full_name || formData.username || 'Usuário'}
                    </h2>
                    {formData.username && (
                      <p className="text-gray-500">@{formData.username}</p>
                    )}
                  </div>

                  {formData.bio && (
                    <p className="text-gray-700">{formData.bio}</p>
                  )}

                  <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                    {formData.location && (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {formData.location}
                      </div>
                    )}
                    {formData.quit_date && (
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        Parou em {new Date(formData.quit_date).toLocaleDateString('pt-BR')}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => setIsEditing(true)}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <Edit2 className="w-5 h-5" />
                    Editar Perfil
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl p-4 shadow-lg">
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              <span className="text-sm text-gray-600">Conquistas</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.achievements}</p>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-lg">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="w-5 h-5 text-orange-500" />
              <span className="text-sm text-gray-600">Dias Livre</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.daysSmokeFree}</p>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-lg">
            <div className="flex items-center gap-2 mb-2">
              <Heart className="w-5 h-5 text-red-500" />
              <span className="text-sm text-gray-600">Economizado</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">R$ {stats.moneySaved}</p>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-lg">
            <div className="flex items-center gap-2 mb-2">
              <Dumbbell className="w-5 h-5 text-blue-500" />
              <span className="text-sm text-gray-600">Cigarros Evitados</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.cigarettesAvoided}</p>
          </div>
        </div>

        {/* Barra de XP */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Progresso do Nível</span>
            <span className="text-sm font-bold text-emerald-600">
              {stats.xp} / {stats.maxXp} XP
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 rounded-full transition-all duration-500"
              style={{ width: `${(stats.xp / stats.maxXp) * 100}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">
            Faltam {stats.maxXp - stats.xp} XP para o próximo nível!
          </p>
        </div>
      </div>
    </div>
  );
}
