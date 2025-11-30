import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, AuthContext } from '../App';
import Navbar from '../components/Navbar';
import ContentCard from '../components/ContentCard';
import VideoPlayerModal from '../components/VideoPlayerModal';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { Play, TrendingUp } from 'lucide-react';

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [trendingSeries, setTrendingSeries] = useState([]);
  const [topAnime, setTopAnime] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedContent, setSelectedContent] = useState(null);
  const [showPlayer, setShowPlayer] = useState(false);

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    try {
      const [movies, series, anime] = await Promise.all([
        axios.get(`${API}/movies/trending`),
        axios.get(`${API}/series/trending`),
        axios.get(`${API}/anime/top`)
      ]);

      setTrendingMovies(movies.data.results?.slice(0, 6) || []);
      setTrendingSeries(series.data.results?.slice(0, 6) || []);
      setTopAnime(anime.data.data?.slice(0, 6) || []);
    } catch (error) {
      console.error('Failed to fetch content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContentClick = (content, type) => {
    setSelectedContent({ ...content, type });
    setShowPlayer(true);
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(to bottom, #0a0a0a 0%, #1a0a1a 100%)' }}>
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6" style={{ fontFamily: 'Space Grotesk' }}>
              <span style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #ff00ff 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Unlimited Entertainment
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-8">
              Stream thousands of movies, series, and anime. All in one place.
            </p>
            <div className="flex gap-4 justify-center">
              <Button 
                data-testid="explore-movies-btn"
                size="lg" 
                className="bg-cyan-500 hover:bg-cyan-600 text-white px-8 py-6 text-lg rounded-full"
                onClick={() => navigate('/movies')}
              >
                <Play className="mr-2 h-5 w-5" />
                Explore Movies
              </Button>
              <Button 
                data-testid="browse-anime-btn"
                size="lg" 
                variant="outline" 
                className="border-2 border-cyan-500 text-cyan-500 hover:bg-cyan-500 hover:text-white px-8 py-6 text-lg rounded-full"
                onClick={() => navigate('/anime')}
              >
                Browse Anime
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Movies */}
      <section className="py-12 px-4 sm:px-6 lg:px-8" data-testid="trending-movies-section">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <TrendingUp className="h-8 w-8 text-cyan-500" />
            <h2 className="text-3xl sm:text-4xl font-bold" style={{ fontFamily: 'Space Grotesk' }}>Trending Movies</h2>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-xl bg-gray-800" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
              {trendingMovies.map((movie) => (
                <ContentCard
                  key={movie.id}
                  content={movie}
                  type="movie"
                  onClick={() => handleContentClick(movie, 'movie')}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trending Series */}
      <section className="py-12 px-4 sm:px-6 lg:px-8" data-testid="trending-series-section">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <TrendingUp className="h-8 w-8 text-pink-500" />
            <h2 className="text-3xl sm:text-4xl font-bold" style={{ fontFamily: 'Space Grotesk' }}>Trending Series</h2>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-xl bg-gray-800" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
              {trendingSeries.map((series) => (
                <ContentCard
                  key={series.id}
                  content={series}
                  type="tv"
                  onClick={() => handleContentClick(series, 'tv')}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Top Anime */}
      <section className="py-12 px-4 sm:px-6 lg:px-8" data-testid="top-anime-section">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <TrendingUp className="h-8 w-8 text-purple-500" />
            <h2 className="text-3xl sm:text-4xl font-bold" style={{ fontFamily: 'Space Grotesk' }}>Top Anime</h2>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-xl bg-gray-800" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
              {topAnime.map((anime) => (
                <ContentCard
                  key={anime.mal_id}
                  content={anime}
                  type="anime"
                  onClick={() => handleContentClick(anime, 'anime')}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-gray-800 mt-16">
        <div className="max-w-7xl mx-auto text-center text-gray-500">
          <p>© 2025 StreamHub. Powered by TMDB & Jikan API</p>
        </div>
      </footer>

      <VideoPlayerModal
        isOpen={showPlayer}
        onClose={() => setShowPlayer(false)}
        content={selectedContent}
      />
    </div>
  );
}