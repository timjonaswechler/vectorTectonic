import { advanceOrbit, resumeOrbit, startOrbit, turnOrbit } from "./orbitCycle.js";

// Ein Schritt wird erst nach erfolgreicher Lösung übernommen. So kann
// nach einem fehlerhaften Import der laufende Versuch fortgesetzt werden.
let current;
self.onmessage = ({ data }) => {
  try {
    switch (data.action) {
      case "start":
        current = startOrbit(data.options);
        break;
      case "load":
        current = resumeOrbit(data.json);
        break;
      case "turn":
        current = turnOrbit(current, data.degrees);
        break;
      case "step":
        current = advanceOrbit(current, data.velocity, data.years);
        break;
      default:
        throw Error("Unbekannte Aktion");
    }
    self.postMessage({ frame: current, action: data.action });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
