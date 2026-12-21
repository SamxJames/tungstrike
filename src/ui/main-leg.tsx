import './styles.css'
import { Leg } from './Leg.tsx'
import { LinkBanner } from './LinkBanner.tsx'
import { mountApp } from './crash.tsx'

mountApp(
  <>
    <LinkBanner />
    <Leg />
  </>,
  document.getElementById('app')!,
)
