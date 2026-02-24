/**
 * Fetch wrapper with retry logic and silent error handling
 * Useful for non-critical backend calls during app initialization
 */

interface FetchWithRetryOptions extends RequestInit {
  retries?: number;
  retryDelay?: number;
  silent?: boolean;
}

export async function fetchWithRetry(
  url: string,
  options: FetchWithRetryOptions = {}
): Promise<Response | null> {
  const {
    retries = 2,
    retryDelay = 1000,
    silent = false,
    ...fetchOptions
  } = options;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, fetchOptions);
      return response;
    } catch (error: any) {
      const isLastAttempt = attempt === retries;
      
      if (isLastAttempt) {
        if (!silent) {
          console.warn(`Fetch failed after ${retries + 1} attempts:`, url, error.message);
        }
        return null;
      }
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
    }
  }
  
  return null;
}
