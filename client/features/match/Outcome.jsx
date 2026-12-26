const label = {
  Wd: 'Wide',
  Nb: 'No ball',
  W: 'Wicket',
  0: 'Dot ball',
  1: 'Single',
  2: 'Two runs',
  3: 'Three runs',
  4: 'FOUR',
  6: 'SIX',
}
export function Outcome({ value }) {
  return (
    <span className={'outcome o' + value} title={label[value]} aria-label={label[value]}>
      {value}
    </span>
  )
}
