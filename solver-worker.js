
"use strict";

// Chargement de CubeJS.
importScripts(
  "https://cdn.jsdelivr.net/npm/cubejs@1.3.2/lib/cube.js"
);

importScripts(
  "https://cdn.jsdelivr.net/npm/cubejs@1.3.2/lib/solve.js"
);

let solverInitialized = false;
let isBusy = false;

// Réception des demandes de résolution.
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

  const startTime = Date.now();

  try {
    const facelets = data.facelets;

    // Vérification de la longueur.
    if (
      typeof facelets !== "string" ||
      facelets.length !== 54
    ) {
      throw new Error(
        "La configuration doit contenir exactement 54 cases."
      );
    }

    // Vérification des lettres.
    if (/[^URFDLB]/.test(facelets)) {
      throw new Error(
        "La configuration contient des lettres non reconnues."
      );
    }

    // Vérification du nombre de cases par face.
    const counts = {
      U: 0,
      R: 0,
      F: 0,
      D: 0,
      L: 0,
      B: 0
    };

    for (const letter of facelets) {
      counts[letter]++;
    }

    for (const face of Object.keys(counts)) {
      if (counts[face] !== 9) {
        throw new Error(
          "La face " + face +
          " apparaît " + counts[face] +
          " fois au lieu de 9."
        );
      }
    }

    // Première initialisation uniquement.
    if (!solverInitialized) {
      self.postMessage({
        type: "status",
        message: "Initialisation du moteur de résolution...",
        progress: 20
      });

      Cube.initSolver();

      solverInitialized = true;

      self.postMessage({
        type: "status",
        message: "Moteur initialisé avec succès.",
        progress: 70
      });
    }

    // Analyse de la configuration.
    self.postMessage({
      type: "status",
      message: "Analyse de la configuration du cube...",
      progress: 80
    });

    const cube = Cube.fromString(facelets);

    // Recherche de la solution.
    self.postMessage({
      type: "status",
      message: "Recherche de la solution...",
      progress: 90
    });

    const solution = cube.solve();

    if (typeof solution !== "string") {
      throw new Error(
        "Le moteur n'a pas retourné de solution valide."
      );
    }

    const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2);

    // Transmission du résultat.
    self.postMessage({
      type: "success",
      solution: solution,
      elapsedTime: elapsedTime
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
