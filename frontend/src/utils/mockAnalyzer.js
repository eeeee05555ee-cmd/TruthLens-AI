/**
 * TEMPORARY FRONTEND MOCK DETECTOR
 * ---------------------------------------------------------------------------
 * This module simulates fake news detection purely in the browser using
 * deterministic linguistic and structural heuristics.
 *
 * It is NOT connected to a real ML backend, Python service, or fact-checking
 * database. Replace `analyzeNewsMock` with an API call when the backend is ready.
 */

const RISK_PATTERNS = [
  { term: 'share before deleted', weight: 18, reason: 'Urgent viral-sharing prompt ("share before deleted")' },
  { term: "they don't want you to know", weight: 18, reason: 'Conspiratorial framing ("they don\'t want you to know")' },
  { term: 'mainstream media refuses', weight: 16, reason: 'Blanket institutional distrust trope' },
  { term: 'miracle cure', weight: 17, reason: 'Unverified health claim ("miracle cure")' },
  { term: '100% proof', weight: 15, reason: 'Absolutist claim phrasing ("100% proof")' },
  { term: 'guaranteed to', weight: 11, reason: 'Overstated certainty ("guaranteed to")' },
  { term: 'leaked insider', weight: 13, reason: 'Unverifiable anonymous leak framing' },
  { term: 'secretly planning', weight: 14, reason: 'Speculative covert-intent phrasing' },
  { term: 'shocking truth', weight: 15, reason: 'Sensationalist clickbait phrasing ("shocking truth")' },
  { term: 'shocking', weight: 10, reason: 'Emotionally charged adjective ("shocking")' },
  { term: 'exposed', weight: 9, reason: 'Sensationalist framing ("exposed")' },
  { term: 'hoax', weight: 11, reason: 'Polarizing dismissal term ("hoax")' },
  { term: 'cover-up', weight: 13, reason: 'Conspiracy allegation phrasing ("cover-up")' },
  { term: 'wake up', weight: 12, reason: 'Mobilizing slogan ("wake up")' },
  { term: 'banned', weight: 8, reason: 'Sensational scarcity hook ("banned")' },
  { term: 'unbelievable', weight: 9, reason: 'Hyperbolic hook ("unbelievable")' },
  { term: 'overnight', weight: 7, reason: 'Implausible rapid-outcome framing ("overnight")' },
  { term: 'doctors hate', weight: 18, reason: 'Classic clickbait template ("doctors hate")' },
  { term: 'breaking news!!!', weight: 16, reason: 'Manipulative urgency formatting' },
  { term: 'fake', weight: 6, reason: 'Charged accusation keyword ("fake")' },
  { term: 'scam', weight: 10, reason: 'Charged accusation keyword ("scam")' },
  { term: 'viral', weight: 5, reason: 'Social-media amplification framing' },
  { term: 'secret', weight: 7, reason: 'Secrecy hook ("secret")' },
];

const CREDIBILITY_PATTERNS = [
  { term: 'according to', weight: 12, reason: 'Explicit source attribution ("according to")' },
  { term: 'peer-reviewed', weight: 15, reason: 'References peer-reviewed research standards' },
  { term: 'researchers', weight: 11, reason: 'Cites academic or scientific researchers' },
  { term: 'university', weight: 10, reason: 'References an academic institution' },
  { term: 'published in', weight: 13, reason: 'Names a publication venue ("published in")' },
  { term: 'official data', weight: 13, reason: 'References verifiable official datasets' },
  { term: 'spokesperson', weight: 11, reason: 'Attributes quotes to an official spokesperson' },
  { term: 'study found', weight: 12, reason: 'Summarizes empirical study findings' },
  { term: 'clinical trial', weight: 14, reason: 'References structured clinical testing' },
  { term: 'report', weight: 7, reason: 'References an analytical or institutional report' },
  { term: 'survey', weight: 9, reason: 'Cites quantitative survey methodology' },
  { term: 'ministry', weight: 9, reason: 'Cites a public agency or ministry' },
  { term: 'department', weight: 8, reason: 'References a formal department or agency' },
  { term: 'confirmed', weight: 7, reason: 'Uses verification language ("confirmed")' },
  { term: 'evidence suggests', weight: 12, reason: 'Measured, non-absolutist scientific hedging' },
  { term: 'however', weight: 6, reason: 'Includes counter-context or nuance ("however")' },
  { term: 'percent', weight: 8, reason: 'Includes specific statistical percentage figures' },
  { term: 'reuters', weight: 12, reason: 'References wire-service reporting' },
  { term: 'associated press', weight: 12, reason: 'References wire-service reporting' },
  { term: 'statement', weight: 7, reason: 'References a formal public statement' },
];

