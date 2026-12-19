const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// 1. Watch all files within the monorepo
config.watchFolders = [...(config.watchFolders || []), workspaceRoot];

// 2. Let Metro know where to resolve packages and in what order
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Resolve the mobile workspace's peer versions once, whether local or hoisted.
// Pass package directories so Metro still selects the platform-specific entry.
const sharedPeers = new Map(
  ['react-native-safe-area-context', 'react-native-svg', 'react', 'react-native'].map(name => [
    name, path.dirname(require.resolve(`${name}/package.json`, { paths: [projectRoot] })),
  ])
);

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName === './index' ||
    moduleName === 'index' ||
    moduleName === './apps/mobile/index' ||
    moduleName.endsWith('/index') ||
    moduleName.endsWith('index.js')
  ) {
    if (context.originModulePath === workspaceRoot || context.originModulePath === `${workspaceRoot}/.` || context.originModulePath === projectRoot) {
      return {
        type: 'sourceFile',
        filePath: path.resolve(projectRoot, 'index.js'),
      };
    }
  }

  return context.resolveRequest(context, sharedPeers.get(moduleName) ?? moduleName, platform);
};

module.exports = withNativeWind(config, {
  // apps/mobile/tsconfig.json already includes the tracked nativewind-env.d.ts.
  // Config readers such as Knip can load Metro from the repository root.
  disableTypeScriptGeneration: true,
  input: './global.css',
  configPath: path.resolve(__dirname, 'tailwind.config.js'),
});
