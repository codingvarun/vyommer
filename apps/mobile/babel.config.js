module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['.'],
          extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
          alias: {
            '@design-system': '../../packages/design-system/index',
            '@shared': '../../packages/shared-types',
          },
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};