const COMMON_ACRONYMS = new Set([
  'NASA', 'WHO', 'FDA', 'CDC', 'UNESCO', 'NATO', 'OPEC', 'IPCC', 'IEEE',
  'GDP', 'CPI', 'AI', 'ML', 'US', 'USA', 'UK', 'EU', 'UN', 'CEO', 'CFO',
  'REAL', 'FAKE', 'UTC', 'EST', 'PST', 'COVID', 'DNA', 'RNA',
]);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholePhrase(lowerText, phrase) {
  const escaped = escapeRegExp(phrase);
  const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
  return regex.test(lowerText);
}

/**
 * Runs a deterministic temporary frontend heuristic evaluation on headline + body.
 * Returns classification ('REAL' | 'FAKE'), confidence percentage (0-100),
 * visual breakdown metrics, matched phrase cues, and human-readable reasons.
 */
export function analyzeNewsMock({ headline = '', text = '' }) {
  const cleanHeadline = headline.trim();
  const cleanText = text.trim();
  const combined = [cleanHeadline, cleanText].filter(Boolean).join('\n\n');
  const lower = combined.toLowerCase();

  const words = combined.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // Match risk and credibility cues
  const matchedRisks = RISK_PATTERNS.filter((item) => containsWholePhrase(lower, item.term));
  const matchedCredible = CREDIBILITY_PATTERNS.filter((item) => containsWholePhrase(lower, item.term));

  // Structural checks
  const exclamationMatches = combined.match(/!/g) || [];
  const exclamationCount = exclamationMatches.length;

  const capsWords = words
    .map((w) => w.replace(/[^A-Za-z]/g, ''))
    .filter((w) => w.length >= 4 && w === w.toUpperCase() && !COMMON_ACRONYMS.has(w));

  const hasPercentage = /\b\d+(\.\d+)?%/.test(combined);
  const hasYearOrDate = /\b(19|20)\d{2}\b/.test(combined);
  const hasDirectQuotes = /["“”].{8,}["“”]/.test(combined);

  let riskPoints = matchedRisks.reduce((sum, r) => sum + r.weight, 0);
  let credibilityPoints = matchedCredible.reduce((sum, c) => sum + c.weight, 0);

  if (exclamationCount >= 2) {
    riskPoints += Math.min(22, exclamationCount * 5);
  }
  if (capsWords.length >= 2) {
    riskPoints += Math.min(24, capsWords.length * 6);
  }
  if (hasPercentage) {
    credibilityPoints += 10;
  }
  if (hasYearOrDate) {
    credibilityPoints += 8;
  }
  if (hasDirectQuotes) {
    credibilityPoints += 9;
  }
  if (wordCount >= 45 && exclamationCount === 0 && capsWords.length <= 1) {
    credibilityPoints += 10;
  }
  if (wordCount < 16 && matchedCredible.length === 0) {
    riskPoints += 6;
  }

  // Compute net score (-100 to +100 where positive favors REAL, negative favors FAKE)
  const netScore = credibilityPoints - riskPoints;
  const isReal = netScore >= 0;
  const classification = isReal ? 'REAL' : 'FAKE';

  // Map margin into realistic confidence percentage (54% - 95%)
  const margin = Math.abs(netScore);
  let rawConfidence = 56 + Math.round(margin * 0.72);
  if (wordCount < 12 && matchedRisks.length === 0 && matchedCredible.length === 0) {
    rawConfidence = 54;
  }
  const confidence = clamp(rawConfidence, 52, 95);

  // Sub-scores for visual dashboard indicators (0 - 100)
  const credibilitySignals = clamp(
    28 + credibilityPoints * 1.15 - matchedRisks.length * 6,
    12,
    96
  );
  const sensationalismRisk = clamp(
    10 + riskPoints * 1.35 - matchedCredible.length * 4,
    6,
    96
  );
  const linguisticBalance = clamp(
    72 + matchedCredible.length * 5 - exclamationCount * 7 - capsWords.length * 8 - matchedRisks.length * 5,
    14,
    95
  );

  // Build specific human-readable reasons
  const reasons = [];

  if (matchedRisks.length > 0) {
    const sampleTerms = matchedRisks.slice(0, 3).map((r) => `"${r.term}"`).join(', ');
    reasons.push(
      `Flagged ${matchedRisks.length} sensational or misleading linguistic cue${matchedRisks.length > 1 ? 's' : ''}: ${sampleTerms}.`
    );
  }

  if (matchedCredible.length > 0) {
    const sampleCred = matchedCredible.slice(0, 3).map((c) => `"${c.term}"`).join(', ');
    reasons.push(
      `Detected ${matchedCredible.length} journalistic attribution or evidence marker${matchedCredible.length > 1 ? 's' : ''}: ${sampleCred}.`
    );
  }

  if (exclamationCount >= 2) {
    reasons.push(
      `High punctuation intensity (${exclamationCount} exclamation marks) often correlates with clickbait or emotional manipulation.`
    );
  }

  if (capsWords.length >= 2) {
    const sampleCaps = capsWords.slice(0, 3).join(', ');
    reasons.push(
      `Repeated all-caps emphasis (${sampleCaps}) indicates urgent or emotionally charged framing.`
    );
  }

  if (hasPercentage || hasYearOrDate) {
    reasons.push(
      'Contains concrete dates or quantitative figures typical of factual reporting, though numbers alone still require source verification.'
    );
  }

  if (hasDirectQuotes) {
    reasons.push(
      'Includes direct quoted statements, a common structural feature of attributed journalism.'
    );
  }

  if (wordCount < 18) {
    reasons.push(
      'Input text is relatively brief. Short headlines without body context reduce heuristic certainty.'
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      'Text uses neutral phrasing without strong clickbait markers or formal source citations; confidence remains moderate in this local demo.'
    );
  }

  const summary = isReal
    ? `This text leans toward standard informational reporting (${confidence}% demo confidence) based on neutral tone and attribution cues.`
    : `This text shows elevated misinformation risk signals (${confidence}% demo confidence) due to sensationalized wording or missing attribution.`;

  const signals = [
    ...matchedRisks.slice(0, 5).map((r) => ({ label: r.term, type: 'risk' })),
    ...matchedCredible.slice(0, 5).map((c) => ({ label: c.term, type: 'credible' })),
  ];

  if (exclamationCount >= 2) {
    signals.push({ label: `${exclamationCount}x "!" emphasis`, type: 'risk' });
  }
  if (capsWords.length >= 2) {
    signals.push({ label: `${capsWords.length} ALL-CAPS words`, type: 'risk' });
  }
  if (hasPercentage) {
    signals.push({ label: 'Statistical figures', type: 'credible' });
  }

  return {
    classification,
    confidence,
    summary,
    reasons,
    signals,
    metrics: {
      credibilitySignals: Math.round(credibilitySignals),
      sensationalismRisk: Math.round(sensationalismRisk),
      linguisticBalance: Math.round(linguisticBalance),
    },
    wordCount,
    isMock: true,
  };
}

