import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import Navbar from '../components/Navbar';
import ContentCard from '../components/ContentCard';
import VideoPlayerModal from '../components/VideoPlayerModal';
import { Skeleton } from '../components/ui/skeleton';
import { Film } from 'lucide-react';

export default function MoviesPage() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showPlayer, setShowPlayer] = useState(false);

  useEffect(() => {
    fetchMovies();
  }, []);

  const fetchMovies = async () => {
    try {
      const [trending, popular] = await Promise.all([
        axios.get(`${API}/movies/trending`),
        axios.get(`${API}/movies/popular`)
      ]);

      const allMovies = [
        ...(trending.data.results || []),
        ...(popular.data.results || [])
      ];

      // Remove duplicates
      const uniqueMovies = Array.from(
        new Map(allMovies.map(movie => [movie.id, movie])).values()
      );

      setMovies(uniqueMovies);
    } catch (error) {
      console.error('Failed to fetch movies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMovieClick = (movie) => {
    setSelectedMovie({ ...movie, type: 'movie' });
    setShowPlayer(true);
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(to bottom, #0a0a0a 0%, #0a1a1a 100%)' }}>
      <Navbar />
      
      <section className="pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-12">
            <Film className="h-10 w-10 text-cyan-500" />
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold" style={{ fontFamily: 'Space Grotesk' }}>Movies</h1>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
              {[...Array(18)].map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-xl bg-gray-800" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6" data-testid="movies-grid">
              {movies.map((movie) => (
                <ContentCard
                  key={movie.id}
                  content={movie}
                  type="movie"
                  onClick={() => handleMovieClick(movie)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <VideoPlayerModal
        isOpen={showPlayer}
        onClose={() => setShowPlayer(false)}
        content={selectedMovie}
      />
    </div>
  );
}