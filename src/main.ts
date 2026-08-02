import { createApp } from 'vue'
import App from './App.vue'
import { createVuetify } from 'vuetify'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import './styles/main.css'

const vuetify = createVuetify({
  theme: {
    defaultTheme: 'spreadLab',
    themes: {
      spreadLab: {
        dark: true,
        colors: {
          background: '#0e1216',
          surface: '#171d24',
          primary: '#3d8b7a',
          secondary: '#5b6b8c',
          accent: '#c4a35a',
          error: '#c45c4a',
          info: '#5b8a9c',
          success: '#3d8b7a',
          warning: '#d4a017',
        },
      },
    },
  },
  defaults: {
    VBtn: {
      style: 'text-transform: none; letter-spacing: 0.01em;',
    },
    VSlider: {
      color: 'primary',
    },
  },
})

createApp(App).use(vuetify).mount('#app')
