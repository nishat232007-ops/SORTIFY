export type AlgorithmKey = 'bubble' | 'selection' | 'insertion';

export type SortOrder = 'asc' | 'desc';

export type SectionId = 'home' | 'visualizer' | 'about';

export interface SortStep {
  type: 'compare' | 'swap';
  indices: [number, number];
  array: number[];
}

export interface SortApiResponse {
  engine: string;
  algorithm: AlgorithmKey;
  order: SortOrder;
  comparisons: number;
  swaps: number;
  original: number[];
  sorted: number[];
  steps: SortStep[];
}

export interface AlgorithmInfo {
  key: AlgorithmKey;
  name: string;
  tagline: string;
  bestCase: string;
  averageCase: string;
  worstCase: string;
  spaceComplexity: string;
  accentColor: string;
  summary: string;
}

export const ALGORITHMS: AlgorithmInfo[] = [
  {
    key: 'bubble',
    name: 'Bubble Sort',
    tagline: 'Compare neighbors & bubble values up',
    bestCase: 'O(n)',
    averageCase: 'O(n²)',
    worstCase: 'O(n²)',
    spaceComplexity: 'O(1)',
    accentColor: '#702F3B',
    summary:
      'Repeatedly steps through the list, compares adjacent numbers, and swaps them whenever they are in the wrong order.',
  },
  {
    key: 'selection',
    name: 'Selection Sort',
    tagline: 'Pick the target value & place it in order',
    bestCase: 'O(n²)',
    averageCase: 'O(n²)',
    worstCase: 'O(n²)',
    spaceComplexity: 'O(1)',
    accentColor: '#287C78',
    summary:
      'Scans the unsorted part of the array to find the smallest (or largest) element and swaps it into its final position.',
  },
  {
    key: 'insertion',
    name: 'Insertion Sort',
    tagline: 'Insert each number into its sorted spot',
    bestCase: 'O(n)',
    averageCase: 'O(n²)',
    worstCase: 'O(n²)',
    spaceComplexity: 'O(1)',
    accentColor: '#E58B67',
    summary:
      'Builds the sorted array one element at a time by sliding each new number backward until it reaches the right spot.',
  },
];
