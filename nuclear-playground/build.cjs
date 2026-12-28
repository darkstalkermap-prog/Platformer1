// Bundle runtime assets for file://, itch.io embeds and offline play.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
function bundle(){
  const font = fs.readFileSync(path.join(__dirname,'../assets/Jersey10-Regular.ttf')).toString('base64');
  const css = read('style.css').replace('../assets/Jersey10-Regular.ttf','data:font/ttf;base64,'+font);
  return read('index.html')
    .replace('<link rel="stylesheet" href="style.css">', () =>
      '<!-- Jersey 10\n'+read('../assets/OFL.txt')+'\n-->\n<style>\n'+css+'\n</style>')
    .replace(/<script src="([\w.]+)"><\/script>/g, (_,file) =>
      '<script>\n'+read(file)+'\n</script>');
}
if(require.main===module){
  const name = process.argv[2] || 'Nuclear-Playground.html';
  fs.writeFileSync(name,bundle());
  console.log('Offline game written to '+name);
}
module.exports = bundle;
