export function start(test) {
  return {test, runs:test ? 186 : 254, wickets:test ? 8 : 6, left:test ? 24 : 18,
    striker:0, partner:1, players:['R. Mehra','A. Nair','K. Dev','V. Shah','J. Rai'].map((name,i) =>
      ({name, runs:[42,13,0,0,0][i], balls:[test ? 113 : 36,test ? 57 : 11,0,0,0][i]})),
    history:[], dots:0, end:''}
}

export function delivery(match, random = Math.random) {
  const line = random()
  const x = line < .38 ? (random()-.5)*.24 : line < .77 ? .27+random()*.28 : -.24-random()*.21
  const bounce = 2 + random()*5
  const speed = 124 + Math.floor(random()*21)
  return {x, bounce, speed, duration: 1.52-(speed-124)*.01,
    height: .18 + (bounce-2)*.15, swing:(random()-.5)*.42}
}

// Input is timed against the start of the downswing, before physical contact.
export const lead = .26
export const windowSeconds = .35

export function resolve(ball, shot) {
  const straight = Math.abs(ball.x) < .14
  if (!shot || shot.type === 'Leave') {
    return straight && ball.height < .73 ? ['W','Bowled'] : [0,'Left alone']
  }
  const error = Math.abs(shot.offset)
  const wrongSide = ball.x * shot.aim < -.18
  if (shot.type === 'Defend') {
    if (ball.x > .43 && error > .28) return ['W','Edge to keeper']
    return [0,'Solid defence']
  }
  const loft = shot.type === 'Loft'
  const quality = error + (wrongSide ? .17 : 0) +
    (shot.aim === 0 && !straight ? .05 : 0)
  if (loft && quality > .29) return ['W','Caught in the deep']
  if (wrongSide && quality > .52) return ['W','Caught behind']
  if (quality <= .135) return [loft ? 6 : 4,'Perfect timing']
  if (quality <= .235) return [2,'In the gap']
  if (quality <= .41 || (!wrongSide && !loft)) return [1,shot.queued ? 'Guided single' : 'Quick single']
  return [0,'Straight to cover']
}

export function score(m, result) {
  if (m.end) return
  m.left--
  m.history.push(result)
  const batter = m.players[m.striker]
  batter.balls++
  m.dots = result===0 ? m.dots+1 : 0
  if (result==='W') {
    m.wickets++
    if (m.wickets<10) m.striker = m.wickets-(m.test ? 8 : 6)+1
  } else {
    batter.runs+=result
    m.runs+=result
  }
  if ((result===1) !== (m.left%6===0)) [m.striker,m.partner]=[m.partner,m.striker]
  if (!m.test && m.runs>=281) m.end='Chase complete'
  else if (m.wickets===10 || !m.left) {
    if (m.test) m.end=m.wickets===10 ? 'All out · Test lost' : 'Stumps · Test drawn'
    else m.end=m.runs===280 ? 'Match tied' : 'Lost by '+(280-m.runs)+' runs'
  }
}
