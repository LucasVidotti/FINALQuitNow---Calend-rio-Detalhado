'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Users, UserPlus, UserCheck, UserX, Heart, MessageCircle, 
  Trophy, Dumbbell, Apple, TrendingUp, Search, Filter,
  ThumbsUp, Send, X, Check
} from 'lucide-react';
import { supabase, Post, Profile, Friendship } from '@/lib/supabase';

export default function CommunityPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'feed' | 'friends' | 'discover'>('feed');
  const [posts, setPosts] = useState<Post[]>([]);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [friendRequests, setFriendRequests] = useState<Friendship[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [newPost, setNewPost] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const currentUserId = 'user-123'; // Simular ID do usuário

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'feed') {
        await loadFeed();
      } else if (activeTab === 'friends') {
        await loadFriends();
        await loadFriendRequests();
      } else if (activeTab === 'discover') {
        await loadSuggestedUsers();
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadFeed = async () => {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      console.error('Erro ao carregar feed:', error);
      return;
    }

    setPosts(data || []);
  };

  const loadFriends = async () => {
    const { data: friendshipsData, error } = await supabase
      .from('friendships')
      .select('*')
      .eq('status', 'accepted')
      .or(`user_id.eq.${currentUserId},friend_id.eq.${currentUserId}`);

    if (error) {
      console.error('Erro ao carregar amigos:', error);
      return;
    }

    // Buscar perfis dos amigos
    const friendIds = friendshipsData?.map(f => 
      f.user_id === currentUserId ? f.friend_id : f.user_id
    ) || [];

    if (friendIds.length > 0) {
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', friendIds);

      setFriends(profilesData || []);
    }
  };

  const loadFriendRequests = async () => {
    const { data, error } = await supabase
      .from('friendships')
      .select('*')
      .eq('friend_id', currentUserId)
      .eq('status', 'pending');

    if (error) {
      console.error('Erro ao carregar solicitações:', error);
      return;
    }

    setFriendRequests(data || []);
  };

  const loadSuggestedUsers = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .neq('user_id', currentUserId)
      .limit(10);

    if (error) {
      console.error('Erro ao carregar sugestões:', error);
      return;
    }

    setSuggestedUsers(data || []);
  };

  const createPost = async () => {
    if (!newPost.trim()) return;

    try {
      const { error } = await supabase
        .from('posts')
        .insert([{
          user_id: currentUserId,
          content: newPost,
          post_type: 'general',
          likes_count: 0,
        }]);

      if (error) throw error;

      setNewPost('');
      await loadFeed();
    } catch (error) {
      console.error('Erro ao criar post:', error);
      alert('Erro ao criar post. Tente novamente.');
    }
  };

  const sendFriendRequest = async (friendId: string) => {
    try {
      const { error } = await supabase
        .from('friendships')
        .insert([{
          user_id: currentUserId,
          friend_id: friendId,
          status: 'pending',
        }]);

      if (error) throw error;

      alert('Solicitação de amizade enviada!');
      await loadSuggestedUsers();
    } catch (error) {
      console.error('Erro ao enviar solicitação:', error);
      alert('Erro ao enviar solicitação. Tente novamente.');
    }
  };

  const respondFriendRequest = async (requestId: string, accept: boolean) => {
    try {
      const { error } = await supabase
        .from('friendships')
        .update({ 
          status: accept ? 'accepted' : 'rejected',
          updated_at: new Date().toISOString()
        })
        .eq('id', requestId);

      if (error) throw error;

      await loadFriendRequests();
      if (accept) await loadFriends();
    } catch (error) {
      console.error('Erro ao responder solicitação:', error);
      alert('Erro ao responder solicitação. Tente novamente.');
    }
  };

  const likePost = async (postId: string) => {
    try {
      // Verificar se já curtiu
      const { data: existingLike } = await supabase
        .from('post_likes')
        .select('*')
        .eq('post_id', postId)
        .eq('user_id', currentUserId)
        .single();

      if (existingLike) {
        alert('Você já curtiu este post!');
        return;
      }

      // Adicionar curtida
      const { error: likeError } = await supabase
        .from('post_likes')
        .insert([{
          post_id: postId,
          user_id: currentUserId,
        }]);

      if (likeError) throw likeError;

      // Atualizar contador
      const post = posts.find(p => p.id === postId);
      if (post) {
        const { error: updateError } = await supabase
          .from('posts')
          .update({ likes_count: post.likes_count + 1 })
          .eq('id', postId);

        if (updateError) throw updateError;
      }

      await loadFeed();
    } catch (error) {
      console.error('Erro ao curtir post:', error);
    }
  };

  const getPostIcon = (type: string) => {
    switch (type) {
      case 'achievement': return <Trophy className="w-5 h-5 text-yellow-500" />;
      case 'workout': return <Dumbbell className="w-5 h-5 text-blue-500" />;
      case 'diet': return <Apple className="w-5 h-5 text-green-500" />;
      case 'milestone': return <TrendingUp className="w-5 h-5 text-purple-500" />;
      default: return <MessageCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button
              onClick={() => router.push('/')}
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              ← Voltar
            </button>
            <h1 className="text-xl font-bold text-gray-900">Comunidade</h1>
            <div className="w-16" />
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-lg p-2 mb-6 flex gap-2">
          <button
            onClick={() => setActiveTab('feed')}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all ${
              activeTab === 'feed'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <MessageCircle className="w-5 h-5 inline mr-2" />
            Feed
          </button>
          <button
            onClick={() => setActiveTab('friends')}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all ${
              activeTab === 'friends'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Users className="w-5 h-5 inline mr-2" />
            Amigos
            {friendRequests.length > 0 && (
              <span className="ml-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                {friendRequests.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('discover')}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all ${
              activeTab === 'discover'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Search className="w-5 h-5 inline mr-2" />
            Descobrir
          </button>
        </div>

        {/* Conteúdo */}
        {activeTab === 'feed' && (
          <div className="space-y-6">
            {/* Criar novo post */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="font-bold text-gray-900 mb-4">Compartilhe sua jornada</h3>
              <textarea
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="Como está sua jornada hoje?"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                rows={3}
              />
              <button
                onClick={createPost}
                disabled={!newPost.trim()}
                className="mt-4 w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Send className="w-5 h-5" />
                Publicar
              </button>
            </div>

            {/* Feed de posts */}
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mx-auto" />
                <p className="text-gray-600 mt-4">Carregando feed...</p>
              </div>
            ) : posts.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">Nenhum post ainda. Seja o primeiro a compartilhar!</p>
              </div>
            ) : (
              posts.map((post) => (
                <div key={post.id} className="bg-white rounded-2xl shadow-lg p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center text-white font-bold">
                      U
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-gray-900">Usuário</span>
                        {getPostIcon(post.post_type)}
                        <span className="text-sm text-gray-500">
                          {new Date(post.created_at).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-gray-700 mb-4">{post.content}</p>
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => likePost(post.id)}
                          className="flex items-center gap-2 text-gray-600 hover:text-red-500 transition-colors"
                        >
                          <Heart className="w-5 h-5" />
                          <span>{post.likes_count}</span>
                        </button>
                        <button className="flex items-center gap-2 text-gray-600 hover:text-blue-500 transition-colors">
                          <MessageCircle className="w-5 h-5" />
                          <span>Comentar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'friends' && (
          <div className="space-y-6">
            {/* Solicitações pendentes */}
            {friendRequests.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <UserPlus className="w-5 h-5" />
                  Solicitações de Amizade ({friendRequests.length})
                </h3>
                <div className="space-y-3">
                  {friendRequests.map((request) => (
                    <div key={request.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white font-bold">
                          U
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">Usuário</p>
                          <p className="text-sm text-gray-500">Quer ser seu amigo</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => respondFriendRequest(request.id, true)}
                          className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors"
                        >
                          <Check className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => respondFriendRequest(request.id, false)}
                          className="p-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Lista de amigos */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Users className="w-5 h-5" />
                Meus Amigos ({friends.length})
              </h3>
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto" />
                </div>
              ) : friends.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Você ainda não tem amigos. Explore a aba Descobrir!</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {friends.map((friend) => (
                    <div key={friend.id} className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center text-white font-bold">
                        {friend.username?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{friend.full_name || friend.username}</p>
                        <p className="text-sm text-gray-500">@{friend.username}</p>
                      </div>
                      <UserCheck className="w-5 h-5 text-emerald-500" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'discover' && (
          <div className="space-y-6">
            {/* Busca */}
            <div className="bg-white rounded-2xl shadow-lg p-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar usuários..."
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Sugestões de usuários */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <UserPlus className="w-5 h-5" />
                Pessoas que você pode conhecer
              </h3>
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto" />
                </div>
              ) : suggestedUsers.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Nenhum usuário encontrado.</p>
              ) : (
                <div className="space-y-4">
                  {suggestedUsers
                    .filter(user => 
                      !searchQuery || 
                      user.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      user.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map((user) => (
                      <div key={user.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                        <div className="flex items-center gap-3">
                          {user.avatar_url ? (
                            <img
                              src={user.avatar_url}
                              alt={user.username}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white font-bold">
                              {user.username?.[0]?.toUpperCase() || 'U'}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-gray-900">{user.full_name || user.username}</p>
                            <p className="text-sm text-gray-500">@{user.username}</p>
                            {user.bio && (
                              <p className="text-sm text-gray-600 mt-1">{user.bio.substring(0, 60)}...</p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => sendFriendRequest(user.user_id)}
                          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
                        >
                          <UserPlus className="w-4 h-4" />
                          Adicionar
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
