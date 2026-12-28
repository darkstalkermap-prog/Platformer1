// Package the same classic scripts, stylesheet, font and license for offline play.
const fs = require('node:fs');
const path = require('node:path');

function bundle() {
  const read = filename => fs.readFileSync(path.join(__dirname, filename), 'utf8');
  const font = fs.readFileSync(path.join(__dirname, 'assets/Jersey10-Regular.ttf')).toString('base64');
  const css = read('style.css').replace('assets/Jersey10-Regular.ttf', 'data:font/ttf;base64,' + font);
  return read('index.html')
    .replace('<link rel="stylesheet" href="style.css">', () =>
      '<!-- Jersey 10\n' + read('assets/OFL.txt') + '\n-->\n<style>\n' + css + '\n</style>')
    .replace(/<script src="([\w.]+)"><\/script>/g, (_, file) =>
      '<script>\n' + read(file) + '\n</script>');
}
if (require.main === module) {
  const output = process.argv[2] || 'Paper-Route.html';
  fs.writeFileSync(output, bundle());
  console.log('Offline game written to ' + output);
}
module.exports = bundle;
