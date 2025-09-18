import { useState, useCallback } from 'react';

interface PDFGenerationState {
  isGenerating: boolean;
  progress: number;
  pdfUrl: string | null;
  error: string | null;
}

export const usePDFGeneration = () => {
  const [state, setState] = useState<PDFGenerationState>({
    isGenerating: false,
    progress: 0,
    pdfUrl: null,
    error: null,
  });

  const generatePDF = useCallback(async (month: number, year: number, size: 'A2' | 'A3' = 'A2') => {
    setState({
      isGenerating: true,
      progress: 0,
      pdfUrl: null,
      error: null,
    });

    try {
      // Start PDF generation
      const response = await fetch('/api/calendar/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ month, year, size }),
      });

      if (!response.ok) {
        throw new Error('Failed to start PDF generation');
      }

      const { jobId, statusUrl } = await response.json();

      // Poll for status updates
      const pollStatus = async () => {
        const statusResponse = await fetch(statusUrl, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        });

        if (!statusResponse.ok) {
          throw new Error('Failed to get PDF status');
        }

        const statusData = await statusResponse.json();
        
        setState(prev => ({
          ...prev,
          progress: statusData.progress || 0,
        }));

        if (statusData.status === 'completed') {
          setState(prev => ({
            ...prev,
            isGenerating: false,
            progress: 100,
            pdfUrl: statusData.pdfUrl,
          }));
          return;
        }

        if (statusData.status === 'failed') {
          throw new Error('PDF generation failed');
        }

        // Continue polling
        setTimeout(pollStatus, 1000);
      };

      // Start polling
      setTimeout(pollStatus, 1000);

    } catch (error) {
      setState(prev => ({
        ...prev,
        isGenerating: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }));
    }
  }, []);

  const reset = useCallback(() => {
    setState({
      isGenerating: false,
      progress: 0,
      pdfUrl: null,
      error: null,
    });
  }, []);

  return {
    ...state,
    generatePDF,
    reset,
  };
};