export const SAMPLE_ARTICLES = [
  {
    id: 'preset-real-climate',
    label: 'Credible Science Report',
    badge: 'REAL',
    headline: 'European Grid Operators Report Record 47% Renewable Electricity Share in Q2 2025',
    text:
      'According to official data published in the quarterly European Energy Review, wind and solar generation supplied 47.3% of regional electricity demand during the second quarter of 2025. Researchers at the Technical University of Munich noted that expanded battery storage reduced peak fossil-fuel dispatch by 12 percent compared with 2024. "Grid interconnection remains the primary bottleneck for winter reliability," a grid spokesperson said in a statement on Tuesday.',
  },
  {
    id: 'preset-fake-cure',
    label: 'Sensational Health Hoax',
    badge: 'FAKE',
    headline: 'SHOCKING TRUTH: Doctors Hate This Miracle Cure That Clears Blocked Arteries Overnight!!!',
    text:
      'BREAKING NEWS!!! A leaked insider memo has EXPOSED the secret lemon-and-baking-soda tonic they don\'t want you to know about! Big Pharma and mainstream media refuse to report this 100% proof because it is a MIRACLE CURE guaranteed to reverse heart disease overnight. WAKE UP and SHARE BEFORE DELETED!!',
  },
  {
    id: 'preset-fake-finance',
    label: 'Viral Financial Rumor',
    badge: 'FAKE',
    headline: 'URGENT WARNING: Central Bank Secretly Planning Overnight Cash Ban Next Monday!',
    text:
      'UNBELIEVABLE leak!! Several viral posts claim officials are secretly planning an overnight freeze on all ATM withdrawals starting next week. They don\'t want you to know about this cover-up, and anyone questioning it calls it a hoax — share before deleted so your family is prepared!!',
  },
  {
    id: 'preset-real-tech',
    label: 'Tech Policy Briefing',
    badge: 'REAL',
    headline: 'Semiconductor Consortium Releases Open Benchmark for Low-Power Edge Inference',
    text:
      'A coalition of hardware engineers and university researchers released an open evaluation suite on Thursday measuring energy efficiency across mobile AI accelerators. According to the 2025 report, quantized models reduced memory bandwidth usage by 34% in controlled laboratory tests; however, independent reviewers noted that real-world thermal throttling still varies widely across consumer devices.',
  },
];

