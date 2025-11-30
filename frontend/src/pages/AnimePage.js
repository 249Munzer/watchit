import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import Navbar from '../components/Navbar';
import ContentCard from '../components/ContentCard';
import VideoPlayerModal from '../components/VideoPlayerModal';
import { Skeleton } from '../components/ui/skeleton';
import { Sparkles } from 'lucide-react';

export default function AnimePage() {
  const [anime, setAnime] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnime, setSelectedAnime] = useState(null);
  const [showPlayer, setShowPlayer] = useState(false);

  useEffect(() => {
    fetchAnime();
  }, []);

  const fetchAnime = async () => {
    try {
      const [top, seasonal] = await Promise.all([
        axios.get(`${API}/anime/top`),
        axios.get(`${API}/anime/seasonal`)
      ]);

      const allAnime = [
        ...(top.data.data || []),
        ...(seasonal.data.data || [])
      ];

      const uniqueAnime = Array.from(
        new Map(allAnime.map(a => [a.mal_id, a])).values()
      );

      setAnime(uniqueAnime);
    } catch (error) {
      console.error('Failed to fetch anime:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAnimeClick = (animeItem) => {
    setSelectedAnime({ ...animeItem, type: 'anime' });
    setShowPlayer(true);
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(to bottom, #0a0a0a 0%, #1a0a1a 100%)' }}>
      <Navbar />
      
      <section className="pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-12">
            <Sparkles className="h-10 w-10 text-purple-500" />
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold" style={{ fontFamily: 'Space Grotesk' }}>Anime</h1>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
              {[...Array(18)].map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-xl bg-gray-800" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6" data-testid="anime-grid">
              {anime.map((animeItem) => (
                <ContentCard
                  key={animeItem.mal_id}
                  content={animeItem}
                  type="anime"
                  onClick={() => handleAnimeClick(animeItem)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <VideoPlayerModal
        isOpen={showPlayer}
        onClose={() => setShowPlayer(false)}
        content={selectedAnime}
      />
    </div>
  );
}