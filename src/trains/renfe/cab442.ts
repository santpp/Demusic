import * as T from 'three';
import type { CabAction, CabState, Quality } from '../../types';
import { CabKit, dialFace, driverSeat, lampSty } from './cabkit';
import { Build, E, makeUniforms, st, text } from './kit';
import { C } from './parts';

// Layout from the day and night 442frontal views. Panel dimensions are estimates in metres.
export function cab442(q: Quality) {
  const u = makeUniforms(), K = new CabKit(u,q), o = K.o, A = K.atlas;
  const enamel = st(0x364442,.56,.12,E.cab), dark = st(0x181d20,.44,.12,E.cab),
    nickel = st(0xb3aba0,.36,.52,E.cab), cream = st(0xdacdb1,.62,0,E.cab),
    blue = st(0x255365,.53,.2,E.cab), rubber = st(0x151617,.67,0,E.cab);
  const screw = (x:number,y:number) => {
    o.cyl(x,y,.007,.005,.006,'z',nickel,8);
    o.cbox(x,y,.0105,.007,.0015,.001,dark);
  };
  driverSeat(o,.55,1.08,-7.65,rubber,.56);
  o.rbox(0,1.58,-8.49,2.24,.56,.55,.04,enamel,2);
  o.rbox(0,1.795,-8.37,2.24,.082,.685,.035,dark,3);
  o.rbox(0,1.834,-8.37,2.22,.034,.65,.012,enamel,2);
  for(const x of [-1.04,-.165,.165,1.04]) o.cbox(x,2.51,-8.72,.059,1.13,.052,cream);
  for(const x of [-.61,.61]) {
    o.cbox(x,3,-8.712,.87,.054,.047,dark);
    o.cbox(x,1.994,-8.725,.88,.036,.042,rubber);
  }
  // Mechanical speed recorder, suspended from the right window post.
  K.panel(.955,2.78,-8.54,0,-.32,m=>{
    o.rbox(0,0,-.074,.243,.33,.15,.025,blue,3);
    o.rbox(0,.035,.002,.209,.213,.015,.013,dark,2);
    K.dial(m,0,.035,.093,dialFace(A,{max:90,step:10,minor:2,label:'km/h',bg:'#eae0c9',fg:'#172022',red:40,px:300}),[{val:s=>s.speed/90}]);
    K.legend('HASLER  ·  442-001',0,-.118,.155,.026,'#e1d6b7','#161a19',E.dial,.004);
    for(const x of [-.101,.101]) for(const y of [-.14,.145]) screw(x,y);
    o.cyl(0,-.284,-.056,.054,.245,'y',blue,14);
    o.cyl(0,-.415,-.056,.04,.027,'y',nickel,14);
    o.cyl(0,-.525,-.056,.019,.21,'y',dark,12);
  });
  const instrument = (pose:T.Matrix4,x:number,unit:string,max:number,value:(s:CabState)=>number) => {
    o.rbox(x,0,.006,.094,.21,.019,.008,dark,2);
    const scale=A.add(100,256,g=>{
      const paper=g.createLinearGradient(0,0,100,0);
      paper.addColorStop(0,'#999a8a');paper.addColorStop(.45,'#f1ead6');paper.addColorStop(1,'#aaa894');
      g.fillStyle=paper;g.fillRect(0,0,100,256);
      text(g,unit,50,21,19,'#222520');
      for(let i=0;i<=20;i++){
        const y=223-8.8*i;
        g.fillStyle='#252721';g.fillRect(65,y,i%4?10:21,2);
        if(i%4===0) text(g,String(max*i/20),37,y,16,'#222520');
      }
    });
    K.label(x,0,.076,.187,scale,E.dial,.016);
    const b=new Build();
    b.cbox(0,0,0,.069,.004,.004,st(0xb3271b,.4,0,E.cab));
    K.mover(b,pose.clone().multiply(new T.Matrix4().makeTranslation(x,0,.019)),(mesh,s,k)=>{
      mesh.position.y+=(-.069+.129*T.MathUtils.clamp(value(s),0,1)-mesh.position.y)*k;
    });
  };
  K.panel(.563,1.939,-8.5,.87,0,m=>{
    o.rbox(0,0,-.038,1.08,.295,.076,.018,enamel,2);
    instrument(m,-.233,'km/h',50,s=>s.speed/50);
    instrument(m,-.131,'A',500,s=>s.sys.breaker?Math.abs(s.effort):0);
    instrument(m,.438,'V',2000,s=>s.lineVolts/2000);
    for(const [x,title] of [[.028,'TUBERÍA'],[.249,'CILINDRO']] as const){
      o.cyl(x,0,.004,.102,.008,'z',nickel,24);
      for(let j=0;j<8;j++) screw(x+.093*Math.cos(j*Math.PI/4),.093*Math.sin(j*Math.PI/4));
      K.dial(m,x,0,.078,dialFace(A,{max:10,step:2,minor:.5,label:'bar',sub:title,bg:'#202e37',red:8}),
        x<.1?[{val:s=>s.brakePipe/10},{val:s=>s.mainRes/10}]:[{val:s=>s.brakeCyl/10}]);
    }
    for(const [x,t] of [[-.182,'VELOCIDAD  ·  INTENSIDAD'],[.028,'TREN'],[.249,'FRENO'],[.438,'LÍNEA']] as const)
      K.legend(t,x,.12,x<0?.195:.09,.019,'#262625','#c8bc9c');
    K.ring(m,-.463,.066,.021,'BOCINA','horn',null,0x35668a);
    K.ring(m,-.371,.066,.021,'ARENA','sand',E.lSand,0xf55c35);
    K.rotary(m,-.415,-.063,.028,'INVERSOR',['AT','0','AD'],s=>s.reverser+1,'reverser');
  });
  // Seven independent toggle handles share a comb with engraved divisions.
  K.panel(.66,1.87,-8.235,1.32,0,m=>{
    o.rbox(0,0,-.005,.673,.163,.043,.018,dark,2);
    const toggles:[string,CabAction,(s:CabState)=>boolean][]=[
      ['BATERÍA','battery',s=>s.sys.battery],['PANTO','panto',s=>s.sys.panto],
      ['DISYUNTOR','breaker',s=>s.sys.breaker],['COMPRESOR','compressor',s=>s.sys.compressor],
      ['FAROS','lights',s=>s.headlights],['LIMPIA','wipers',s=>s.wipers],['CABINA','cabLight',s=>s.cabLight]
    ];
    toggles.forEach(([label,action,on],i)=>{
      const x=(i-3)*.092;
      o.cbox(x,0,.018,.082,.147,.006,enamel);
      o.cbox(x,0,.022,.021,.081,.006,rubber);
      o.cyl(x,0,.025,.017,.011,'z',nickel,12);
      K.legend(label,x,-.057,.078,.018,'#211d19','#d3c8ac',E.dial,.022);
      const b=new Build();
      b.cyl(0,0,.036,.005,.069,'z',nickel,8);
      b.cyl(0,0,.071,.011,.036,'z',rubber,10,.014);
      K.mover(b,m.clone().multiply(new T.Matrix4().makeTranslation(x,0,.031)),(mesh,s,k)=>{
        mesh.rotation.x+=((on(s)?-.54:.54)-mesh.rotation.x)*k;
      });
      K.hit(m,x,0,.06,.086,.14,.114,action);
    });
  });
  K.panel(-.53,1.925,-8.492,.88,0,m=>{
    o.rbox(0,0,-.046,.99,.276,.092,.02,enamel,2);
    K.legend('RENFE     9-442-001-4',0,.106,.29,.031);
    const row:[string,CabAction,number,number][]=[
      ['P. IZQ.','doorsL',E.lDoorL,0xf1ad26],['CERRAR','doorsClose',E.lLocked,0x16c467],
      ['P. DCHA.','doorsR',E.lDoorR,0xf1ad26],['ALARMA','asfaAck',E.lAck,0xf8a728],
      ['REARME','rearm',E.lRearm,0xcb201d],['F. ESTAC.','parking',E.lPark,0xd73020]];
    row.forEach(([t,a,k,c],i)=>K.push(m,-.39+i*.126,0,.092,.062,t,a,{led:k,color:c}));
    K.mushroom(m,.39,0,.044);
    K.legend('EMERGENCIA',.39,-.092,.157,.025);
  });
  // Gooseneck reading lamp and controller with a ball grip.
  o.tube([[.1,2,-8.58],[.1,2.14,-8.58],[.14,2.2,-8.58],[.2,2.24,-8.58]],.012,dark,6,9);
  o.cyl(.224,2.217,-8.58,.06,.087,'y',dark,16,.028, false);
  o.cyl(.224,2.17,-8.58,.05,.009,'y',cream,12);
  o.rbox(.142,1.87,-8.231,.22,.036,.26,.014,dark,2);
  o.cbox(.142,1.891,-8.231,.043,.009,.222,rubber);
  const lever = new Build();
  lever.cyl(0,.1,0,.014,.2,'y',nickel,12);
  lever.geo(new T.SphereGeometry(.052,16,10),dark,0,.203,0);
  K.mover(lever,new T.Matrix4().makeTranslation(.142,1.87,-8.231),(mesh,s,k)=>{
    mesh.rotation.x+=((s.emergency?.53:-s.lever*.48)-mesh.rotation.x)*k;
  });
  K.hit(new T.Matrix4(),.142,2.053,-8.231,.109,.131,.119,'lever');
  K.pedal(.55,1.15,-8.13);
  const arm=new Build();
  arm.rod([0,0,0],[0,-.68,0],.011,dark,6);
  arm.rod([.032,0,0],[.032,-.68,0],.005,dark,5);
  arm.cbox(0,-.65,0,.016,.47,.026,rubber);
  let phase=0;
  K.mover(arm,new T.Matrix4().makeTranslation(.56,2.98,-8.681),(mesh,s,k)=>{
    mesh.rotation.z+=((s.wipers && s.sys.battery?.87*Math.sin(phase):-.66)-mesh.rotation.z)*k;
  });
  K.finish();
  const e=u.uE.value;
  return {group:K.group,update(dt:number,s:CabState){
    phase+=dt*(s.sys.wipers===2?5:3);
    e[E.dial]=s.sys.battery?.22+.45*s.night:0;
    e[E.cab]=s.cabLight?.25:.035;
    e[E.lDoorL]=+!!s.doors[0];e[E.lDoorR]=+!!s.doors[1];e[E.lLocked]=+s.doorsLocked;
    e[E.lAck]=+s.sys.asfaAlert;e[E.lRearm]=+s.sys.tripped;e[E.lPark]=+s.sys.parking;e[E.lSand]=+s.sys.sand;
    K.tick(dt,s);
  }};
}
