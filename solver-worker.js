
"use strict";

// CubeJS 1.3.2
importScripts(
  "https://cdn.jsdelivr.net/npm/cubejs@1.3.2/lib/cube.js"
);

importScripts(
  "https://cdn.jsdelivr.net/npm/cubejs@1.3.2/lib/solve.js"
);

let solverInitialized = false;
let isBusy = false;

function sendStatus(message, progress) {
  self.postMessage({
    type: "status",
    message,
    progress
  });
}

// Vérifie qu'un tableau contient une permutation valide.
function isValidPermutation(values, size) {
  if (!Array.isArray(values) && !ArrayBuffer.isView(values)) {
    return false;
  }

  if (values.length !== size) {
    return false;
  }

  const seen = new Set();

  for (const value of values) {
    if (
      !Number.isInteger(value) ||
      value < 0 ||
      value >= size ||
      seen.has(value)
    ) {
      return false;
    }

    seen.add(value);
  }

  return seen.size === size;
}

// Calcule la parité d'une permutation.
function permutationParity(values) {
  let inversions = 0;

  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      if (values[i] > values[j]) {
        inversions++;
      }
    }
  }

  return inversions % 2;
}

// Vérification physique du cube.
function validatePhysicalCube(cube) {
  const state = cube.toJSON();

  const cp = Array.from(state.cp);
  const co = Array.from(state.co);
  const ep = Array.from(state.ep);
  const eo = Array.from(state.eo);

  // Vérification des permutations.
  if (!isValidPermutation(cp, 8)) {
    throw new Error(
      "Les coins ne forment pas une configuration valide. " +
      "Vérifie la saisie des couleurs."
    );
  }

  if (!isValidPermutation(ep, 12)) {
    throw new Error(
      "Les arêtes ne forment pas une configuration valide. " +
      "Vérifie la saisie des couleurs."
    );
  }

  // Vérification des dimensions.
  if (co.length !== 8 || eo.length !== 12) {
    throw new Error(
      "La structure interne du cube est incorrecte."
    );
  }

  // Somme des orientations des coins : multiple de 3.
  let cornerOrientation = 0;

  for (const value of co) {
    if (!Number.isInteger(value) || value < 0 || value > 2) {
      throw new Error(
        "Orientation de coin invalide."
      );
    }

    cornerOrientation += value;
  }

  if (cornerOrientation % 3 !== 0) {
    throw new Error(
      "Cube impossible : orientation des coins incohérente. " +
      "Vérifie les couleurs des coins."
    );
  }

  // Somme des orientations des arêtes : paire.
  let edgeOrientation = 0;

  for (const value of eo) {
    if (!Number.isInteger(value) || value < 0 || value > 1) {
      throw new Error(
        "Orientation d'arête invalide."
      );
    }

    edgeOrientation += value;
  }

  if (edgeOrientation % 2 !== 0) {
    throw new Error(
      "Cube impossible : orientation des arêtes incohérente. " +
      "Vérifie les couleurs des arêtes."
    );
  }

  // La parité des coins et des arêtes doit être identique.
  if (permutationParity(cp) !== permutationParity(ep)) {
    throw new Error(
      "Cube impossible : les permutations des coins et des " +
      "arêtes ne sont pas compatibles. Vérifie la saisie."
    );
  }

  return true;
}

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

    // 1. Vérification de la chaîne.
    if (
      typeof facelets !== "string" ||
      facelets.length !== 54
    ) {
      throw new Error(
        "Le cube doit contenir exactement 54 cases."
      );
    }

    if (/[^URFDLB]/.test(facelets)) {
      throw new Error(
        "Certaines couleurs ne sont pas reconnues."
      );
    }

    // 2. Vérification des centres et du nombre de couleurs.
    const expectedCenters = "URFDLB";
    const counts = {
      U: 0,
      R: 0,
      F: 0,
      D: 0,
      L: 0,
      B: 0
    };

    for (let i = 0; i < 54; i++) {
      counts[facelets[i]]++;
    }

    for (const face of expectedCenters) {
      if (counts[face] !== 9) {
        throw new Error(
          "La face " + face + " apparaît " +
          counts[face] + " fois au lieu de 9."
        );
      }
    }

    for (let i = 0; i < 6; i++) {
      if (facelets[i * 9 + 4] !== expectedCenters[i]) {
        throw new Error(
          "Le centre de la face " +
          expectedCenters[i] + " est incorrect."
        );
      }
    }

    // 3. Initialisation unique du moteur.
    if (!solverInitialized) {
      sendStatus(
        "Préparation des tables du moteur...",
        20
      );

      Cube.initSolver();

      solverInitialized = true;
    }

    // 4. Construction de la configuration.
    sendStatus(
      "Analyse des pièces du Rubik's Cube...",
      70
    );

    const cube = Cube.fromString(facelets);

    // 5. Validation physique.
    sendStatus(
      "Vérification des coins et des arêtes...",
      80
    );

    validatePhysicalCube(cube);

    // 6. Recherche de la solution.
    sendStatus(
      "Configuration valide. Recherche de la solution...",
      90
    );

    const solution = cube.solve();

    if (typeof solution !== "string") {
      throw new Error(
        "Le moteur n'a pas retourné de solution valide."
      );
    }

    // 7. Vérification interne du résultat.
    const verificationCube = cube.clone();

    if (solution.trim()) {
      verificationCube.move(solution);
    }

    if (!verificationCube.isSolved()) {
      throw new Error(
        "La solution calculée n'a pas passé la vérification finale."
      );
    }

    const elapsedTime =
      ((Date.now() - startTime) / 1000).toFixed(2);

    self.postMessage({
      type: "success",
      solution,
      elapsedTime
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
