import type { RootState } from "@react-three/fiber";

let still: HTMLCanvasElement | null = null;

/** Lays a copy of the current frame over the canvas, so that whatever changes underneath can't be seen yet. */
export function holdFrame({ gl, scene, camera }: RootState) {
  still?.remove();
  // The canvas can only be copied straight after it has been drawn.
  gl.render(scene, camera);
  const copy = document.createElement("canvas");
  copy.width = gl.domElement.width;
  copy.height = gl.domElement.height;
  copy.getContext("2d")?.drawImage(gl.domElement, 0, 0);
  copy.className = "stage-fade";
  copy.setAttribute("aria-hidden", "true");
  gl.domElement.after(copy);
  still = copy;
  // Never leaves a frozen picture behind if the new view doesn't turn up.
  setTimeout(() => fade(copy), 4000);
}

function fade(copy: HTMLCanvasElement) {
  copy.style.opacity = "0";
  setTimeout(() => copy.remove(), 900);
}

/** Dissolves the held frame into what is now underneath. */
export function releaseFrame({ gl, scene, camera }: RootState) {
  const copy = still;
  if (!copy) return;
  still = null;
  // New textures go to the graphics card the first time they are drawn, which stalls the page. Draw them now,
  // under the held frame, or the stall would swallow the fade.
  gl.render(scene, camera);
  requestAnimationFrame(() => requestAnimationFrame(() => fade(copy)));
}