export const INITIAL_HISTORY = [
  {
    id: 'hist-101',
    source: 'Text',
    timestamp: 'Today, 2:14 PM',
    headline: 'European Grid Operators Report Record 47% Renewable Electricity Share in Q2 2025',
    text: SAMPLE_ARTICLES[0].text,
    category: 'Energy & Science',
    ...analyzeNewsMock({
      headline: SAMPLE_ARTICLES[0].headline,
      text: SAMPLE_ARTICLES[0].text,
    }),
  },
  {
    id: 'hist-102',
    source: 'Text',
    timestamp: 'Today, 1:42 PM',
    headline: 'SHOCKING TRUTH: Doctors Hate This Miracle Cure That Clears Blocked Arteries Overnight!!!',
    text: SAMPLE_ARTICLES[1].text,
    category: 'Health Claim',
    ...analyzeNewsMock({
      headline: SAMPLE_ARTICLES[1].headline,
      text: SAMPLE_ARTICLES[1].text,
    }),
  },
  {
    id: 'hist-103',
    source: 'Text',
    timestamp: 'Yesterday, 6:30 PM',
    headline: 'Clinical Trial Finds Updated RSV Vaccine Reduces Hospitalization Risk by 78% in Seniors',
    text:
      'A peer-reviewed clinical trial published in the New England Medical Journal found that older adults receiving the updated seasonal immunization experienced a 78% lower hospitalization rate over six months. According to lead researchers at Johns Hopkins University, mild side effects were comparable to standard influenza shots, however long-term follow-up data will continue through 2026.',
    category: 'Public Health',
    ...analyzeNewsMock({
      headline: 'Clinical Trial Finds Updated RSV Vaccine Reduces Hospitalization Risk by 78% in Seniors',
      text:
        'A peer-reviewed clinical trial published in the New England Medical Journal found that older adults receiving the updated seasonal immunization experienced a 78% lower hospitalization rate over six months. According to lead researchers at Johns Hopkins University, mild side effects were comparable to standard influenza shots, however long-term follow-up data will continue through 2026.',
    }),
  },
  {
    id: 'hist-104',
    source: 'Text',
    timestamp: 'Yesterday, 11:05 AM',
    headline: 'URGENT WARNING: Central Bank Secretly Planning Overnight Cash Ban Next Monday!',
    text: SAMPLE_ARTICLES[2].text,
    category: 'Finance Rumor',
    ...analyzeNewsMock({
      headline: SAMPLE_ARTICLES[2].headline,
      text: SAMPLE_ARTICLES[2].text,
    }),
  },
];
