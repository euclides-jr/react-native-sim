const { os } = require("./platform.cjs");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const extensions = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".cjs"];
const images = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp"]);

function isFile(filename) {
  return fs.existsSync(filename) && fs.statSync(filename).isFile();
}

function inside(directory, filename) {
  const relative = path.relative(directory, filename);

  return (
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

function createLoader(rootDir) {
  const root = path.resolve(rootDir);
  const configFile = path.join(root, "react-native-sim.config.cjs");
  const config = isFile(configFile) ? require(configFile) : {};

  if (!config || typeof config !== "object" || Array.isArray(config))
    throw new Error(`Invalid loader configuration: ${configFile}`);
  for (const key of Object.keys(config)) {
    if (!["aliases", "assets"].includes(key))
      throw new Error(`Unsupported loader option '${key}' in ${configFile}`);
  }

  const aliases = config.aliases === undefined ? {} : config.aliases;
  const assets = config.assets === undefined ? [] : config.assets;

  if (!aliases || typeof aliases !== "object" || Array.isArray(aliases))
    throw new Error(`aliases must be an object in ${configFile}`);
  for (const [name, target] of Object.entries(aliases)) {
    if (
      !name ||
      name.startsWith(".") ||
      name.startsWith("/") ||
      name.endsWith("/") ||
      typeof target !== "string" ||
      !target.startsWith("./") ||
      !inside(root, path.resolve(root, target))
    )
      throw new Error(`Invalid alias '${name}' in ${configFile}`);
  }

  if (
    !Array.isArray(assets) ||
    assets.some((extension) => !images.has(extension))
  )
    throw new Error(
      `assets must list supported image extensions in ${configFile}`,
    );

  function local(filename) {
    return (
      inside(root, filename) &&
      !filename.split(path.sep).includes("node_modules")
    );
  }

  function prepare(request, basedir) {
    let filename;

    for (const name of Object.keys(aliases).sort(
      (a, b) => b.length - a.length,
    )) {
      if (request === name || request.startsWith(`${name}/`)) {
        const target = path.resolve(root, aliases[name]);

        filename = path.resolve(target, `.${request.slice(name.length)}`);
        if (!inside(target, filename))
          throw new Error(`Alias '${name}' cannot escape ${target}`);
        break;
      }
    }

    if (!filename && (request.startsWith(".") || path.isAbsolute(request)))
      filename = path.resolve(basedir, request);
    if (!filename || !local(filename)) return request;
    if (path.extname(filename)) return filename;
    for (const base of [filename, path.join(filename, "index")]) {
      for (const suffix of [`.${os}`, ".native", ""]) {
        for (const extension of extensions) {
          const candidate = `${base}${suffix}${extension}`;

          if (isFile(candidate)) return candidate;
        }
      }
    }

    return filename;
  }

  function checkAsset(filename, navigation = false) {
    const extension = path.extname(filename).toLowerCase();

    if (!images.has(extension)) return false;
    if (!navigation && (!local(filename) || !assets.includes(extension)))
      throw new Error(
        `Image asset '${filename}' needs an explicit assets entry in ${configFile}`,
      );

    return true;
  }

  function nativeEntry(request, resolved) {
    if (
      request.startsWith(".") ||
      path.isAbsolute(request) ||
      request.startsWith("node:")
    )
      return resolved;
    let directory = path.dirname(resolved);

    while (directory !== path.dirname(directory)) {
      const manifest = path.join(directory, "package.json");

      if (isFile(manifest)) {
        const pkg = JSON.parse(fs.readFileSync(manifest, "utf8"));

        if (
          pkg.name === request &&
          !pkg.exports &&
          pkg["react-native"] !== undefined
        ) {
          if (typeof pkg["react-native"] !== "string")
            throw new Error(
              `Unsupported react-native entry map in ${manifest}`,
            );
          const entry = path.resolve(directory, pkg["react-native"]);

          if (!inside(directory, entry))
            throw new Error(`react-native entry escapes ${manifest}`);

          return entry;
        }

        if (pkg.name !== undefined) return resolved;
      }

      directory = path.dirname(directory);
    }

    return resolved;
  }

  function explain(error, request, importer) {
    error.message = `[react-native-sim platform=${os}] Cannot load '${request}' from '${importer}'. Check ${configFile}. ${error.message}`;

    return error;
  }

  return { prepare, checkAsset, nativeEntry, explain };
}

function assetSource(filename) {
  return `module.exports = ${JSON.stringify({ uri: pathToFileURL(filename).href })};`;
}

module.exports = { createLoader, assetSource };
