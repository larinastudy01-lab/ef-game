// Timing/UI tests provide decoded images; real decoding has its own tests.
jest.mock("../utils/srtAssessmentPresentation", () => ({
  ...jest.requireActual("../utils/srtAssessmentPresentation"),
  prepareSrtAssessmentImages: jest.fn(),
}));
beforeEach(() => {
  jest.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  jest.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(1306);
});
