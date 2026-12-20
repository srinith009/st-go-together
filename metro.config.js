const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.resolver.blockList = [/[\\/]server[\\/].*/, /.*\.db(-wal|-shm|-journal)?$/, /.*build-log\.txt$/];
module.exports = config;
