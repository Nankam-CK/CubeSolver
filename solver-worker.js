
"use strict";

// Chargement de la bibliothèque cubejs.
importScripts(
  "https://cdn.jsdelivr.net/npm/cubejs@1.3.2/lib/cube.js"
);

importScripts(
  "https://cdn.jsdelivr.net/npm/cubejs@1.3.2/lib/solve.js"
);

let solverInitialized = false;
let isBusy = false;

self.onmessage = function(event) {
  const data = event.data;

  if (!data || data.type !== "solve") {
    return;
  }

  if (isBusy) {
    self.postMessage({
      type: "error",
      message: "Un calcul est déjà en cours."
    });
    return;
  }

  isBusy = true;

  try {
    const facelets = data.facelets;

    // Vérification élémentaire de la chaîne.
    if (typeof facelets !== "string" || facelets.length !== 54) {
      throw new Error(
        "La configuration du cube doit contenir exactement 54 cases."
      );
    }

    self.postMessage({
      type: "status",
      message: "Initialisation du moteur de résolution...",
      progress: 20
    });

    // Préparation des tables de calcul, une seule fois.
    if (!solverInitialized) {
      Cube.initSolver();
      solverInitialized = true;
    }

    self.postMessage({
      type: "status",
      message: "Analyse de la configuration du cube...",
      progress: 75
    });

    // Construction du cube à partir des 54 couleurs.
    const cube = Cube.fromString(facelets);

    self.postMessage({
      type: "status",
      message: "Recherche de la solution...",
      progress: 90
    });

    // Calcul de la solution.
    const solution = cube.solve();

    if (typeof solution !== "string") {
      throw new Error("Le moteur n'a pas retourné de solution valide.");
    }

    self.postMessage({
      type: "success",
      solution: solution
    });

  } catch (error) {
    self.postMessage({
      type: "error",
      message: error && error.message
        ? error.message
        : "Une erreur inconnue est survenue."
    });

  } finally {
    isBusy = false;
  }
};
