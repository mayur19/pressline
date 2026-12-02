// Run in a child process with a different time zone and locale; prints
// the digest of the plain render set so the parent can compare.
import { plainSetDigest } from "./plainset.js";

process.stdout.write(JSON.stringify(plainSetDigest()) + "\n");
