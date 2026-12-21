import './styles.css'
import { Lab } from './Lab.tsx'
import { mountApp } from './crash.tsx'

mountApp(<Lab />, document.getElementById('app')!)
