export const RECOMMENDATION_TIMEOUT_MS = 12000;
export async function boundedRecommendationRequest(query) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([
      query.abortSignal ? query.abortSignal(controller.signal) : query,
      new Promise((_, reject) => { timer = setTimeout(() => {
        controller.abort();
        const error = new Error("Recommendation request timed out. Please retry.");
        error.code = "RECOMMENDATION_TIMEOUT";
        reject(error);
      }, RECOMMENDATION_TIMEOUT_MS); }),
    ]);
  } finally { clearTimeout(timer); }
}
