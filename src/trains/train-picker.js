import './train-picker.css';
import {TRAIN_MODELS,DEFAULT_TRAIN,trainDefinition,readTrainChoice,saveTrainChoice} from './train-fleet.js';

function storage(){try{return window.localStorage;}catch{return null;}}
export function createTrainPicker({onChoose,onCancel=()=>{},canOpen=()=>true}){
  const dialog=document.getElementById('train-picker'),grid=document.getElementById('train-models');
  const status=document.getElementById('train-picker-status'),triggers=[...document.querySelectorAll('[data-train-open]')];
  let selected=readTrainChoice(storage()),pending=null,revision=0,returnFocus=null;
  const buttons=new Map();
  for(const model of TRAIN_MODELS){
    const button=document.createElement('button');button.type='button';button.className='train-choice';button.dataset.trainId=model.id;button.setAttribute('aria-label','Select '+model.name);
    const image=document.createElement('img');image.src=model.image;image.alt='';image.width=400;image.height=250;image.loading='lazy';image.decoding='async';
    const name=document.createElement('strong');name.textContent=model.name;
    const description=document.createElement('span');description.className='train-choice-description';description.textContent=model.description;
    const state=document.createElement('span');state.className='train-choice-state';
    button.append(image,name,description,state);button.addEventListener('click',()=>apply(model.id));
    buttons.set(model.id,button);grid.append(button);
  }
  function render(){
    const model=trainDefinition(selected);
    for(const trigger of triggers){trigger.textContent=`Train: ${model.shortName}`;trigger.setAttribute('aria-label',`Choose train, currently ${model.name}`);}
    for(const [id,button] of buttons){
      button.setAttribute('aria-pressed',String(id===selected));button.classList.toggle('is-loading',id===pending);
      button.querySelector('.train-choice-state').textContent=id===pending?'Loading…':id===selected?'Selected':'Choose train';
    }
    grid.setAttribute('aria-busy',String(Boolean(pending)));
  }
  async function apply(id,initial=false){
    if(id===selected&&!pending&&!initial){dialog.close();return true;}
    const request=++revision;pending=id;render();status.textContent=`Preparing ${trainDefinition(id).name.toLowerCase()}…`;
    try{
      const applied=await onChoose(id);
      if(request!==revision||applied===false)return false;
      selected=id;pending=null;saveTrainChoice(storage(),id);render();
      status.textContent=`${trainDefinition(id).name} selected.`;
      if(!initial)dialog.close();return true;
    }catch(error){
      if(request!==revision)return false;
      pending=null;render();status.textContent='That train could not load. Your current train is still here. Please try again.';
      if(initial)throw error;
      console.warn('Unable to switch train:',error);return false;
    }
  }
  for(const trigger of triggers)trigger.addEventListener('click',()=>{
    if(!canOpen())return;
    returnFocus=trigger;status.textContent='Pick a train for all four lines.';
    document.body.classList.add('train-picker-open');dialog.showModal();
    buttons.get(selected)?.focus({preventScroll:true});
  });
  document.getElementById('train-picker-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    if(pending){revision++;pending=null;onCancel();render();}
    document.body.classList.remove('train-picker-open');returnFocus?.focus({preventScroll:true});
  });
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
  });
  render();
  return {
    dialog,
    async initialize(){
      try{await apply(selected,true);}catch(error){if(selected===DEFAULT_TRAIN)throw error;selected=DEFAULT_TRAIN;await apply(DEFAULT_TRAIN,true);}
      triggers.forEach(trigger=>trigger.disabled=false);
    },
  };
}
