// (16/12) Carte « Prévu aujourd'hui » de Séances (Premium) : prévu (avec cardio), prochaine séance, faite, en cours
const DA="localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const GO="switchView('seances',document.querySelectorAll('.bni')[1])";
const D="var T=todayStr();DB.plan={};DB.prepared=null;DB.logs=(DB.logs||[]).filter(function(l){return l.date<T});DB.logs.push({id:7001,date:rankAddDays(T,-2),time:'18:00',sessions:['s1'],duration_min:62});";
const P="var w=planWd(T);";
module.exports=[
  // 19/12 : un mercredi sans salle → « Routine maison du jour » sous la carte
  ['c_today_maison',[DA,"todayStr=function(){return '2026-12-23';};"+D+P+"DB.plan.routine={at:1,from:'2026-01-01',days:[(w+1)%7],run:[]};"+GO,"if(dacOn()&&!document.querySelector('#dacToday .dtc-home')) throw new Error('ECHEC ligne maison')"]],
  ['c_today_plan',[DA,D+P+"DB.plan.routine={at:1,from:'2026-01-01',days:[w],run:[w]};"+GO]],
  ['c_today_next',[DA,D+P+"DB.plan.routine={at:1,from:'2026-01-01',days:[(w+2)%7],run:[]};"+GO]],
  ['c_today_done',[DA,D+"DB.logs.push({id:7002,date:T,time:'18:30',sessions:['s2'],duration_min:58,live:{note20:17.5,exos:[]}});"+GO]],
  ['c_today_live',[DA,D+"localStorage.setItem('massup_as',JSON.stringify({createdTs:Date.now(),startTs:Date.now()-6e5,sid:'s1',step:'exo',exos:[],sel:{sid:'s1'}}));"+GO]],
  ['c_today_go',[DA,D+P+"DB.plan.routine={at:1,from:'2026-01-01',days:[w],run:[]};"+GO,"document.querySelector('#dacToday .dtc-btn').click()"]],
];
