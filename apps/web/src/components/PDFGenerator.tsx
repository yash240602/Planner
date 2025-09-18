'use client';

import { useState } from 'react';
import { usePDFGeneration } from '../hooks/usePDFGeneration';

export default function PDFGenerator() {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [size, setSize] = useState<'A2' | 'A3'>('A2');
  
  const { isGenerating, progress, pdfUrl, error, generatePDF, reset } = usePDFGeneration();

  const handleGenerate = () => {
    generatePDF(month, year, size);
  };

  const handleDownload = () => {
    if (pdfUrl) {
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download = `study-calendar-${month}-${year}.pdf`;
      link.click();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold mb-4">Generate Study Calendar</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium mb-1">Month</label>
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="w-full p-2 border rounded-md"
            disabled={isGenerating}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(2024, i).toLocaleString('default', { month: 'long' })}
              </option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Year</label>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-full p-2 border rounded-md"
            disabled={isGenerating}
          >
            {Array.from({ length: 5 }, (_, i) => (
              <option key={2024 + i} value={2024 + i}>
                {2024 + i}
              </option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Size</label>
          <select
            value={size}
            onChange={(e) => setSize(e.target.value as 'A2' | 'A3')}
            className="w-full p-2 border rounded-md"
            disabled={isGenerating}
          >
            <option value="A2">A2 (Large)</option>
            <option value="A3">A3 (Medium)</option>
          </select>
        </div>
      </div>

      {isGenerating && (
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-1">
            <span>Generating PDF...</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {pdfUrl && (
        <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
          PDF generated successfully!
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {isGenerating ? 'Generating...' : 'Generate PDF'}
        </button>
        
        {pdfUrl && (
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
          >
            Download PDF
          </button>
        )}
        
        {(error || pdfUrl) && (
          <button
            onClick={reset}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}