import { Document } from '@langchain/core/documents';
import mammoth from 'mammoth';

export interface ProcessedDocument {
  content: string;
  metadata: {
    source: string;
    filename: string;
    type: string;
    pageNumber?: number;
  };
}

export async function processDocument(file: File): Promise<Document[]> {
  const fileType = file.type;
  const fileName = file.name;

  try {
    switch (fileType) {
      case 'application/pdf':
        // Use existing PDF processing
        const { processPDF } = await import('./pdf');
        return await processPDF(file);

      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      case 'application/msword':
        return await processWordDocument(file);

      case 'text/plain':
        return await processTextFile(file);

      case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      case 'application/vnd.ms-powerpoint':
        return await processPowerPointDocument(file);

      default:
        throw new Error(`Unsupported file type: ${fileType}`);
    }
  } catch (error) {
    console.error(`Error processing ${fileName}:`, error);
    throw error;
  }
}

async function processWordDocument(file: File): Promise<Document[]> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  
  if (!result.value.trim()) {
    throw new Error('No text content found in Word document');
  }

  // Split into chunks of approximately 1000 characters
  const chunks = splitTextIntoChunks(result.value, 1000);
  
  return chunks.map((chunk, index) => new Document({
    pageContent: chunk,
    metadata: {
      source: file.name,
      filename: file.name,
      type: 'docx',
      chunkIndex: index,
      totalChunks: chunks.length,
    },
  }));
}

async function processTextFile(file: File): Promise<Document[]> {
  const text = await file.text();
  
  if (!text.trim()) {
    throw new Error('No text content found in file');
  }

  // Split into chunks of approximately 1000 characters
  const chunks = splitTextIntoChunks(text, 1000);
  
  return chunks.map((chunk, index) => new Document({
    pageContent: chunk,
    metadata: {
      source: file.name,
      filename: file.name,
      type: 'txt',
      chunkIndex: index,
      totalChunks: chunks.length,
    },
  }));
}

async function processPowerPointDocument(file: File): Promise<Document[]> {
  // For PowerPoint, we'll extract text content
  // This is a simplified implementation - in production you might want more sophisticated parsing
  try {
    const arrayBuffer = await file.arrayBuffer();
    
    // For now, we'll treat it as a binary file and extract what we can
    // In a real implementation, you'd use a proper PPTX parser
    const text = await extractTextFromPPTX(arrayBuffer);
    
    if (!text.trim()) {
      throw new Error('No text content found in PowerPoint document');
    }

    const chunks = splitTextIntoChunks(text, 1000);
    
    return chunks.map((chunk, index) => new Document({
      pageContent: chunk,
      metadata: {
        source: file.name,
        filename: file.name,
        type: 'pptx',
        chunkIndex: index,
        totalChunks: chunks.length,
      },
    }));
  } catch (error) {
    throw new Error(`Failed to process PowerPoint document: ${error}`);
  }
}

async function extractTextFromPPTX(arrayBuffer: ArrayBuffer): Promise<string> {
  // This is a simplified text extraction for PPTX files
  // In production, you'd want to use a proper PPTX parsing library
  const uint8Array = new Uint8Array(arrayBuffer);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let text = decoder.decode(uint8Array);
  
  // Remove XML tags and extract readable text
  text = text.replace(/<[^>]*>/g, ' ');
  text = text.replace(/\s+/g, ' ');
  text = text.trim();
  
  // Filter out non-printable characters and keep only meaningful text
  text = text.replace(/[^\x20-\x7E\n\r\t]/g, '');
  
  return text;
}

function splitTextIntoChunks(text: string, maxChunkSize: number): string[] {
  const chunks: string[] = [];
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  let currentChunk = '';
  
  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim();
    if (!trimmedSentence) continue;
    
    if (currentChunk.length + trimmedSentence.length + 1 <= maxChunkSize) {
      currentChunk += (currentChunk ? '. ' : '') + trimmedSentence;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk + '.');
      }
      currentChunk = trimmedSentence;
    }
  }
  
  if (currentChunk) {
    chunks.push(currentChunk + '.');
  }
  
  return chunks.length > 0 ? chunks : [text];
}

export const SUPPORTED_FILE_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-powerpoint',
];

export const FILE_TYPE_EXTENSIONS = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/msword': '.doc',
  'text/plain': '.txt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
  'application/vnd.ms-powerpoint': '.ppt',
};
