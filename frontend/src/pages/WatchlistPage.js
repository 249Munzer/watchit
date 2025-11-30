import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, AuthContext } from '../App';
import Navbar from '../components/Navbar';
import ContentCard from '../components/ContentCard';
import VideoPlayerModal from '../components/VideoPlayerModal';
import { Button } from '../components/ui/button';
import { Bookmark } from 'lucide-react';
import { toast } from 'sonner';

export default function WatchlistPage() {
  const navigate = useNavigate();
  const { user, openAuthModal } = useContext(AuthContext);
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedContent, setSelectedContent] = useState(null);
  const [showPlayer, setShowPlayer] = useState(false);

  useEffect(() => {
    if (user) {
      fetchWatchlist();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchWatchlist = async () => {
    try {
      const response = await axios.get(`${API}/watchlist`);
      setWatchlist(response.data);
    } catch (error) {
      console.error('Failed to fetch watchlist:', error);
      toast.error('Failed to load watchlist');
    } finally {
      setLoading(false);
    }
  };

  const handleContentClick = (item) => {
    setSelectedContent({
      ...item,
      id: item.content_id,
      poster_path: item.poster_path,
      title: item.title,
      name: item.title,
      type: item.content_type
    });
    setShowPlayer(true);
  };

  if (!user) {
    return (
      <div className="min-h-screen" style={{ background: 'linear-gradient(to bottom, #0a0a0a 0%, #1a0a1a 100%)' }}>
        <Navbar />
        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="text-center">
            <Bookmark className="h-20 w-20 text-gray-600 mx-auto mb-6" />
            <h2 className="text-3xl font-bold mb-4" style={{ fontFamily: 'Space Grotesk' }}>Sign in to view your watchlist</h2>
            <p className="text-gray-400 mb-8">Save your favorite content and access it anytime</p>
            <Button 
              data-testid="signin-watchlist-btn"
              onClick={() => openAuthModal('login')}
              className="bg-cyan-500 hover:bg-cyan-600 px-8 py-6 text-lg rounded-full"
            >
              Sign In
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(to bottom, #0a0a0a 0%, #1a0a1a 100%)' }}>
      <Navbar />
      
      <section className="pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-12">
            <Bookmark className="h-10 w-10 text-cyan-500" />
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold" style={{ fontFamily: 'Space Grotesk' }}>My Watchlist</h1>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-400">Loading...</p>
            </div>
          ) : watchlist.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-xl text-gray-400 mb-8">Your watchlist is empty</p>
              <Button 
                data-testid="browse-content-btn"
                onClick={() => navigate('/')}
                className="bg-cyan-500 hover:bg-cyan-600 px-8 py-6 text-lg rounded-full"
              >
                Browse Content
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6" data-testid="watchlist-grid">
              {watchlist.map((item) => (
                <ContentCard
                  key={item.id}
                  content={{
                    id: item.content_id,
                    poster_path: item.poster_path,
                    title: item.title,
                    name: item.title
                  }}
                  type={item.content_type}
                  onClick={() => handleContentClick(item)}
                  showRemove={true}
                  onRemove={() => fetchWatchlist()}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <VideoPlayerModal
        isOpen={showPlayer}
        onClose={() => setShowPlayer(false)}
        content={selectedContent}
      />
    </div>
  );
}