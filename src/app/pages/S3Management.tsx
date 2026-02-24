import React, { useState, useEffect } from 'react';
import { useS3CacheStats, useS3FileList } from '../hooks/useS3';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { 
  Database, 
  HardDrive, 
  Trash2, 
  Archive, 
  RefreshCw, 
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Zap
} from 'lucide-react';
import { projectId, publicAnonKey } from '@/utils/supabase/info';

interface StorageStats {
  fileCount: number;
  totalSize: number;
  averageSize: number;
  oldestFile?: {
    key: string;
    lastModified: Date;
  };
  newestFile?: {
    key: string;
    lastModified: Date;
  };
}

interface Recommendation {
  recommendations: string[];
  stats: Record<string, StorageStats>;
}

export default function S3Management() {
  const { stats: cacheStats, clearCache } = useS3CacheStats();
  const [selectedPrefix, setSelectedPrefix] = useState('course-files/');
  const { files, loading, refresh } = useS3FileList(selectedPrefix);
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [cleaningUp, setCleaningUp] = useState(false);

  const prefixes = [
    { value: 'course-files/', label: 'Course Files', icon: '📚' },
    { value: 'books/', label: 'Books', icon: '📖' },
    { value: 'transcripts/', label: 'Transcripts', icon: '📝' },
    { value: 'mobile-scans/', label: 'Mobile Scans', icon: '📱' },
    { value: 'general/', label: 'General', icon: '📦' },
  ];

  useEffect(() => {
    fetchStorageStats();
    fetchRecommendations();
  }, [selectedPrefix]);

  const fetchStorageStats = async () => {
    setLoadingStats(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/s3/stats/${encodeURIComponent(selectedPrefix)}`,
        {
          headers: { 'Authorization': `Bearer ${publicAnonKey}` }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setStorageStats(data);
      }
    } catch (error) {
      console.error('Failed to fetch storage stats:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/s3/lifecycle/recommendations`,
        {
          headers: { 'Authorization': `Bearer ${publicAnonKey}` }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setRecommendations(data);
      }
    } catch (error) {
      console.error('Failed to fetch recommendations:', error);
    }
  };

  const handleCleanupTemp = async () => {
    if (!confirm('This will delete temporary files older than 24 hours. Continue?')) {
      return;
    }

    setCleaningUp(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/s3/lifecycle/cleanup-temp`,
        {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${publicAnonKey}` }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        alert(`Successfully cleaned up ${data.deleted} temporary files`);
        refresh();
      }
    } catch (error) {
      console.error('Cleanup failed:', error);
      alert('Failed to cleanup temporary files');
    } finally {
      setCleaningUp(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Database className="text-blue-600" size={32} />
              S3 Storage Management
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Monitor and manage your AWS S3 file storage
            </p>
          </div>
          <Button onClick={() => { refresh(); fetchStorageStats(); fetchRecommendations(); }}>
            <RefreshCw className="mr-2" size={16} />
            Refresh All
          </Button>
        </div>

        {/* Cache Statistics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="text-yellow-600" size={20} />
              Frontend Cache Status
            </CardTitle>
            <CardDescription>
              Local cache performance and statistics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Cached</p>
                <p className="text-3xl font-bold">{cacheStats.total}</p>
              </div>
              <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <CheckCircle className="mx-auto mb-2 text-green-600" size={20} />
                <p className="text-sm text-gray-500 dark:text-gray-400">Valid</p>
                <p className="text-3xl font-bold text-green-600">{cacheStats.valid}</p>
              </div>
              <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <Clock className="mx-auto mb-2 text-yellow-600" size={20} />
                <p className="text-sm text-gray-500 dark:text-gray-400">Expiring Soon</p>
                <p className="text-3xl font-bold text-yellow-600">{cacheStats.expiringSoon}</p>
              </div>
              <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <AlertCircle className="mx-auto mb-2 text-red-600" size={20} />
                <p className="text-sm text-gray-500 dark:text-gray-400">Expired</p>
                <p className="text-3xl font-bold text-red-600">{cacheStats.expired}</p>
              </div>
            </div>
            <Button onClick={clearCache} variant="outline" size="sm">
              <Trash2 className="mr-2" size={16} />
              Clear Cache
            </Button>
          </CardContent>
        </Card>

        {/* Storage Statistics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HardDrive className="text-blue-600" size={20} />
              Storage Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={selectedPrefix} onValueChange={setSelectedPrefix}>
              <TabsList className="grid grid-cols-5 mb-6">
                {prefixes.map(prefix => (
                  <TabsTrigger key={prefix.value} value={prefix.value}>
                    <span className="mr-2">{prefix.icon}</span>
                    {prefix.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              {prefixes.map(prefix => (
                <TabsContent key={prefix.value} value={prefix.value}>
                  {loadingStats ? (
                    <div className="text-center py-8">Loading statistics...</div>
                  ) : storageStats ? (
                    <div className="space-y-6">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-sm text-gray-500">File Count</p>
                          <p className="text-2xl font-bold">{storageStats.fileCount}</p>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-sm text-gray-500">Total Size</p>
                          <p className="text-2xl font-bold">{formatBytes(storageStats.totalSize)}</p>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-sm text-gray-500">Average Size</p>
                          <p className="text-2xl font-bold">{formatBytes(storageStats.averageSize)}</p>
                        </div>
                      </div>

                      {storageStats.oldestFile && (
                        <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                          <p className="text-sm font-medium text-orange-800 dark:text-orange-200">
                            Oldest file: {new Date(storageStats.oldestFile.lastModified).toLocaleDateString()}
                          </p>
                        </div>
                      )}

                      {/* File List */}
                      <div>
                        <h3 className="font-semibold mb-3">Recent Files ({files.length})</h3>
                        {loading ? (
                          <p className="text-center py-4 text-gray-500">Loading files...</p>
                        ) : files.length === 0 ? (
                          <p className="text-center py-8 text-gray-500">No files found</p>
                        ) : (
                          <div className="space-y-2 max-h-96 overflow-y-auto">
                            {files.slice(0, 50).map(file => (
                              <div key={file.s3Key} className="flex justify-between items-center p-3 bg-white dark:bg-gray-800 border rounded-lg hover:shadow-md transition-shadow">
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate">{file.originalName}</p>
                                  <p className="text-xs text-gray-500 truncate">{file.s3Key}</p>
                                </div>
                                <div className="text-right ml-4">
                                  <p className="text-sm font-medium">{formatBytes(file.size)}</p>
                                  <p className="text-xs text-gray-500">{formatDate(file.uploadedAt)}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-center py-8 text-gray-500">No data available</p>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Recommendations */}
        {recommendations && recommendations.recommendations.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="text-purple-600" size={20} />
                Optimization Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recommendations.recommendations.map((rec, index) => (
                  <div key={index} className="p-4 bg-purple-50 dark:bg-purple-900/20 border-l-4 border-purple-600 rounded">
                    <p className="text-sm">{rec}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Archive className="text-indigo-600" size={20} />
              Lifecycle Management
            </CardTitle>
            <CardDescription>
              Manage file lifecycle and cleanup operations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div>
                <p className="font-medium">Cleanup Temporary Files</p>
                <p className="text-sm text-gray-500">Remove files older than 24 hours in temp/ folder</p>
              </div>
              <Button 
                onClick={handleCleanupTemp} 
                disabled={cleaningUp}
                variant="destructive"
                size="sm"
              >
                {cleaningUp ? 'Cleaning...' : 'Run Cleanup'}
              </Button>
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-sm text-blue-800 dark:text-blue-200">
                💡 <strong>Tip:</strong> For advanced lifecycle policies (archiving to Glacier, automatic deletion), 
                configure them directly in the AWS S3 Console under Bucket → Management → Lifecycle rules.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}