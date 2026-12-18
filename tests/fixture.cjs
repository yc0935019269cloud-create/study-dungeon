const fs=require('node:fs'),vm=require('node:vm')
const scope={window:{},Dungeon:require('../core/engine.js'),t:()=> 'Test'}
vm.runInNewContext(fs.readFileSync(__dirname+'/../web/adventure.js','utf8'),scope)
module.exports=JSON.parse(JSON.stringify(scope.window.Adventure.random()))
if(require.main===module)process.stdout.write(JSON.stringify(module.exports))