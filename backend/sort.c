#include "sort.h"
#include <string.h>

/* Helper: initialize SortResult with the input array */
static void initResult(const int input[], int n, SortResult *result, int work[]) {
    int i;
    result->count = n;
    result->comparisons = 0;
    result->swaps = 0;
    result->stepCount = 0;

    for (i = 0; i < n; i++) {
        result->original[i] = input[i];
        work[i] = input[i];
    }
}

/* Helper: record a comparison or swap step with a snapshot of the array */
static void recordStep(SortResult *result, StepType type, int a, int b, const int work[], int n) {
    int i;
    if (result->stepCount >= MAX_STEPS) {
        return;
    }
    SortStep *step = &result->steps[result->stepCount++];
    step->type = type;
    step->indexA = a;
    step->indexB = b;
    for (i = 0; i < n; i++) {
        step->snapshot[i] = work[i];
    }
}

/* Helper: returns 1 if a and b are out of order for the chosen direction */
static int outOfOrder(int a, int b, int ascending) {
    if (ascending) {
        return a > b;
    }
    return a < b;
}

/* Helper: swap two elements in the working array */
static void swapValues(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

/*
 * 1. Bubble Sort
 * Repeatedly compares adjacent elements and swaps them if they are in the wrong order.
 */
void bubbleSort(const int input[], int n, int ascending, SortResult *result) {
    int work[MAX_ELEMENTS];
    int i, j;

    initResult(input, n, result, work);

    for (i = 0; i < n - 1; i++) {
        int swappedInPass = 0;
        for (j = 0; j < n - i - 1; j++) {
            result->comparisons++;
            recordStep(result, STEP_COMPARE, j, j + 1, work, n);

            if (outOfOrder(work[j], work[j + 1], ascending)) {
                swapValues(&work[j], &work[j + 1]);
                result->swaps++;
                swappedInPass = 1;
                recordStep(result, STEP_SWAP, j, j + 1, work, n);
            }
        }
        /* Early exit if array is already sorted */
        if (!swappedInPass) {
            break;
        }
    }

    for (i = 0; i < n; i++) {
        result->sorted[i] = work[i];
    }
}

/*
 * 2. Selection Sort
 * Finds the minimum (or maximum) element in the unsorted part and swaps it into place.
 */
void selectionSort(const int input[], int n, int ascending, SortResult *result) {
    int work[MAX_ELEMENTS];
    int i, j;

    initResult(input, n, result, work);

    for (i = 0; i < n - 1; i++) {
        int targetIdx = i;
        for (j = i + 1; j < n; j++) {
            result->comparisons++;
            recordStep(result, STEP_COMPARE, targetIdx, j, work, n);

            if (outOfOrder(work[targetIdx], work[j], ascending)) {
                targetIdx = j;
            }
        }

        if (targetIdx != i) {
            swapValues(&work[i], &work[targetIdx]);
            result->swaps++;
            recordStep(result, STEP_SWAP, i, targetIdx, work, n);
        }
    }

    for (i = 0; i < n; i++) {
        result->sorted[i] = work[i];
    }
}

/*
 * 3. Insertion Sort
 * Builds the sorted portion one element at a time by moving each new element into place.
 */
void insertionSort(const int input[], int n, int ascending, SortResult *result) {
    int work[MAX_ELEMENTS];
    int i, j;

    initResult(input, n, result, work);

    for (i = 1; i < n; i++) {
        j = i - 1;
        while (j >= 0) {
            result->comparisons++;
            recordStep(result, STEP_COMPARE, j, j + 1, work, n);

            if (outOfOrder(work[j], work[j + 1], ascending)) {
                swapValues(&work[j], &work[j + 1]);
                result->swaps++;
                recordStep(result, STEP_SWAP, j, j + 1, work, n);
                j--;
            } else {
                break;
            }
        }
    }

    for (i = 0; i < n; i++) {
        result->sorted[i] = work[i];
    }
}
