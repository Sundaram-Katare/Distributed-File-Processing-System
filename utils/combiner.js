
export function mergeWordCounts(accumulator, partial) {
    for(const [word, count] of Object.entries(partial)) {
        accumulator[word] = (accumulator[word] || 0) + count;
    }

    return accumulator;
}