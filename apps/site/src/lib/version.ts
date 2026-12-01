/** The release this site was built from: the shared version (`just version`, ADR 0024). */
import pkg from "../../package.json";

export const VERSION: string = pkg.version;
