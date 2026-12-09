const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const COLOR_KEYWORDS = [
  'black', 'white', 'silver', 'gray', 'grey', 'blue', 'navy', 'red', 'crimson',
  'green', 'olive', 'yellow', 'gold', 'orange', 'pink', 'purple', 'violet', 'brown', 'tan', 'beige',
];

const MATERIAL_KEYWORDS = [
  'leather', 'nylon', 'canvas', 'metal', 'aluminum', 'plastic', 'glass', 'fabric',
  'cotton', 'denim', 'silicone', 'stainless steel', 'wood', 'carbon fiber',
];

const inferFallbackVisualAnalysis = ({ itemName = '', category = '', description = '', distinctiveFeatures = [], imageUrl = '' }) => {
  const combined = `${itemName} ${category} ${description} ${(distinctiveFeatures || []).join(' ')} ${path.basename(imageUrl || '')}`.toLowerCase();

  const foundColors = COLOR_KEYWORDS.filter((c) => new RegExp(`\\b${c}\\b`, 'i').test(combined));
  const foundMaterial = MATERIAL_KEYWORDS.find((m) => combined.includes(m)) || 'Mixed / Unspecified';

  const primaryColor = foundColors[0] || 'Unspecified';
  const secondaryColors = foundColors.slice(1, 4);

  const tokens = combined
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  const uniqueTags = Array.from(new Set([...foundColors, category.toLowerCase(), ...tokens])).slice(0, 12);

  return {
    mode: 'fallback',
    detectedCategory: category || 'Other',
    primaryColor: primaryColor.charAt(0).toUpperCase() + primaryColor.slice(1),
    secondaryColors,
    shapeAndForm: `Structured metadata profile for ${itemName || 'reported item'}`,
    materialGuess: foundMaterial.charAt(0).toUpperCase() + foundMaterial.slice(1),
    brandOrText: 'Not extracted (Gemini API key not configured — metadata fallback active)',
    distinctiveVisualFeatures: (distinctiveFeatures || []).slice(0, 5),
    visualSummary: imageUrl
      ? `Fallback visual-metadata profile generated without external Vision API (${primaryColor} ${category || 'item'}). Configure GEMINI_API_KEY for live pixel-level vision analysis.`
      : `No photograph uploaded; metadata-only visual profile (${primaryColor} ${category || 'item'}).`,
    tags: uniqueTags,
    confidence: imageUrl ? 0.52 : 0.35,
    disclaimer:
      'Fallback metadata analysis used (GEMINI_API_KEY not configured or unavailable). Visual similarity assists matching only and never proves ownership.',
    analyzedAt: new Date(),
  };
};

const loadImageAsInlineData = async (imageUrl) => {
  if (!imageUrl) return null;

  // Handle local uploaded files (/uploads/...)
  if (imageUrl.startsWith('/uploads/')) {
    const filePath = path.join(__dirname, '..', '..', imageUrl);
    if (fs.existsSync(filePath)) {
      const buffer = fs.readFileSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const mimeMap = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
      };
      return {
        inlineData: {
          data: buffer.toString('base64'),
          mimeType: mimeMap[ext] || 'image/jpeg',
        },
      };
    }
  }

  // Handle base64 data URLs
  if (imageUrl.startsWith('data:image/')) {
    const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (match) {
      return {
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      };
    }
  }

  // Handle remote HTTP/HTTPS URLs (e.g. Cloudinary)
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    const resp = await fetch(imageUrl);
    if (!resp.ok) throw new Error(`Failed to fetch image URL: ${resp.status}`);
    const arrayBuffer = await resp.arrayBuffer();
    const contentType = resp.headers.get('content-type') || 'image/jpeg';
    return {
      inlineData: {
        data: Buffer.from(arrayBuffer).toString('base64'),
        mimeType: contentType.split(';')[0],
      },
    };
  }

  return null;
};

