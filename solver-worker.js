
"use strict";

/*
 * CubeSolver 3x3
 * Moteur : min2phase.js
 * Algorithme : Kociemba Two-Phase
 */

importScripts(
  "https://cdn.jsdelivr.net/gh/cs0x7f/min2phase.js@master/min2phase.js"
);

let isBusy = false;
let solverInitialized = false;

function sendStatus(message, progress) {
  self.postMessage({
    type: "status",
    message,
    progress
  });
}

function validateFacelets(facelets) {
  if (typeof facelets !== "string" || facelets.length !== 54) {
    throw new Error(
      "La configuration doit contenir exactement 54 autocollants."
    );
  }

  if (!/^[URFDLB]{54}$/.test(facelets)) {
    throw new Error(
      "La configuration contient des caractères inconnus."
    );
  }

  const expected = "URFDLB";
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

  for (const face of expected) {
    if (counts[face] !== 9) {
      throw new Error(
        "La couleur " + face +
        " apparaît " + counts[face] +
        " fois au lieu de 9."
      );
    }
  }

  for (let i = 0; i < 6; i++) {
    const center = facelets[i * 9 + 4];

    if (center !== expected[i]) {
      throw new Error(
        "Centre incorrect sur la face " + expected[i] + "."
      );
    }
  }

  return true;
}

function explainSolverError(result) {
  const match = String(result).match(/Error\s+(\d+)/i);

  if (!match) {
    return "Le moteur n'a pas trouvé de solution : " + result;
  }

  const errors = {
    1: "Configuration incorrecte : vérifie les couleurs des autocollants.",
    2: "Certaines arêtes sont absentes ou apparaissent plusieurs fois.",
    3: "Orientation impossible : une arête est retournée.",
    4: "Certains coins sont absents ou apparaissent plusieurs fois.",
    5: "Orientation impossible : un coin est tourné.",
    6: "Permutation impossible : deux pièces sont échangées.",
    7: "Aucune solution trouvée dans la profondeur autorisée.",
    8: "La limite de recherche a été dépassée."
  };

  return errors[Number(match[1])] ||
    "Erreur inconnue du moteur : " + result;
}

function initializeSolver() {
  if (solverInitialized) return;

  sendStatus(
    "Initialisation du nouveau moteur min2phase...",
    20
  );

  if (
    typeof min2phase === "undefined" ||
    typeof min2phase.initFull !== "function" ||
    typeof min2phase.solve !== "function"
  ) {
    throw new Error(
      "Impossible de charger correctement min2phase.js."
    );
  }

  min2phase.initFull();

  solverInitialized = true;
}

self.onmessage = function(event) {
  const data = event.data;

  if (!data || data.type !== "solve") return;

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

    sendStatus(
      "Vérification des 54 autocollants...",
      10
    );

    validateFacelets(facelets);

    const solved =
      "U".repeat(9) +
      "R".repeat(9) +
      "F".repeat(9) +
      "D".repeat(9) +
      "L".repeat(9) +
      "B".repeat(9);

    if (facelets === solved) {
      self.postMessage({
        type: "success",
        solution: "",
        elapsedTime: "0.00"
      });

      return;
    }

    initializeSolver();

    sendStatus(
      "Analyse des coins et des arêtes...",
      65
    );

    sendStatus(
      "Recherche de la solution avec Kociemba...",
      85
    );

    const solution = min2phase.solve(facelets);

    if (
      typeof solution !== "string" ||
      !solution.trim() ||
      /^Error\s+\d+/i.test(solution.trim())
    ) {
      throw new Error(explainSolverError(solution));
    }

    const elapsedTime =
      ((Date.now() - startTime) / 1000).toFixed(2);

    self.postMessage({
      type: "success",
      solution: solution.trim(),
      elapsedTime
    });

  } catch (error) {
    self.postMessage({
      type: "error",
      message: error && error.message
        ? error.message
        : "Erreur inconnue pendant la résolution."
    });

  } finally {
    isBusy = false;
  }
};
