// Protocol tests supply their own media events; real image failure/readiness
// behavior is covered by ariImageRuntime and ariResourceReliability suites.
export const useAriResources = () => ({ prepare: readyImages, cancel() {} });
const readyImages = (_sources, _root, ready) => ready();
