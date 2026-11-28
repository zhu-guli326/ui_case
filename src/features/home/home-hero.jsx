import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {HeroUIProvider, Button} from '@heroui/react';
import {ArrowCounterClockwise, Stack, HandGrabbing} from '@phosphor-icons/react';

const icons = {reset: ArrowCounterClockwise, layers: Stack, drag: HandGrabbing};
function Icon({name}) {const Glyph = icons[name]; return <Glyph size={18} aria-hidden="true"/>;}
const rules = [
  {zh:'字体', en:'Type', value:'Aa', detail:['清晰的字阶，让信息有主次。','A clear type scale makes hierarchy visible.']},
  {zh:'配色', en:'Color', value:'●', detail:['一个主色，贯穿整个界面。','One accent connects the entire interface.']},
  {zh:'间距', en:'Spacing', value:'8·16·24', detail:['有规律的留白，让阅读更轻松。','Consistent spacing gives content room to breathe.']},
  {zh:'组件', en:'Components', value:'Button', detail:['统一组件与状态，让每一页都一致。','Shared components and states keep every page consistent.']},
];
function DesignCanvas() {
  const [language, setLanguage] = useState(window.image2I18n?.language || 'zh');
  const [active, setActive] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [reduced, setReduced] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches);
  const model = useRef(null), drag = useRef(null), position = useRef({x:-9,y:-18});
  const en = language === 'en';
  useEffect(() => {
    const change = e => setLanguage(e.detail.language);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = e => {setReduced(e.matches); position.current = {x:-9,y:-18};paint();};
    window.addEventListener('image2:languagechange', change); mq.addEventListener('change', motion);
    return () => {window.removeEventListener('image2:languagechange', change); mq.removeEventListener('change', motion);};
  }, []);
  const paint = () => {
    if (!model.current) return;
    model.current.style.setProperty('--rx', `${position.current.x}deg`);
    model.current.style.setProperty('--ry', `${position.current.y}deg`);
  };
  const reset = () => {position.current = {x:-9,y:-18};setExpanded(false);paint();};
  const down = e => {
    if (reduced || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag.current = {px:e.clientX,py:e.clientY,...position.current};
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = e => {
    if (!drag.current || reduced) return;
    position.current = {x:Math.max(-30,Math.min(30,drag.current.x-(e.clientY-drag.current.py)*.18)),y:Math.max(-42,Math.min(42,drag.current.y+(e.clientX-drag.current.px)*.18))};paint();
  };
  const end = () => {drag.current = null;};
  const keyboard = e => {
    const directions = {ArrowLeft:[0,-5],ArrowRight:[0,5],ArrowUp:[-5,0],ArrowDown:[5,0]};
    if (e.key === 'Home') {e.preventDefault();reset();return;}
    if (!directions[e.key] || reduced) return;
    e.preventDefault(); const [x,y] = directions[e.key];
    position.current = {x:Math.max(-30,Math.min(30,position.current.x+x)),y:Math.max(-42,Math.min(42,position.current.y+y))};paint();
  };
  return <HeroUIProvider>
    <div className="dna-canvas" data-expanded={expanded} data-reduced={reduced} data-rule={active}>
      <div className="dna-canvas-heading"><span><i/>{en?'DESIGN DNA · LIVE CANVAS':'DESIGN DNA · 交互画布'}</span><span>01 — 04</span></div>
      <div className="dna-stage" tabIndex={0} role="group" aria-label={en?'3D interface. Drag or use arrow keys to rotate. Home resets.':'3D 界面：拖动或使用方向键旋转，Home 键复位。'} onKeyDown={keyboard} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        <div className="dna-orbit" aria-hidden="true"/>
        <div className="dna-model" ref={model}>
          <div className="dna-sheet dna-sheet-grid" aria-hidden="true"><span>LAYOUT GRID · 8 PT</span><div/></div>
          <div className="dna-sheet dna-sheet-ui">
            <div className="dna-window"><span>ON / STUDIO</span><span>•••</span></div>
            <div className="dna-mini-nav"><span>Workspace</span><span>Overview / 01</span></div>
            <div className="dna-mini-title">Good design.<br/><em>By intention.</em></div>
            <p className="dna-mini-copy">A little structure. A lot of possibility.</p>
            <div className="dna-mini-project"><div className="dna-sculpture"><i/><i/><i/></div><div><small>YOUR NEXT CHAPTER</small><strong>Make room<br/>for good ideas.</strong><span>Explore the collection ↗</span></div></div>
            <div className="dna-mini-footer"><span>Typography<br/><b>Inter · Regular / Medium</b></span><span>Spacing<br/><b>8 · 16 · 24</b></span><span>Radius<br/><b>16 px</b></span></div>
          </div>
          <div className="dna-sheet dna-sheet-token" aria-hidden="true"><span>DESIGN TOKENS</span><b>{rules[active].value}</b><div className="dna-swatches"><i/><i/><i/><i/></div><small>{en?rules[active].en:rules[active].zh} / Shared across every page</small></div>
        </div>
      </div>
      <div className="dna-stage-hint"><Icon name="drag"/>{reduced?(en?'Static view · reduced motion':'静态展示 · 已减少动态效果'):(en?'Drag to rotate · arrow keys also work':'拖动旋转 · 也可使用方向键')}</div>
      <div className="dna-rules" aria-label={en?'Explore design rules':'查看设计规则'}>{rules.map((rule,i)=><Button key={rule.en} className="dna-rule" aria-pressed={active===i} onPress={()=>setActive(i)} disableRipple><span>0{i+1}</span>{en?rule.en:rule.zh}</Button>)}</div>
      <p className="dna-rule-detail" aria-live="polite">{rules[active].detail[en?1:0]}</p>
      <div className="dna-controls"><Button className="dna-control" aria-pressed={expanded} onPress={()=>setExpanded(!expanded)} startContent={<Icon name="layers"/>} disableRipple>{expanded?(en?'Combine layers':'合并图层'):(en?'Explore layers':'拆开看看')}</Button><Button className="dna-control" onPress={reset} startContent={<Icon name="reset"/>} disableRipple>{en?'Reset':'复位'}</Button></div>
    </div>
  </HeroUIProvider>;
}
const host = document.getElementById('designCanvas');
if (host) createRoot(host).render(<DesignCanvas/>);
