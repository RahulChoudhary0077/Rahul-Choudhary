import React, { useState, useCallback } from 'react';
import { type Tool } from '../types';
import { processFiles } from '../utils/pdfProcessor';

interface ToolPageProps {
  tool: Tool;
  onBack: () => void;
}

const ToolPage: React.FC<ToolPageProps> = ({ tool, onBack }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [options, setOptions] = useState<Record<string, any>>({
    watermarkText: 'CONFIDENTIAL',
    rotationAngle: 90,
    splitRange: 'all',
    pageNumberPosition: 'bottom-center',
  });

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setFiles(prevFiles => [...prevFiles, ...Array.from(event.target.files!)]);
    }
  }, []);

  const removeFile = useCallback((fileName: string) => {
    setFiles(prevFiles => prevFiles.filter(file => file.name !== fileName));
  }, []);

  const handleOptionChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setOptions(prev => ({...prev, [e.target.name]: e.target.value}));
  };

  const handleProcess = async () => {
    if (files.length === 0) {
        alert("Please select files to process.");
        return;
    }
    setIsProcessing(true);
    try {
        await processFiles(tool.id, files, options);
        alert("Processing successful! Check your downloads.");
    } catch(err) {
        console.error(err);
        alert(`An error occurred: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
        setIsProcessing(false);
    }
  }

  const renderOptions = () => {
    switch (tool.options) {
      case 'watermark':
        return (
          <div className="mt-4">
            <label htmlFor="watermarkText" className="block text-sm font-medium text-gray-700">Watermark Text</label>
            <input
              type="text"
              name="watermarkText"
              id="watermarkText"
              value={options.watermarkText}
              onChange={handleOptionChange}
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-green focus:border-brand-green sm:text-sm"
            />
          </div>
        );
      case 'rotate':
        return (
          <div className="mt-4">
            <label htmlFor="rotationAngle" className="block text-sm font-medium text-gray-700">Rotation Angle</label>
            <select
              name="rotationAngle"
              id="rotationAngle"
              value={options.rotationAngle}
              onChange={handleOptionChange}
              className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-brand-green focus:border-brand-green sm:text-sm rounded-md"
            >
              <option value={90}>90 degrees clockwise</option>
              <option value={180}>180 degrees</option>
              <option value={-90}>90 degrees counter-clockwise</option>
            </select>
          </div>
        );
       case 'pageNumber':
         return (
          <div className="mt-4">
            <label htmlFor="pageNumberPosition" className="block text-sm font-medium text-gray-700">Position</label>
             <select
               name="pageNumberPosition"
               id="pageNumberPosition"
               value={options.pageNumberPosition}
               onChange={handleOptionChange}
               className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-brand-green focus:border-brand-green sm:text-sm rounded-md"
             >
               <option value="top-left">Top Left</option>
               <option value="top-center">Top Center</option>
               <option value="top-right">Top Right</option>
               <option value="bottom-left">Bottom Left</option>
               <option value="bottom-center">Bottom Center</option>
               <option value="bottom-right">Bottom Right</option>
             </select>
           </div>
         );
      default:
        return null;
    }
  };


  return (
    <div className="py-16 min-h-screen">
       <button onClick={onBack} className="mb-8 flex items-center text-gray-600 hover:text-brand-dark font-semibold transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Tools
      </button>

      <div className="text-center">
        <div className={`inline-flex p-4 rounded-lg ${tool.bgColor} ${tool.color}`}>
          {React.cloneElement(tool.icon, {className: 'h-10 w-10'})}
        </div>
        <h1 className="text-4xl font-bold text-brand-dark mt-4">{tool.name}</h1>
        <p className="mt-2 text-lg text-gray-500">{tool.description}</p>
      </div>

      <div className="max-w-3xl mx-auto mt-12">
        <div className="border-4 border-dashed border-gray-300 rounded-2xl p-12 text-center bg-gray-50 hover:bg-gray-100 transition-colors">
          <input 
            type="file" 
            id="file-upload" 
            multiple 
            accept={tool.id === 'jpg-to-pdf' ? 'image/jpeg,image/png' : 'application/pdf'}
            onChange={handleFileChange} 
            className="hidden" 
          />
          <label htmlFor="file-upload" className="cursor-pointer">
            <div className="flex justify-center items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-brand-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>
            <p className="mt-4 text-2xl font-bold text-brand-dark">Drag & Drop files here</p>
            <p className="text-gray-500 mt-1">or click to browse</p>
          </label>
        </div>

        {files.length > 0 && (
          <div className="mt-8">
            <h3 className="text-xl font-semibold text-brand-dark">Selected Files:</h3>
            <ul className="mt-4 space-y-3">
              {files.map((file, index) => (
                <li key={index} className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200 shadow-sm">
                  <span className="text-gray-700 truncate">{file.name}</span>
                  <button onClick={() => removeFile(file.name)} className="text-red-500 hover:text-red-700">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
            {tool.options && renderOptions()}
          </div>
        )}

        <div className="mt-12 text-center">
          <button 
            className="px-12 py-4 bg-brand-green text-white font-bold rounded-lg hover:opacity-90 transition-opacity shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center mx-auto"
            disabled={files.length === 0 || isProcessing}
            onClick={handleProcess}
          >
            {isProcessing ? (
                <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                </>
            ) : (
                'Process Files'
            )}
          </button>
          <p className="text-xs text-gray-500 mt-3">
            {tool.isServerTool 
              ? 'Note: This tool requires server-side processing and is for demonstration only.'
              : 'Your files are processed securely in your browser and are never uploaded.'
            }
          </p>
        </div>
      </div>
    </div>
  );
};

export default ToolPage;
