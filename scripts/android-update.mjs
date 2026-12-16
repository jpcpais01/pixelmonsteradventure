// Build the download branch without switching the working tree or pushing.
// The feed points at an immutable commit, keeping in-progress downloads
// consistent even when a new release is published.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const apk='android/app/build/outputs/apk/release/app-release.apk'
const run=(cmd,args,input)=>execFileSync(cmd,args,{input,encoding:'utf8'}).trim()
const git=(...args)=>run('git',args)
const {version}=JSON.parse(readFileSync('package.json','utf8'))
const meta=run('aapt',['dump','badging',apk])
const code=version.split('.').reduce((n,x)=>n*1000+Number(x),0)
assert.ok(meta.startsWith(`package: name='com.jpcpais.wildkin' versionCode='${code}' versionName='${version}' `),'Incorrect package or version')
const cert=run('apksigner',['verify','--print-certs',apk])
assert.ok(cert.includes('certificate SHA-256 digest: 3b4870a5bacedc93fd3ebc0b6724301d90a904eddbd8e9f5c8ddd1ecc506ce97'),'Wrong Wildlands signing certificate')
run('zipalign',['-c','-P','16','4',apk])
git('fetch','--quiet','origin','refs/heads/android-downloads')
const parent=git('rev-parse','FETCH_HEAD')
if(git('ls-tree','--name-only',parent,'update.properties')){
  const old=git('show',parent+':update.properties').match(/^version=(.*)$/m)[1]
  assert.ok(code>old.split('.').reduce((n,x)=>n*1000+Number(x),0),'Increase the version before publishing')
}

const data=readFileSync(apk)
const hash=createHash('sha256').update(data).digest('hex')
const blob=run('git',['hash-object','-w','--stdin'],data)
const files=`100644 blob ${blob}\tWildkin.apk\n100644 blob ${blob}\tWildlands.apk\n`
const commit=(prev,list,title)=>{
  const tree=run('git',['mktree'],list)
  return git('commit-tree',tree,'-p',prev,'-m',title)
}
const revision=commit(parent,files,`Wildlands ${version} signed Android package`)
const feed=`version=${version}\nrevision=${revision}\nbytes=${data.length}\nsha256=${hash}\n`
const manifest=run('git',['hash-object','-w','--stdin'],feed)
const tip=commit(revision,files+`100644 blob ${manifest}\tupdate.properties\n`,`Publish Wildlands ${version} update metadata`)
console.log(feed)
console.log(`git push origin ${tip}:refs/heads/android-downloads`)
