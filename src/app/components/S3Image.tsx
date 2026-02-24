/**
 * S3Image Component - Automatically handles S3 URLs with refresh
 * 
 * Usage:
 *   <S3Image s3Key="course-files/abc123_image.jpg" alt="Course image" />
 * 
 * Features:
 * - Automatic URL refresh on expiration
 * - Loading states
 * - Error handling with fallback
 * - Lazy loading support
 */

import React, { useState } from 'react';
import { useS3FileUrl } from '../hooks/useS3';
import { LoaderCircle, ImageOff } from 'lucide-react';

interface S3ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  s3Key: string | null | undefined;
  alt: string;
  fallback?: React.ReactNode;
  loadingComponent?: React.ReactNode;
  className?: string;
}

export function S3Image({ 
  s3Key, 
  alt, 
  fallback, 
  loadingComponent,
  className = '',
  ...imgProps 
}: S3ImageProps) {
  const { url, loading, error, refresh } = useS3FileUrl(s3Key);
  const [imgError, setImgError] = useState(false);

  // Handle image load error (expired URL)
  const handleImageError = () => {
    if (!imgError) {
      setImgError(true);
      // Try refreshing the URL once
      refresh();
    }
  };

  // Reset error state when URL changes
  React.useEffect(() => {
    setImgError(false);
  }, [url]);

  if (loading) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 dark:bg-gray-800 ${className}`}>
        {loadingComponent || (
          <LoaderCircle className="animate-spin text-gray-400" size={24} />
        )}
      </div>
    );
  }

  if (error || !url || (imgError && !loading)) {
    return (
      <div className={`flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-400 ${className}`}>
        {fallback || (
          <>
            <ImageOff size={32} />
            <p className="text-xs mt-2">Failed to load image</p>
          </>
        )}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      className={className}
      onError={handleImageError}
      {...imgProps}
    />
  );
}

/**
 * S3 Background Image Component
 */
interface S3BackgroundImageProps {
  s3Key: string | null | undefined;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function S3BackgroundImage({ 
  s3Key, 
  children, 
  className = '',
  style = {}
}: S3BackgroundImageProps) {
  const { url, loading } = useS3FileUrl(s3Key);

  return (
    <div
      className={className}
      style={{
        ...style,
        backgroundImage: url ? `url(${url})` : undefined,
        opacity: loading ? 0.5 : 1,
        transition: 'opacity 0.3s'
      }}
    >
      {children}
    </div>
  );
}
