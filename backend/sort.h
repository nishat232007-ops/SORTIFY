#ifndef SORT_H
#define SORT_H

#define MAX_ELEMENTS 50
#define MAX_STEPS 5000

/* Step types for visualization */
typedef enum {
    STEP_COMPARE = 0,
    STEP_SWAP = 1
} StepType;

/* Represents one animation frame produced by the C sorting algorithm */
typedef struct {
    StepType type;
    int indexA;
    int indexB;
    int snapshot[MAX_ELEMENTS];
} SortStep;

/* Holds the complete output of a sorting run */
typedef struct {
    int original[MAX_ELEMENTS];
    int sorted[MAX_ELEMENTS];
    int count;
    int comparisons;
    int swaps;
    SortStep steps[MAX_STEPS];
    int stepCount;
} SortResult;

/* Sorting functions implemented in sort.c */
void bubbleSort(const int input[], int n, int ascending, SortResult *result);
void selectionSort(const int input[], int n, int ascending, SortResult *result);
void insertionSort(const int input[], int n, int ascending, SortResult *result);

#endif
