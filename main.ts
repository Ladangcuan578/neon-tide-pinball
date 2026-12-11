// Neon Tide Pinball — the hand-in program for the make.fun bounty
// "Make the best pinball game" (best-pinball-game-20261208-1600).
//
// Node 22, standard library only. It copies this repository's game/ and
// screenshots/ into /output (or $MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the vendored make.fun library, so
// the sealed gate can check the entry and the judge can read it.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program is deterministic: two runs over the same repository write
// the same bytes, because it copies files and lets buildDossier summarise
// them; nothing here stamps a time or a random value into the output.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for a game entry: the dossier text is capped at
// 160 KiB, at most 4 screenshots of 256 KiB each, game/ holds at most 993
// files and directories and 48 MiB, and no path under game/ is longer than
// 1000 bytes. buildDossier refuses anything over them, so a bad entry
// fails here, loudly, before it is ever submitted.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });

  // Wipe the previous copy first, so a file deleted from the repository
  // cannot linger in the output and make two runs disagree.
  rmSync(join(outputDir, 'game'), { recursive: true, force: true });
  rmSync(join(outputDir, 'screenshots'), { recursive: true, force: true });

  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), {
      recursive: true,
    });
  }

  try {
    const dossier = buildDossier(outputDir, caps);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
    console.log(
      `Neon Tide Pinball handed in: ${outputDir}/dossier.json (${dossier.length} bytes)`,
    );
  } catch (err) {
    if (err instanceof DossierError) {
      // A refusal names the file and the cap it breaks; the grader keeps a
      // run's output, so this local run is where the maker reads it.
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handIn();
