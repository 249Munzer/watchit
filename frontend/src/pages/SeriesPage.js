import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import Navbar from '../components/Navbar';
import ContentCard from '../components/ContentCard';
import VideoPlayerModal from '../components/VideoPlayerModal';
import { Skeleton } from '../components/ui/skeleton';
import { Tv } from 'lucide-react';

export default function SeriesPage() {
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeries, setSelectedSeries] = useState(null);
  const [showPlayer, setShowPlayer] = useState(false);

  useEffect(() => {
    fetchSeries();
  }, []);

  const fetchSeries = async () => {
    try {
      const [trending, popular] = await Promise.all([
        axios.get(`${API}/series/trending`),
        axios.get(`${API}/series/popular`)
      ]);

      const allSeries = [
        ...(trending.data.results || []),
        ...(popular.data.results || [])
      ];

      const uniqueSeries = Array.from(
        new Map(allSeries.map(s => [s.id, s])).values()
      );

      setSeries(uniqueSeries);
    } catch (error) {
      console.error('Failed to fetch series:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSeriesClick = (seriesItem) => {
    setSelectedSeries({ ...seriesItem, type: 'tv' });
    setShowPlayer(true);
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(to bottom, #0a0a0a 0%, #1a0a1a 100%)' }}>
      <Navbar />
      
      <section className="pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-12">
            <Tv className="h-10 w-10 text-pink-500" />
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold" style={{ fontFamily: 'Space Grotesk' }}>Series</h1>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
              {[...Array(18)].map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-xl bg-gray-800" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6" data-testid="series-grid">
              {series.map((seriesItem) => (
                <ContentCard
                  key={seriesItem.id}
                  content={seriesItem}
                  type="tv"
                  onClick={() => handleSeriesClick(seriesItem)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <VideoPlayerModal
        isOpen={showPlayer}
        onClose={() => setShowPlayer(false)}
        content={selectedSeries}
      />
    </div>
  );
}