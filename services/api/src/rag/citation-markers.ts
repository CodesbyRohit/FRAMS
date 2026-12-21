/** Validate marker numbers, not the factual validity of generated claims. */
export function citationMarkers(answer: string, sourceCount: number) {
  const markers = [...new Set([...answer.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1])))];
  return {
    citedSourceIndexes: markers.filter((index) => index > 0 && index <= sourceCount),
    invalidCitations: markers.filter((index) => index === 0 || index > sourceCount),
  };
}
