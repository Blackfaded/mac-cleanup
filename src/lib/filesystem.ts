import { constants } from "node:fs";
import { access, lstat, realpath, rm } from "node:fs/promises";
import { homedir } from "node:os";
import { relative, resolve } from "node:path";

export const home = homedir();

export async function exists(path: string): Promise<boolean> {
	try {
		await access(path, constants.F_OK);
		return true;
	} catch {
		return false;
	}
}

export async function projectDirectory(path: string): Promise<string> {
	const resolvedHome = await realpath(home);
	let resolvedPath: string;
	try {
		resolvedPath = await realpath(path);
	} catch {
		throw new Error(`Project directory does not exist: ${path}`);
	}

	const pathFromHome = relative(resolvedHome, resolvedPath);
	if (
		pathFromHome === "" ||
		pathFromHome === ".." ||
		pathFromHome.startsWith("../")
	) {
		throw new Error(
			`Project directory must be below the current user's home directory: ${path}`,
		);
	}

	const stats = await lstat(resolvedPath);
	if (!stats.isDirectory() || stats.isSymbolicLink()) {
		throw new Error(`Project directory must be a real directory: ${path}`);
	}

	return resolvedPath;
}

/** Only removes explicit cache paths below the current user's home directory. */
export async function removeAllowedDirectory(path: string): Promise<void> {
	const resolvedHome = resolve(home);
	const resolvedPath = resolve(path);
	const pathFromHome = relative(resolvedHome, resolvedPath);
	if (
		pathFromHome === "" ||
		pathFromHome === ".." ||
		pathFromHome.startsWith("../")
	) {
		throw new Error(
			`Refusing to remove a path outside the home directory: ${path}`,
		);
	}

	const stats = await lstat(resolvedPath);
	if (!stats.isDirectory() || stats.isSymbolicLink()) {
		throw new Error(
			`Refusing to remove a non-directory or symbolic link: ${path}`,
		);
	}
	const resolvedRealHome = await realpath(resolvedHome);
	const expectedPath = resolve(resolvedRealHome, pathFromHome);
	if ((await realpath(resolvedPath)) !== expectedPath) {
		throw new Error(
			`Refusing to remove a path through a symbolic link: ${path}`,
		);
	}

	await rm(resolvedPath, { force: false, recursive: true });
}
