import { Button } from '../ui/Button.jsx'
import { nav } from '../../constants/routes.js'

export function BottomNavigation({ modal, view, navigate }) {
  return (
    <nav aria-label="Main navigation" className="row">
      {nav.map(([name, Icon], j) => (
        <Button
          key={name}
          className={'nav' + j}
          aria-current={(modal || view) === name ? 'page' : undefined}
          onClick={() => navigate(name)}
        >
          <Icon size={18} />
          <span>{name}</span>
          <em>{['Match', 'Ask', 'Predict', 'Ranks', 'Chat'][j]}</em>
        </Button>
      ))}
    </nav>
  )
}
