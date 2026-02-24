import { Card } from '../ui/card';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useMemoryEngine } from '../../context/MemoryEngineContext';
import { useMemo } from 'react';

export function StabilityForecast() {
  const { getAllMemoryStates } = useMemoryEngine();
  
  const forecast = useMemo(() => {
    const states = getAllMemoryStates();
    if (states.length === 0) {
      return { trend: 'neutral', avgStability: 0, prediction: 'No data yet' };
    }

    const avgStability = states.reduce((acc, state) => acc + state.stability, 0) / states.length;
    const recentStates = states.slice(-10);
    const avgRecentStability = recentStates.reduce((acc, state) => acc + state.stability, 0) / recentStates.length;

    let trend: 'up' | 'down' | 'neutral' = 'neutral';
    if (avgRecentStability > avgStability * 1.1) trend = 'up';
    else if (avgRecentStability < avgStability * 0.9) trend = 'down';

    const prediction = trend === 'up' 
      ? 'Your memory is strengthening!' 
      : trend === 'down' 
      ? 'Consider more review sessions' 
      : 'Maintain your current pace';

    return { trend, avgStability: Math.round(avgStability * 100) / 100, prediction };
  }, [getAllMemoryStates]);

  const TrendIcon = forecast.trend === 'up' ? TrendingUp : forecast.trend === 'down' ? TrendingDown : Minus;
  const trendColor = forecast.trend === 'up' ? 'text-green-500' : forecast.trend === 'down' ? 'text-red-500' : 'text-gray-500';

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">Memory Stability</h3>
        <TrendIcon className={`h-4 w-4 ${trendColor}`} />
      </div>
      <div className="space-y-2">
        <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          {forecast.avgStability > 0 ? `${forecast.avgStability.toFixed(1)}` : '—'}
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400">{forecast.prediction}</p>
      </div>
    </Card>
  );
}
