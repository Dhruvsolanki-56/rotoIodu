module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Reanimated 4 moved its worklets transform into react-native-worklets.
    // This plugin must remain last in the list.
    plugins: ['react-native-worklets/plugin'],
  };
};
