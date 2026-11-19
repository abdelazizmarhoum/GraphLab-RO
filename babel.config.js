// babel.config.js
// Configuration Babel partagée par Metro (application) et Jest (tests).
// `babel-preset-expo` gère le JSX, les modules ES et la transpilation RN ;
// en environnement de test il convertit aussi les imports en CommonJS.

module.exports = function (api) {
  api.cache(true);

  return {
    presets: ['babel-preset-expo'],
  };
};
