import test from 'node:test'
import assert from 'node:assert/strict'
import {safeVariation,randomizePanel} from '../../src/app/randomize-panel.js'

test('panel variations stay inside the authored interval and close to the current value',()=>{
  const original=Math.random
  try{
    for(const random of [0,.25,.5,.75,1]){
      Math.random=()=>random
      const value=safeVariation(50,0,100,.08)
      assert.ok(value>=0&&value<=100)
      assert.ok(Math.abs(value-50)<=8)
    }
    Math.random=()=>0
    assert.equal(safeVariation(-100,-100,100,.08),-100)
    Math.random=()=>1
    assert.equal(safeVariation(100,-100,100,.08),100)
  }finally{Math.random=original}
})

function makeCtx(tab,sub=''){
  const state={
    engine:'epic',
    pose:'fitted',
    amount:100,
    correctives:true,
    targets:{height:168},
    solved:{},
    head:{preset:'iris',values:{},expression:{},rawExpression:{}},
    look:{shade:'studio',eyeSource:'studio',hair:'none',showHair:false,hairColor:'#201c1b',browColor:'#352729',light:'studio',groom:{cut:'silk'}},
    digits:{left:{},right:{}},
    detail:{},
    dynamics:{weight:100,lateral:0,forward:0,gravity:100,softness:100,joints:100,spread:100,elasticity:100,inertia:60,damping:70,friction:70,feet:100,legs:100,torso:100,arms:100,hands:100},
    wardrobe:null
  }
  const notices=[]
  let routine='standard'
  let clip='Idle'
  const ctx={
    tab,sub,side:'both',s:state,
    model:{values:{height:168}},
    body:{
      controls:[{id:'height',metric:true,diagnostic:false,min:150,max:190}],
      head:{
        presets:{iris:{},lena:{},mira:{}},
        controls:[{id:'eyeScale',group:'Eyes',min:-1,max:1}],
        expressions:[{id:'eyeBlink',group:'Eyes',min:0,max:1}],
        expressionPresets:{smile:{values:{mouthSmile:1}},surprise:{values:{jawOpen:.4}}}
      },
      poses:{fitted:{},relaxed:{},aPose:{}}
    },
    bounds:{height:{min:155,max:185}},
    dynamics:{settings:()=>({...state.dynamics})},
    motion:{
      id:clip,template:routine,
      hasClip:id=>id==='Idle',
      selectClip:async id=>{clip=id},
      setRoutine:id=>{routine=id}
    },
    clothing:{showOutfit:()=>{}},
    setPose:id=>{state.pose=id},
    edit:fn=>fn(state),
    notify:msg=>notices.push(msg),
    notices,
    get routine(){return routine},
    get clip(){return clip}
  }
  return ctx
}

test('randomizePanel changes state in every section and key sub-tab',async()=>{
  const cases=[
    ['Body','Params',c=>c.s.targets.height!==168&&c.s.targets.height>=155&&c.s.targets.height<=185],
    ['Face','Shape',c=>c.s.head.preset!=='iris'],
    ['Face','Expression',c=>Object.keys(c.s.head.expression).length>0],
    ['Eyes','Iris',c=>c.s.look.eyeSides?.left?.eyeColor!=null&&c.s.look.eyeSides?.right?.eyeColor!=null],
    ['Eyes','Optics',c=>c.s.look.eyeSides?.left?.eyeIris!=null&&c.s.look.eyeSides?.left?.eyePupil!=null],
    ['Eyes','Shape',c=>c.s.head.values.eyeScale!=null],
    ['Eyes','Motion',c=>c.s.head.expression.eyeBlink!=null],
    ['Hair','Hairstyle',c=>c.s.look.showHair===true&&c.s.look.hairColor!=='#201c1b'&&c.s.look.groom.cut!=='silk'],
    ['Hair','Brows & lashes',c=>c.s.look.browColor!=='#352729'&&c.s.look.browDensity!=null],
    ['Hands','Shape',c=>c.s.detail.hands!=null],
    ['Hands','Pose',c=>Object.keys(c.s.digits.left).length>0],
    ['Feet','Shape',c=>c.s.detail.feet!=null],
    ['Feet','Pose',c=>Object.keys(c.s.digits.left).length>0],
    ['Style','Skin',c=>c.s.look.skin!=null],
    ['Style','Scene',c=>c.s.look.light!=='studio'&&c.s.look.keyPower!=null],
    ['Clothing','Outfit',c=>c.s.look.clothing===true&&c.s.wardrobe?.items?.some(i=>i.visible)],
    ['Pose','Preview',c=>c.s.pose!=='fitted'],
    ['Dynamics','Material',c=>c.s.dynamics.softness>=80&&c.s.dynamics.softness<=120],
    ['Animation','Library',c=>c.routine!=='standard'||c.clip!=='Idle']
  ]
  for(const [tab,sub,check] of cases){
    const ctx=makeCtx(tab,sub)
    const ok=await randomizePanel(ctx)
    assert.equal(ok,true,`${tab}/${sub} should return true`)
    assert.ok(check(ctx),`${tab}/${sub} should mutate expected fields`)
    assert.ok(ctx.notices[0]?.includes('randomized'),`${tab}/${sub} should notify success`)
  }
})

