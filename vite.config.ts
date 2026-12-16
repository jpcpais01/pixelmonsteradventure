import {defineConfig} from 'vite'

// Stable artwork can stay in the browser's HTTP cache across gameplay changes.
export default defineConfig({
  build:{
    rolldownOptions:{
      output:{
        codeSplitting:{
          groups:[{name:'creature-art',test:/src\/(eastCreatures|eastPortraits|starterPortraits|wildPortraits|pixels)\.ts$/}]
        }
      }
    }
  }
})
