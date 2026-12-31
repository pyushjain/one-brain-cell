import { action, distance, target } from './simulation.js'

const arms = ['left', 'right']
const heldGoal = g => g.items.find(o=>o.hand && o.kind===(g.stage===0?'alarm':'bread'))

// Match step() and useArm(). A carried item can reach the goal ahead of the body.
export function canReach(g) {
  const point=target(g)
  if (!point) return g.phase==='playing'
  const range=distance(point,g.body)
  switch (action(g)) {
    case 'talk': return range<2.6
    case 'shake': return range<2
    case 'jump': return range<(g.stage===2?1.6:1.8)
    case 'drop': {
      const item=heldGoal(g)
      return !!item && (range<1.9 || distance(point,item)<1.3)
    }
    default: return range<1.9
  }
}

const keys={walk:'WASD',left:'Q',right:'E',jump:'Space',talk:'F'}
const taps={walk:'Stick',left:'Left',right:'Right',jump:'Jump',talk:'Talk'}
const owners={walk:'legs',jump:'legs',talk:'head',left:'left',right:'right'}
const teammates={legs:'Legs',head:'Head',left:'Left arm',right:'Right arm'}

export function guidance(g,roles,touch) {
  const what=action(g), close=canReach(g)
  const goalHand=what==='drop' && close && heldGoal(g)?.hand
  const meal=what==='eat' && (g.stage===1 || g.task===2?'Drink':'Eat')
  const free=arms.filter(side=>!g.items.some(o=>o.hand===side))
  const labels={talk:meal || 'Talk'}
  for (const side of arms) {
    labels[side]=side===goalHand?'Drop':!free.includes(side)?'Throw':what==='shake'&&close?'Shake':'Grab'
  }
  function prompt(actions,description) {
    const mine=actions.filter(k=>roles.includes(owners[k]))
    if (!mine.length) {
      const who=actions.length===2?'Arms':teammates[owners[actions[0]]]
      return {labels,active:[],hint:'Teammate ('+who+') · '+description}
    }
    const controls=mine.map(k=>touch?(k==='talk'?labels.talk:taps[k]):keys[k]).join(' or ')
    return {labels,active:mine,hint:touch && controls===description?'Tap '+controls:controls+' · '+description}
  }
  if (g.phase!=='playing' || g.body.fall) return {labels,active:[],hint:'Getting back up…'}
  if (what==='grab' || what==='shake') {
    // Keep the first dumbbell when both hands are full.
    if (!free.length) return prompt(arms.filter(side=>!g.items.some(o=>o.hand===side && o.kind==='weight')),'Throw to free a hand')
  }
  if (!close) return prompt(['walk'],'Move to the arrow')
  switch (what) {
    case 'talk': return prompt(['talk'],'Say hello')
    case 'eat': return prompt(['talk'],meal)
    case 'drop': return prompt([goalHand],'Drop')
    case 'jump': return prompt(['jump'],'Jump')
    default: return prompt(free,what==='shake'?'Shake hands':'Grab')
  }
}