const analyzeItemImage = async ({ imageUrl, itemName = '', category = '', description = '', distinctiveFeatures = [] }) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || !imageUrl) {
    return inferFallbackVisualAnalysis({ itemName, category, description, distinctiveFeatures, imageUrl });
  }

  try {
    const inlineImage = await loadImageAsInlineData(imageUrl);
    if (!inlineImage) {
      return inferFallbackVisualAnalysis({ itemName, category, description, distinctiveFeatures, imageUrl });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    const model = genAI.getGenerativeModel({ model: modelName });

    const prompt = `You are Agent 1 (Image Detective) for a campus Lost & Found AI system.
Analyze this item photograph carefully. Never claim that visual similarity proves ownership.
Context provided by reporter (may be partial):
- Item Name: ${itemName}
- Category: ${category}
- Description: ${description}

Return ONLY valid JSON (no markdown fences) with this exact structure:
{
  "detectedCategory": "string",
  "primaryColor": "string",
  "secondaryColors": ["string"],
  "shapeAndForm": "string",
  "materialGuess": "string",
  "brandOrText": "string",
  "distinctiveVisualFeatures": ["string"],
  "visualSummary": "string",
  "tags": ["string"],
  "confidence": 0.0
}`;

    const result = await model.generateContent([prompt, inlineImage]);
    const rawText = result.response.text().trim();
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);

    return {
      mode: 'gemini',
      detectedCategory: parsed.detectedCategory || category || 'Other',
      primaryColor: parsed.primaryColor || 'Unknown',
      secondaryColors: Array.isArray(parsed.secondaryColors) ? parsed.secondaryColors : [],
      shapeAndForm: parsed.shapeAndForm || '',
      materialGuess: parsed.materialGuess || '',
      brandOrText: parsed.brandOrText || '',
      distinctiveVisualFeatures: Array.isArray(parsed.distinctiveVisualFeatures)
        ? parsed.distinctiveVisualFeatures
        : [],
      visualSummary: parsed.visualSummary || 'Gemini vision analysis completed.',
      tags: Array.isArray(parsed.tags) ? parsed.tags.map((t) => String(t).toLowerCase()) : [],
      confidence: typeof parsed.confidence === 'number' ? Math.min(1, Math.max(0, parsed.confidence)) : 0.85,
      disclaimer: 'AI visual analysis assists candidate similarity only and does not prove ownership.',
      analyzedAt: new Date(),
    };
  } catch (err) {
    console.warn(`Gemini Vision fallback activated: ${err.message}`);
    const fallback = inferFallbackVisualAnalysis({ itemName, category, description, distinctiveFeatures, imageUrl });
    fallback.visualSummary += ` (Vision fallback reason: ${err.message})`;
    return fallback;
  }
};

const computeVisualSimilarity = (analysisA = {}, analysisB = {}) => {
  if (!analysisA || !analysisB) return { score: 0, reasons: ['Insufficient visual metadata'] };

  let score = 0;
  const reasons = [];

  const colorA = (analysisA.primaryColor || '').toLowerCase();
  const colorB = (analysisB.primaryColor || '').toLowerCase();
  if (colorA && colorB && colorA !== 'unspecified' && colorB !== 'unspecified') {
    if (colorA === colorB) {
      score += 35;
      reasons.push(`Matching primary color (${analysisA.primaryColor})`);
    } else if (
      (analysisA.secondaryColors || []).map((c) => c.toLowerCase()).includes(colorB) ||
      (analysisB.secondaryColors || []).map((c) => c.toLowerCase()).includes(colorA)
    ) {
      score += 20;
      reasons.push('Overlapping secondary color palette');
    }
  }

  const catA = (analysisA.detectedCategory || '').toLowerCase();
  const catB = (analysisB.detectedCategory || '').toLowerCase();
  if (catA && catB && (catA === catB || catA.includes(catB) || catB.includes(catA))) {
    score += 25;
    reasons.push(`Visual category alignment (${analysisA.detectedCategory})`);
  }

  const tagsA = new Set((analysisA.tags || []).map((t) => String(t).toLowerCase()));
  const tagsB = new Set((analysisB.tags || []).map((t) => String(t).toLowerCase()));
  const intersection = [...tagsA].filter((t) => tagsB.has(t));
  const union = new Set([...tagsA, ...tagsB]);
  if (union.size > 0) {
    const jaccard = intersection.length / union.size;
    const tagPoints = Math.round(jaccard * 30);
    score += tagPoints;
    if (intersection.length > 0) {
      reasons.push(`Shared visual attributes: ${intersection.slice(0, 5).join(', ')}`);
    }
  }

  const matA = (analysisA.materialGuess || '').toLowerCase();
  const matB = (analysisB.materialGuess || '').toLowerCase();
  if (matA && matB && matA !== 'mixed / unspecified' && matA === matB) {
    score += 10;
    reasons.push(`Consistent material (${analysisA.materialGuess})`);
  }

  return {
    score: Math.min(100, Math.round(score)),
    reasons: reasons.length ? reasons : ['Limited visual overlap detected'],
  };
};

module.exports = {
  analyzeItemImage,
  computeVisualSimilarity,
  inferFallbackVisualAnalysis,
};
