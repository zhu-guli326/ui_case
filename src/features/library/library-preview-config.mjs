export const standardPreviewDevice = Object.freeze({ width: 390, height: 844 });
export const standardCanonicalPreview = Object.freeze({ width: 780, height: 1688 });
export const standardPreviewDetailWidth = 300;
export const defaultPreviewDevice = standardPreviewDevice;
export const standardVideoPreviewDevice = standardPreviewDevice;
export const standardPreviewDisplayDevice = standardPreviewDevice;

export const libraryPreviewCaseIds = Object.freeze([
  "cleanbite",
  "fashion",
  "fithub",
  "fufu",
  "mimo",
  "moe",
  "moodly",
  "museum",
  "news",
  "notebook",
  "organique",
  "plate-play",
  "reflect",
  "relay-music",
  "signal-grid",
  "softly-reflections",
  "still-form",
  "volt-route",
  // Web cases: desktop pages shown in a browser frame (see webPreviewDevice).
  "milo-hart",
  "skill-shelf",
  "noa-index",
  "kaito-mori",
  "ines-moreau",
]);

export const webPreviewDevice = Object.freeze({ width: 1440, height: 900 });
export const webCaseIds = new Set(["milo-hart", "skill-shelf", "noa-index", "kaito-mori", "ines-moreau"]);
export const isWebCase = (id) => webCaseIds.has(id);

const staticCaseIds = new Set(["fashion", "museum", "news"]);
const sequencePreferredCaseIds = new Set(["museum", "organique", "fithub"]);

function createPreviewProfile(id) {
  if (webCaseIds.has(id)) {
    return Object.freeze({
      id,
      // "artboard": the shared device preview drops the phone bezel and sizes
      // the frame from the media's own 16:10 ratio.
      presentation: "artboard",
      frameOwner: "library",
      allowBakedDevice: false,
      sourceKind: "live",
      motionKind: "screen",
      screen: webPreviewDevice,
      canonical: Object.freeze({ width: 1800, height: 1125 }),
      detailWidth: 960,
      image: webPreviewDevice,
      video: webPreviewDevice,
      live: webPreviewDevice,
    });
  }
  return Object.freeze({
    id,
    presentation: "device",
    frameOwner: "library",
    allowBakedDevice: false,
    sourceKind: staticCaseIds.has(id) ? "static" : "live",
    motionKind: sequencePreferredCaseIds.has(id) ? "screen-sequence" : "screen",
    screen: standardPreviewDevice,
    canonical: standardCanonicalPreview,
    detailWidth: standardPreviewDetailWidth,
    image: standardPreviewDevice,
    video: standardPreviewDevice,
    live: standardPreviewDevice,
  });
}

export const libraryPreviewProfiles = Object.freeze(Object.fromEntries(
  libraryPreviewCaseIds.map((id) => [id, createPreviewProfile(id)]),
));

export function getLibraryPreviewProfile(id) {
  return libraryPreviewProfiles[id] || null;
}

export function getLibraryPreviewDevice(id, mode = "live") {
  return libraryPreviewProfiles[id]?.[mode] || standardPreviewDevice;
}

export function getLibraryPreviewDisplayDevice() {
  return standardPreviewDisplayDevice;
}

export function isLibraryOwnedDevice(id) {
  return libraryPreviewProfiles[id]?.frameOwner === "library";
}

/**
 * Static reference boards can still appear in auxiliary galleries, so unknown
 * media falls back to ratio classification. Canonical case media is governed by
 * the explicit case contract instead of being guessed from bitmap dimensions.
 */
export function getPreviewMediaPresentation(width, height, options = {}) {
  const caseId = typeof options === "string" ? options : options.caseId;
  if (caseId && libraryPreviewProfiles[caseId]) {
    return libraryPreviewProfiles[caseId].presentation;
  }

  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return "device";
  }

  const ratio = width / height;
  const isPortraitPhone = ratio >= 0.38 && ratio <= 0.64;
  return isPortraitPhone ? "device" : "artboard";
}
