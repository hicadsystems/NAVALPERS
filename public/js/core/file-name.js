/*
 * A Service Number ("NN/1234") inside a file name: the "/" (and "\") become "-", so the name is one file
 * ("NAVALPERS_Dossier_NN-1234.pdf") on every system. The server does the same (src/shared/file-name.js).
 */
export function fileSafe(text) {
  return String(text == null ? '' : text).replace(/[\\/]+/g, '-');
}
