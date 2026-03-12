const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');

module.exports = {
  entry: {
    popup: './src/popup.ts',
    options: './src/options.ts',
    content: './src/content.ts',
    background: './src/background.ts',
    upload: './src/upload.ts',
    profile: './src/profile.ts',
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
    ],
  },
  resolve: {
    extensions: ['.tsx', '.ts', '.js'],
  },
  output: {
    filename: '[name].js',
    path: path.resolve(__dirname, 'dist'),
  },
  plugins: [
    new CleanWebpackPlugin(),
    new CopyPlugin({
      patterns: [
        { from: 'manifest.json', to: 'manifest.json' },
        { from: 'popup.html', to: 'popup.html' },
        { from: 'options.html', to: 'options.html' },
        { from: 'upload.html', to: 'upload.html' },
        { from: 'profile.html', to: 'profile.html' },
        { from: 'popup.css', to: 'popup.css' },
        { from: 'icons', to: 'icons' },
        { from: 'lib', to: 'lib' },
      ],
    }),
  ],
  devtool: 'source-map',
};
