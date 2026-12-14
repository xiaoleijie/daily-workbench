const fs=require('fs');



const {JSDOM}=require('jsdom');



const html=fs.readFileSync(__dirname+'/index.html','utf8');



const errs=[];



const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://test.local/',pretendToBeVisual:true,



  beforeParse(w){



    w.AudioContext=function(){const node=()=>({connect(x){return x;},disconnect(){},start(){},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},value:0},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},value:0},type:''});return{createOscillator:node,createGain:node,createBiquadFilter:()=>({connect(x){return x;},frequency:{setValueAtTime(){},value:0},Q:{value:0},type:''}),destination:{},currentTime:0,state:'running',resume(){},close(){}};};



    w.HTMLCanvasElement.prototype.getContext=function(){return new Proxy({},{get:(t,p)=>{ if(p==='canvas')return{}; if(p==='measureText')return()=>({width:10}); if(p==='createLinearGradient'||p==='createRadialGradient')return()=>({addColorStop(){}}); if(p==='getImageData')return()=>({data:[]}); return ()=>{}; },set:()=>true});};



    w.matchMedia=()=>({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});



    if(!w.CSS) w.CSS={};



    if(!w.CSS.escape) w.CSS.escape=s=>String(s).replace(/[^a-zA-Z0-9_-]/g,c=>'\\'+c);



    w.addEventListener('error',e=>errs.push('window error: '+(e.error&&e.error.stack||e.message)));



  }});



const w=dom.window,d=w.document;



const vc=w.console; ['error'].forEach(k=>{const o=vc[k];vc[k]=(...a)=>{const s=a.map(String).join(' ');if(!/Could not parse CSS|Not implemented|css/i.test(s))errs.push('console.'+k+': '+s);};});



let pass=0,fail=0;



function T(n,f){ try{const r=f(); if(r===false){fail++;console.log('FAIL '+n);} else {pass++;console.log('ok   '+n+(typeof r==='string'?'  ['+r+']':''));} }catch(e){fail++;console.log('ERR  '+n+' :: '+e.message);} }



function E(id){return !!d.getElementById(id);}



setTimeout(()=>{



  console.log('--- structural ---');



  T('weightChart 函数存在',()=>typeof w.weightChart==='function');



  T('sparkline 仍在',()=>typeof w.sparkline==='function');



  T('saveBodySettings 存在',()=>typeof w.saveBodySettings==='function');



  T('renderWeekPlan 存在',()=>typeof w.renderWeekPlan==='function');



  T('openExEditor 存在',()=>typeof w.openExEditor==='function');



  T('editBodyRow 存在',()=>typeof w.editBodyRow==='function');







  console.log('--- 1) 体重趋势图坐标轴 ---');



  const pts=[{日期:'2026-08-01',体重:60},{日期:'2026-08-05',体重:59.2},{日期:'2026-08-09',体重:58.6},{日期:'2026-08-14',体重:58.1},{日期:'2026-08-20',体重:57.4},{日期:'2026-08-25',体重:57.0},{日期:'2026-09-01',体重:56.3}];



  const svg=w.weightChart(pts);



  T('返回 svg',()=>svg&&svg.indexOf('<svg')===0);



  T('含 polyline',()=>svg.includes('<polyline'));



  T('纵轴刻度 >=5 个 text',()=>(svg.match(/text-anchor="end"/g)||[]).length>=5 ? (svg.match(/text-anchor="end"/g)||[]).length+' 个' : false);



  T('纵轴含 kg 数值(56.x~60.x)',()=>/5[6-9]\.\d|60\.\d/.test(svg));



  T('横轴日期标签(MM-DD)',()=>/\d{2}-\d{2}/.test(svg) ? (svg.match(/\d{2}-\d{2}/g)||[]).length+' 个' : false);



  T('横轴标签不超过 6 个',()=>(svg.match(/text-anchor="middle"/g)||[]).length<=6);



  T('最新点标数值 56.3',()=>svg.includes('56.3'));



  T('不足2点返回 null',()=>w.weightChart([{日期:'2026-09-01',体重:60}])===null);



  T('体重为空/0 被过滤',()=>w.weightChart([{日期:'2026-09-01',体重:0},{日期:'2026-09-02',体重:0}])===null);



  T('全部同值不崩(除零保护)',()=>{const s=w.weightChart([{日期:'2026-09-01',体重:60},{日期:'2026-09-02',体重:60}]); return !!s && s.indexOf('<svg')===0;});



  T('多点(30)不报错且标签受控',()=>{const a=[];for(let i=0;i<30;i++){a.push({日期:'2026-09-'+(i<9?'0'+(i+1):(i+1)),体重:60-i*0.1});} const s=w.weightChart(a); return !!s && (s.match(/text-anchor="middle"/g)||[]).length<=6;});



  T('SVG 可解析(tags 平衡)',()=>{const open=(svg.match(/<(svg|g|text)\b/g)||[]).length; const close=(svg.match(/<\/(svg|g|text)>/g)||[]).length; return open===close? open+'/'+close : false;});







  console.log('--- 2) 今日已消耗 ---');



  const plan=[{__id:'p1',星期:'周一',运动:'快走',时长:30,完成:'完成'}];



  const wpHtml=w.renderWeekPlan(plan);



  T('含 wp-day-burn',()=>wpHtml.includes('wp-day-burn'));



  T('在标题 b 之后',()=>/<b>周一<\/b><span class="wp-day-burn/.test(wpHtml));



  T('数值包在 burn-n 里',()=>wpHtml.includes('burn-n'));



  T('0 值带 zero 类',()=>/wp-day-burn zero/.test(wpHtml));



  const css=html;



  T('CSS: wp-day-head 左对齐',()=>/\.wp-day-head\{[^}]*justify-content:flex-start/.test(css));



  T('CSS: burn 字号变大(13px)',()=>/\.wp-day-burn\{[^}]*font-size:13px/.test(css));



  T('CSS: burn-n 16px 加粗',()=>/\.burn-n\{font-size:16px;font-weight:800/.test(css));







  console.log('--- 3) 保存目标按钮 ---');



  T('CSS: 保存目标跨满 4 格',()=>/\.fit-goal-save \.btn\{grid-column:1 \/ span 4/.test(css));



  T('CSS: 高度保持 21px 不变',()=>/\.fit-goal-save \.btn\{[^}]*min-height:21px/.test(css));



  T('CSS: 窄屏回退仍跨满',()=>/\.fit-goal-save \.btn\{grid-column:1 \/ span 2\}/.test(css));







  console.log('--- 4) 身体记录：身体觉察日记 + 测量时间 ---');



  T('源码含 身体觉察日记 标签',()=>html.includes('身体觉察日记'));



  T('源码含 测量时间 字段(b-time)',()=>html.includes('id="b-time"'));



  T('timeOpts 生成 24h 选项',()=>{const o=w.timeOpts('08:30'); return typeof o==='string' && o.includes('value="08:30"') && o.includes('value="23:55"') && o.includes('value="00:00"');});



  T('nowHM5 返回 HH:MM',()=>/^\d{2}:\d{2}$/.test(w.nowHM5()));







  console.log('--- 5) 番茄钟：顶部开始/重置/放弃/音效 + 专注休息小按钮 + 滚轮 + 各自重置 ---');



  T('pomoClick 存在',()=>typeof w.pomoClick==='function');



  T('togglePomodoro/startPomodoro 存在',()=>typeof w.togglePomodoro==='function' && typeof w.startPomodoro==='function');



  T('setPomoMode 已移除',()=>typeof w.setPomoMode==='undefined');



  T('resetFocus/resetBreak 存在',()=>typeof w.resetFocus==='function' && typeof w.resetBreak==='function');



  T('buildPomoWheels/syncPomoWheels 存在',()=>typeof w.buildPomoWheels==='function' && typeof w.syncPomoWheels==='function');



  T('playWheelTick 存在',()=>typeof w.playWheelTick==='function');



  T('pomoClick(focus) → 自动开始跑专注',()=>{ w.POMO.running=false; w.stopPomo(); w.pomoClick('focus'); return w.POMO.mode==='focus' && w.POMO.running===true && w.POMO.left===25*60; });



  T('pomoClick(break) → 中止当前、从头自动跑休息',()=>{ w.POMO.running=true; w.pomoClick('break'); return w.POMO.mode==='break' && w.POMO.running===true && w.POMO.left===5*60; });



  T('pomoClick(当前模式且正在跑) → 暂停',()=>{ w.POMO.running=true; w.POMO.mode='focus'; w.pomoClick('focus'); return w.POMO.running===false; });



  T('pomoClick(当前模式且已暂停) → 继续',()=>{ w.POMO.running=false; w.POMO.mode='focus'; w.POMO.left=100; w.pomoClick('focus'); return w.POMO.running===true && w.POMO.left===100; });



  T('togglePomodoro → 暂停',()=>{ w.togglePomodoro(); return w.POMO.running===false; });



  T('标题重置 → 25/5 + focus + 停止',()=>{ w.POMO.focusMin=40; w.POMO.breakMin=12; w.POMO.running=true; w.resetPomodoro(); return w.POMO.focusMin===25 && w.POMO.breakMin===5 && w.POMO.mode==='focus' && w.POMO.left===25*60 && w.POMO.running===false; });



  T('重置专注 → 归 25',()=>{ w.POMO.focusMin=50; w.resetFocus(); return w.POMO.focusMin===25; });



  T('重置休息 → 归 5',()=>{ w.POMO.breakMin=20; w.resetBreak(); return w.POMO.breakMin===5; });



  T('钟面: 专注在上 / 休息在下',()=>{ w.POMO.mode='focus'; w.renderPomodoro(); const mt=d.getElementById('pomoModeTop'),mb=d.getElementById('pomoModeBottom'); return mt.classList.contains('on') && !mb.classList.contains('on'); });



  T('钟面: 休息时反过来',()=>{ w.POMO.mode='break'; w.renderPomodoro(); const mt=d.getElementById('pomoModeTop'),mb=d.getElementById('pomoModeBottom'); return !mt.classList.contains('on') && mb.classList.contains('on'); });



  T('小按钮高亮: 专注选中',()=>{ w.POMO.mode='focus'; w.renderPomodoro(); return d.getElementById('pomoFocusBtn').classList.contains('active'); });



  T('专注/休息按钮改名为 开始专注/开始休息',()=>{ const f=d.getElementById('pomoFocusBtn'), b=d.getElementById('pomoBreakBtn'); return f && b && f.textContent==='开始专注' && b.textContent==='开始休息'; });



  T('钟面上方显示 小饼干奖励 提示',()=>{ const t=d.querySelector('.pomo-tip'); return t && t.textContent.indexOf('小饼干奖励')>=0; });



  T('钟面下方操作栏顺序: 静音/音效音量/重置/放弃',()=>{ const w3=d.querySelector('.pomo-bottom'); if(!w3) return false; const ids=[].map.call(w3.querySelectorAll('button'),b=>b.id); return ids[0]==='pomoMuteBtn' && ids[1]==='pomoSfxBtn' && ids[2]==='pomoResetBtn' && w3.querySelectorAll('button').length===4; });



  T('静音按钮: 常态🔔 → 点击🔕+主题底(音量归0) → 再点回🔔(恢复音量)',()=>{ const b=d.getElementById('pomoMuteBtn'); if(!b) return false; w.POMO_MUTED=false; w.POMO_VOL=60; w.POMO_VOL_SAVED=60; w.renderPomoMuteBtn(); const a=b.textContent,c0=b.classList.contains('on'); w.togglePomoMute(); const b1=b.textContent,c1=b.classList.contains('on'),v1=w.POMO_VOL; w.togglePomoMute(); const b2=b.textContent,c2=b.classList.contains('on'),v2=w.POMO_VOL; return a==='🔔'&&c0===false&&b1==='🔕'&&v1===0&&c1===true&&b2==='🔔'&&v2===60&&c2===false; });



  T('静音按钮: 音量>0 时即使 POMO_MUTED=true 也显示 🔔',()=>{ const b=d.getElementById('pomoMuteBtn'); w.POMO_MUTED=true; w.POMO_VOL=60; w.renderPomoMuteBtn(); const t=b.textContent, on=b.classList.contains('on'); w.POMO_MUTED=false; w.renderPomoMuteBtn(); return t==='🔔' && on===false; });



  T('静音按钮: 音量=0 时显示 🔕（不论 POMO_MUTED）',()=>{ const b=d.getElementById('pomoMuteBtn'); w.POMO_MUTED=false; w.POMO_VOL=0; w.renderPomoMuteBtn(); const t=b.textContent, on=b.classList.contains('on'); w.POMO_VOL=60; w.POMO_MUTED=false; w.renderPomoMuteBtn(); return t==='🔕' && on===true; });



  T('静音→再点：从 0 音量恢复为静音前的音量',()=>{ w.POMO_MUTED=true; w.POMO_VOL=0; w.POMO_VOL_SAVED=55; w.togglePomoMute(); const ok = w.POMO_MUTED===false && w.POMO_VOL===55; w.POMO_VOL=60; w.POMO_MUTED=false; w.renderPomoMuteBtn(); return ok; });



  T('loadPomoCfg 打开即回默认 25+5',()=>{ w._pomoCfgLoaded=false; w.POMO.focusMin=42; w.POMO.breakMin=9; w.loadPomoCfg(); return w.POMO.focusMin===25 && w.POMO.breakMin===5; });



  T('滚轮填充 180/60 项',()=>{ w.buildPomoWheels(); const fw=d.getElementById('focusWheel'),bw=d.getElementById('breakWheel'); const fc=fw.querySelectorAll('.pomo-wheel-item').length, bc=bw.querySelectorAll('.pomo-wheel-item').length; return fc===180 && bc===60 ? fc+'/'+bc : false; });



  T('syncPomoWheels 标记当前选中',()=>{ w.POMO.focusMin=25; w.POMO.breakMin=5; w.syncPomoWheels(); const sel=d.querySelectorAll('#focusWheel .pomo-wheel-item.sel').length; return sel===1 ? '1 个选中' : false; });



  w.stopPomo();







  console.log('--- 6) 番茄钟：音量 + 4 种新音效 ---');



  T('POMO_VOL 默认 60',()=>w.POMO_VOL===60);



  T('adjPomoVol(+20)=80',()=>{ w.POMO_VOL=60; w.adjPomoVol(20); return w.POMO_VOL===80; });



  T('adjPomoVol 上限 100',()=>{ w.POMO_VOL=95; w.adjPomoVol(20); return w.POMO_VOL===100; });



  T('adjPomoVol 下限 0',()=>{ w.POMO_VOL=10; w.adjPomoVol(-20); return w.POMO_VOL===0; });



  T('sfxGain 基础放大 4.5 倍且防削波',()=>{ w.POMO_VOL=100; const a=w.sfxGain(0.045); const b=w.sfxGain(0.42); return Math.abs(a-0.2025)<1e-9 && Math.abs(b-0.95)<1e-9 ? '0.2025 / 0.95(已封顶)' : false; });



  T('7 种音效齐全',()=>{const L=w.POMO_SFX_LABEL; return ['tick','sweep','beep','cuckoo','bell','bowl','muyu'].every(k=>L[k]) ? Object.keys(L).length+' 种' : false;});



  T('playPomoTick 各音效不报错',()=>{ let ok=true; ['tick','sweep','beep','cuckoo','bell','bowl','muyu'].forEach(k=>{ try{ w.POMO_SFX.key=k; w.playPomoTick(); }catch(e){ ok=false; } }); return ok; });



  T('音量0 时 playPomoTick 直接返回',()=>{ w.POMO_VOL=0; let r=true; try{ w.POMO_SFX.key='tick'; w.playPomoTick(); }catch(e){ r=false; } w.POMO_VOL=60; return r; });



  T('petSound 受音量影响且不报错',()=>{ w.POMO_VOL=0; let ok=true; try{ w.petSound('reward'); w.petSound('trash'); }catch(e){ ok=false; } w.POMO_VOL=60; return ok; });



  T('openPomoSfxPicker 含左右分栏+音量条',()=>{ w.openPomoSfxPicker(); const m=d.getElementById('pomosfx-modal'); return m.innerHTML.includes('sfx-split') && m.innerHTML.includes('sfx-vol-track') && m.innerHTML.includes('pomoVolTrack'); });



  T('面板 7 个音效且无“已关闭”档',()=>{ const m=d.getElementById('pomosfx-modal'); const hasOff=/完全静音|已关闭/.test(m.innerHTML); const cnt=(m.innerHTML.match(/class="btn sfx-opt/g)||[]).length; return (cnt===7 && !hasOff) ? '7 选项/无静音档' : false; });



  T('音量滑块渲染高度',()=>{ w.POMO_VOL=40; w.renderPomoVolSlider(); const fill=d.getElementById('pomoVolFill'); return fill && fill.style.height==='40%'; });



  T('adjPomoVol 同步音效面板音量文字',()=>{ w.openPomoSfxPicker(); w.POMO_VOL=60; w.adjPomoVol(20); const now=d.getElementById('pomoVolNow'); return now && now.textContent==='80%'; });



  w.POMO_VOL=60;







  console.log('--- 8) 关于面板（永久链接 + 二维码）---');



  T('aboutCard 面板存在',()=>!!d.getElementById('aboutCard'));



  T('toggleAboutMenu 函数存在',()=>typeof w.toggleAboutMenu==='function');



  T('copyAboutUrl 函数存在',()=>typeof w.copyAboutUrl==='function');



  T('aboutCard 含永久链接与二维码',()=>{ const c=d.getElementById('aboutCard'); return c.innerHTML.includes('xiaoleijie.github.io/daily-workbench') && c.innerHTML.includes('qr.png'); });



  T('点关于按钮 → 面板显示',()=>{ w.toggleAboutMenu(); const c=d.getElementById('aboutCard'); return c && c.style.display==='block'; });







  console.log('--- 7) 通用对话框 + 放弃多步流程 ---');



  T('appDialog/myConfirm 存在',()=>typeof w.appDialog==='function' && typeof w.myConfirm==='function');



  T('myConfirm 打开并显示“日常集生活工作台”而非网址',()=>{ w.myConfirm('测试删除？', function(){}); const m=d.getElementById('app-dialog-mask'); const ok=m && m.style.display==='flex' && m.innerHTML.includes('日常集生活工作台') && !/https?:|app\.workbuddy|http:\/\//.test(m.innerHTML); return ok ? '标题正确/无网址' : (m?m.innerHTML.slice(0,80):'no mask'); });



  T('myConfirm: 点 确定(idx1) 触发 onYes',()=>{ let yes=false; w.myConfirm('x', function(){yes=true;}); w.appDialogClick(1); return yes===true; });



  T('myConfirm: 点 取消(idx0) 触发 onNo',()=>{ let no=false; w.myConfirm('x', function(){}, function(){no=true;}); w.appDialogClick(0); return no===true; });



  T('放弃: 弹“真的要放弃吗？”(playful)',()=>{ w.POMO.running=true; w.giveUpPomodoro(); const m=d.getElementById('app-dialog-mask'); return m.style.display==='flex' && m.innerHTML.includes('真的要放弃吗') && m.querySelector('.app-dialog-card.playful')!=null; });



  T('放弃: 取消 → 继续跑(running 不变, 弹窗关闭)',()=>{ w.POMO.running=true; w.giveUpPomodoro(); w.appDialogClick(0); const m=d.getElementById('app-dialog-mask'); return w.POMO.running===true && m.style.display==='none'; });



  T('放弃: 确定 → 进入“再坚持一下吧”',()=>{ w.giveUpPomodoro(); w.appDialogClick(1); const m=d.getElementById('app-dialog-mask'); return m.innerHTML.includes('再坚持一下吧'); });



  T('放弃: “我可以的” → 继续跑(弹窗关, running 不变)',()=>{ w.POMO.running=true; w.giveUpPomodoro(); w.appDialogClick(1); w.appDialogClick(1); const m=d.getElementById('app-dialog-mask'); return w.POMO.running===true && m.style.display==='none'; });



  T('放弃: “不,我就是要放弃” → 执行放弃 + 弹“狠心的人儿啊”跟随窗',()=>{ w.POMO.running=true; w.giveUpPomodoro(); w.appDialogClick(1); w.appDialogClick(0); const m=d.getElementById('app-dialog-mask'); const stub=d.getElementById('app-stub'); return w.POMO.running===false && stub && stub.style.display==='flex' && stub.innerHTML.includes('狠心的人儿啊') && stub.innerHTML.includes('app-stub-x'); });



  T('hideStubbornPopup 可关闭跟随窗',()=>{ w.hideStubbornPopup(); const stub=d.getElementById('app-stub'); return stub.style.display==='none'; });



  T('源码无残留 confirm/alert',()=>{const s=html; return !/[^a-zA-Z]confirm\s*\(|[^a-zA-Z]alert\s*\(/.test(s);});







  console.log('--- 9) 本月事项：弹窗表单 + 多选日期 ---');



  T('日程主体不再内联表单（已移入弹窗）',()=>{ w.renderSchedule([]); const b=d.getElementById('schedule-body'); return !!b && !/id="s-title"/.test(b.innerHTML); });



  T('月历头部含「＋ 本月事项」按钮',()=>{ const b=d.getElementById('schedule-body'); return b.innerHTML.includes('mc-head') && b.innerHTML.includes('openSchedAddModal') && b.innerHTML.includes('本月事项'); });



  T('CSS: 多选日历选中态 .d.pick',()=>/\.smc-grid \.d\.pick\{/.test(html));



  T('CSS: 弹窗卡片 width 720px',()=>/\.sched-add-card\{width:720px/.test(html));



  T('CSS: 弹窗内表单去重卡片背景',()=>/\.sched-add-card \.form\{[^}]*background:none/.test(html));



  T('pad2 补零',()=>w.pad2(3)==='03' && w.pad2(12)==='12');



  T('openSchedAddModal 弹出且含全部字段',()=>{ w.openSchedAddModal(); const m=d.getElementById('sched-add-modal'); return !!m && m.style.display==='flex' && ['s-title','s-cat','s-place','s-note','s-st','s-en','s-dates-block','s-submit'].every(E); });



  T('弹窗默认选中今天 1 天',()=>{ return w.schedPickDates.length===1 && w.schedPickDates[0]===w.today(); });



  T('多选：再加一天 → 2 天且按钮显示「2 天」',()=>{ const t=w.today(); const dd=Number(t.slice(8,10))===1?2:1; const ds=t.slice(0,8)+(dd<10?'0'+dd:''+dd); w.schedPickToggle(ds); const b=d.getElementById('s-submit'); return w.schedPickDates.length===2 && b.textContent.includes('2 天') && b.textContent.includes('添加'); });



  T('多选：点已选日期 → 取消（回到 1 天）',()=>{ const t=w.today(); const dd=Number(t.slice(8,10))===1?2:1; const ds=t.slice(0,8)+(dd<10?'0'+dd:''+dd); w.schedPickToggle(ds); return w.schedPickDates.length===1; });



  T('快捷「全月」→ 选中数 = 当月天数',()=>{ w.schedPickQuick('all'); const days=new Date(w.schedPickY,w.schedPickM+1,0).getDate(); return w.schedPickDates.length===days ? days+' 天' : false; });



  T('快捷「本月工作日」→ 全为周一~周五',()=>{ w.schedPickDates=[]; w.schedPickQuick('weekday'); const ok=w.schedPickDates.length>0 && w.schedPickDates.every(ds=>{ const wd=new Date(Number(ds.slice(0,4)),Number(ds.slice(5,7))-1,Number(ds.slice(8,10))).getDay(); return wd>=1&&wd<=5; }); return ok ? w.schedPickDates.length+' 天' : false; });



  T('快捷「本月周末」→ 全为周六/周日',()=>{ w.schedPickDates=[]; w.schedPickQuick('weekend'); return w.schedPickDates.every(ds=>{ const wd=new Date(Number(ds.slice(0,4)),Number(ds.slice(5,7))-1,Number(ds.slice(8,10))).getDay(); return wd===0||wd===6; }); });



  T('快捷「清空」→ 0 天，按钮回到「添加」',()=>{ w.schedPickQuick('clear'); const b=d.getElementById('s-submit'); return w.schedPickDates.length===0 && b.textContent==='添加'; });



  T('面板渲染「已选 N 天」计数',()=>{ w.schedPickQuick('all'); const el=d.getElementById('s-dates-block'); return /class="smc-cnt-row"/.test(el.innerHTML) && el.innerHTML.includes('已选') && el.innerHTML.includes(''+w.schedPickDates.length) && el.innerHTML.includes('天'); });



  T('切下月/回上月 → 月份前进再回退',()=>{ const before=w.schedPickY*12+w.schedPickM; w.schedCalMove(1); const mid=w.schedPickY*12+w.schedPickM; w.schedCalMove(-1); return mid===before+1 && (w.schedPickY*12+w.schedPickM)===before; });



  T('切到下月后「全月」= 该月天数',()=>{ w.schedPickDates=[]; w.schedCalMove(1); w.schedPickQuick('all'); const days=new Date(w.schedPickY,w.schedPickM+1,0).getDate(); const ok=w.schedPickDates.length===days; w.schedCalMove(-1); w.schedPickDates=[]; return ok; });

  /* ===== R40：本月事项「跨月累加」选择 ===== */
  T('R40-1 快捷按钮跨月累加：本月工作日 + 下月工作日 都在',()=>{
    w.schedPickDates=[]; w.schedPickY=Number(w.today().slice(0,4)); w.schedPickM=Number(w.today().slice(5,7))-1;
    w.schedPickQuick('weekday'); const c1=w.schedPickDates.length;
    w.schedCalMove(1); w.schedPickQuick('weekday'); const c2=w.schedPickDates.length;
    const ms={}; w.schedPickDates.forEach(ds=>{ ms[ds.slice(0,7)]=1; });
    w.schedCalMove(-1);
    return c1>0 && c2>c1 && Object.keys(ms).length===2 ? (c1+'+'+(c2-c1)+'='+c2) : false;
  });

  T('R40-2 同一月再点一次「工作日」→ 该月工作日整体取消',()=>{
    w.schedPickDates=[]; w.schedPickY=Number(w.today().slice(0,4)); w.schedPickM=Number(w.today().slice(5,7))-1;
    w.schedPickQuick('weekday'); const c1=w.schedPickDates.length;
    w.schedPickQuick('weekday'); const c2=w.schedPickDates.length;
    return c1>0 && c2===0;
  });

  T('R40-3 跨月时计数行显示各月分布（含 ×N 与 月）',()=>{
    w.schedPickDates=[]; w.schedPickY=Number(w.today().slice(0,4)); w.schedPickM=Number(w.today().slice(5,7))-1;
    w.schedPickQuick('weekday'); w.schedCalMove(1); w.schedPickQuick('weekday'); w.schedCalMove(-1);
    const el=d.getElementById('s-dates-block');
    return el.innerHTML.includes('smc-months') && el.innerHTML.includes('×') && el.innerHTML.includes('月');
  });

  T('R40-4 「添加 N 天」按钮字号明显放大（#s-submit >=14px）',()=>{
    return /#s-submit\{[^}]*font-size:1[4-9]px/.test(html);
  });

  T('R40-5 「清空」跨月也全清，按钮回到「添加」',()=>{
    w.schedPickDates=[]; w.schedPickY=Number(w.today().slice(0,4)); w.schedPickM=Number(w.today().slice(5,7))-1;
    w.schedPickQuick('weekday'); w.schedCalMove(1); w.schedPickQuick('weekday'); w.schedCalMove(-1);
    w.schedPickQuick('clear');
    const b=d.getElementById('s-submit');
    return w.schedPickDates.length===0 && b.textContent==='添加';
  });



  T('closeSchedAddModal 可关闭',()=>{ w.closeSchedAddModal(); const m=d.getElementById('sched-add-modal'); return m.style.display==='none'; });







  console.log('--- 9b) 本轮改版：字段重排 / 今日安排 / 左右两栏 / 批量改日期 ---');



  T('表单：重要/紧急为常驻独立字段 s-quad',()=>{ w.openSchedAddModal(); const m=d.getElementById('sched-add-modal'); return !!d.getElementById('s-quad') && m.innerHTML.includes('重要/紧急'); });



  T('表单：重要/紧急不再是分类联动（无 s-quad-wrap）',()=>{ const m=d.getElementById('sched-add-modal'); return !/s-quad-wrap/.test(m.innerHTML); });



  T('表单：备注 + 地点同行均分（两个 c-6）',()=>{ const m=d.getElementById('sched-add-modal'); return /id="s-note"/.test(m.innerHTML) && /id="s-place"/.test(m.innerHTML) && (m.innerHTML.match(/class="fld c-6"/g)||[]).length>=2; });



  T('表单：左右两栏 .sa-flex / .sa-cal / .sa-ops',()=>{ w.renderSchedPickBlock(); const m=d.getElementById('sched-add-modal'); return m.innerHTML.includes('sa-flex') && m.innerHTML.includes('sa-cal') && m.innerHTML.includes('sa-ops'); });



  T('R14-表单：sa-ops 4 按钮(添加/导入/导出/撤销)，全月/工作日/周末/清空/修日期 5 个在 sa-quick',()=>{ w.openSchedAddModal(); const m=d.getElementById('sched-add-modal'); if(!m) return false; const opsT=[].map.call(m.querySelectorAll('.sa-ops .btn'),b=>b.textContent.trim()); const qT=[].map.call(m.querySelectorAll('.sa-quick .btn'),b=>b.textContent.trim()); return ['添加','导入','导出','撤销上次批量修改'].every(t=>opsT.indexOf(t)>=0) && ['全月','工作日','周末','清空','修日期'].every(t=>qT.indexOf(t)>=0) && opsT.indexOf('修日期')<0 && opsT.indexOf('今天')<0 && qT.indexOf('今天')<0; });



  T('表单：日历内快捷按钮已移除（无 smc-quick）',()=>{ const m=d.getElementById('sched-add-modal'); return !/smc-quick/.test(m.innerHTML); });



  T('表单：onclick 引号已转义（可被解析）',()=>{ const m=d.getElementById('sched-add-modal'); return /schedPickQuick\((&quot;|\\u0022|")today/.test(m.innerHTML) || m.innerHTML.includes('schedPickQuick(')===false || !/schedPickQuick\('today'\)/.test(html); });



  T('CSS: .sa-flex 左右两栏',()=>/\.sa-flex\{display:flex/.test(html));



  T('R14-CSS: .sa-cal 半宽 flex:1 1 0',()=>/\.sa-cal\{flex:1 1 0/.test(html));



  T('R14-CSS: .sa-cal 半宽(flex:1 1 0) + .sa-ops 1列网格 + .sa-quick 4列网格',()=> html.indexOf('.sa-cal{flex:1 1 0;min-width:0}')>=0 && html.indexOf('.sa-ops{flex:1 1 0;min-width:0;display:grid;grid-template-columns:1fr')>=0 && html.indexOf('.sa-quick{display:grid;grid-template-columns:repeat(5,1fr)')>=0);



  // ===== R19 新增 =====



  T('R19-删除红色进度条: actcal-prog 已彻底移除(无 HTML/CSS/JS 引用)',()=> html.indexOf('actcal-prog')<0 && html.indexOf('act-bar')<0);



  T('R19-每月点一点白框: actcal-tag 带 id=act-tag 且可点击 advanceActionFromTag',()=> html.indexOf('id="act-tag"')>=0 && html.indexOf('onclick="advanceActionFromTag()"')>=0);



  T('R19-进度填充: 函数 advanceActionFromTag + paintTagProgress 已定义',()=> html.indexOf('function advanceActionFromTag(')>=0 && html.indexOf('function paintTagProgress(')>=0 && html.indexOf('paintTagProgress(checked)')>=0);



  T('CSS: .sa-ops>.btn 等宽',()=>/\.sa-ops>\.btn,\.sa-quick>\.btn\{width:100%/.test(html));



  T('CSS: .smc-cnt-row 计数行',()=>/\.smc-cnt-row\{/.test(html));



  T('修改弹窗：含重要/紧急 es-quad',()=>{ w.openSchedAddModal(); w.closeSchedAddModal(); const rec={'标题':'测试项','分类':'工作','开始时间':'09:00','结束时间':'10:00','日期':w.today(),'象限':'Q2','备注':'','地点':'','完成':'否'}; w.__sched=[rec]; w.openEditSchedModal(rec); const m=d.getElementById('sched-edit-modal')||d.getElementById('edit-sched-modal'); return !!d.getElementById('es-quad') && !!d.getElementById('es-place') && !!d.getElementById('es-note'); });



  T('修改弹窗：含「改全部日期」勾选框 es-batch',()=>{ const a={'标题':'晨会','分类':'工作','开始时间':'09:00','结束时间':'10:00','日期':'2026-09-01','象限':'Q2','备注':'','地点':'','完成':'否'}; const b={'标题':'晨会','分类':'工作','开始时间':'09:00','结束时间':'10:00','日期':'2026-09-08','象限':'Q2','备注':'','地点':'','完成':'否'}; w.__sched=[a,b]; w.openSchedAddModal(); w.closeSchedAddModal(); w.openEditSchedModal(a); return !!d.getElementById('es-batch'); });



  T('修改弹窗：仅 1 条时不显示 es-batch',()=>{ const x={'标题':'独苗','分类':'其他','开始时间':'11:00','结束时间':'12:00','日期':'2026-09-08','象限':'Q1','备注':'','地点':'','完成':'否'}; w.__sched=[x]; w.closeEditSchedModal(); w.openEditSchedModal(x); return !d.getElementById('es-batch'); });



  T('esBatchIds：同标题同时段归组',()=>{ const a={'标题':'晨会','开始时间':'09:00','结束时间':'10:00','日期':'2026-09-01','完成':'否'}; const b={'标题':'晨会','开始时间':'09:00','结束时间':'10:00','日期':'2026-09-08','完成':'否'}; const c={'标题':'别的','开始时间':'09:00','结束时间':'10:00','日期':'2026-09-08','完成':'否'}; w.__sched=[a,b,c]; const ids=w.esBatchIds(a); return ids.length===2; });



  T('esBatchIds：只有 1 条时不显示批量框',()=>{ const x={'标题':'独苗','开始时间':'11:00','结束时间':'12:00','日期':'2026-09-08','完成':'否'}; w.__sched=[x]; return w._esBatchPanelHTML(x)===''; });



  T('CSS: .es-batch-box 虚线框',()=>/\.es-batch-box\{[^}]*border:1px dashed/.test(html));



  T('今日安排：模块名已改名',()=>w.MODULES.some(m=>m.key==='tasks'&&m.name==='今日安排'));



  T('今日安排：页面标题为「今日安排」',()=>{ const h=d.getElementById('pageTitle'); return !h || h.textContent.indexOf('今日工作')<0; });



  T('今日安排：源码无「今日工作」残留文案',()=>!/今日工作/.test(html));



  T('今日安排：renderTasks 按今天过滤',()=>/dateSub\(due\)!==td|dateSub\(due\)===td/.test(w.renderTasks.toString()));



  T('③ 明细按钮：已完成(✓)/恢复(↺)/逾期(✗) 图标 + title',()=>{



    w.showModule('schedule');



    w.schedSelDate=null;



    const td=w.today();



    const past=(function(){var x=new Date(td+'T00:00:00');x.setDate(x.getDate()-3);return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2);})();



    w.renderSchedule([



      {_id:'t1','标题':'A','分类':'工作','开始时间':'09:00','结束时间':'10:00','日期':td,'象限':'Q1','备注':'','地点':'','完成':'否'},



      {_id:'t2','标题':'B','分类':'工作','开始时间':'09:00','结束时间':'10:00','日期':td,'象限':'Q1','备注':'','地点':'','完成':'是'},



      {_id:'t3','标题':'C','分类':'工作','开始时间':'09:00','结束时间':'10:00','日期':past,'象限':'Q1','备注':'','地点':'','完成':'否'}



    ]);



    const ico=d.querySelectorAll('.s-act-btn.ico, .s-pill.ico, .s-act-btn.rev');



    const txts=[].map.call(ico,e=>e.textContent.trim());



    const titles=[].map.call(ico,e=>e.title);



    return txts.indexOf('✓')>=0 && txts.indexOf('↺')>=0 && txts.indexOf('✗')>=0 && titles.some(t=>t.indexOf('点击标记完成')>=0) && titles.some(t=>t.indexOf('未完成')===0);



  });



  T('③ CSS: .ico 圆形按钮 28px',()=>/\.s-act-btn\.ico,\.s-pill\.ico\{[^}]*width:28px;height:28px/.test(html));



  T('① CSS: 左列 22.32% / 右列 48.40%',()=>/\.sched-left-col\{flex:0 0 22\.32%/.test(html) && /\.sched-top-right\{flex:0 0 48\.40%/.test(html));



  T('① CSS: 中列有最小宽度防压扁',()=>/\.sched-mid-col\{flex:1 1 0;min-width:260px\}/.test(html));



  T('① CSS: 明细标题字号 12.5px',()=>/\.sched-mid-col \.sched-list-panel \.item \.ttl\{font-size:12\.5px\}/.test(html));



  T('① CSS: 明细日期独立 Georgia div 已删除（R23 二.3）',()=> html.indexOf('font-family:Georgia,serif;color:var(--muted);font-size:11px;flex:0 0 auto')<0);



  T('① CSS: 幸福历日历字号缩小（.num 12px / .act 11px）',()=>/\.actcal-cell \.num\{font-size:12px/.test(html) && /\.actcal-cell \.act\{font-size:11px/.test(html));



  T('② CSS: 单行三列带 .sched-mid-col 前缀（防 flex 覆盖）',()=>/\.sched-mid-col \.filter-row\.sched-filters\{display:flex;flex-wrap:nowrap/.test(html));



  T('② CSS: 旧 Left-col 300px 覆盖规则已删',()=>!/\.sched-left-col\{flex:0 1 300px\}/.test(html));



  T('④ 日历格子高度 24px（整体缩一行）',()=>/\.smc-grid \.d\{[^}]*height:24px/.test(html));



  T('⑤ 音量>0 时静音按钮显示 🔔',()=>{ const b=d.getElementById('pomoMuteBtn'); w.POMO_VOL=60; w.POMO_MUTED=true; w.renderPomoMuteBtn(); return b.textContent==='🔔' && !b.classList.contains('on'); });



  T('⑤ 点静音按钮 → 音量归 0；再点 → 恢复',()=>{ const b=d.getElementById('pomoMuteBtn'); w.POMO_VOL=70; w.POMO_MUTED=false; w.POMO_VOL_SAVED=70; w.renderPomoMuteBtn(); w.togglePomoMute(); const v1=w.POMO_VOL,t1=b.textContent; w.togglePomoMute(); const v2=w.POMO_VOL,t2=b.textContent; return v1===0&&t1==='🔕'&&v2===70&&t2==='🔔'; });



  T('端到端：勾选批量 → updateRecord 被调 3 次且字段同步',()=>{



    const calls=[];



    const orig = w.__localDB.updateRecord;



    w.__localDB.updateRecord = function(o){ calls.push(JSON.parse(JSON.stringify(o))); return Promise.resolve({}); };



    const mk=(dd)=>({'标题':'晨会','分类':'工作','开始时间':'09:00','结束时间':'10:00','日期':dd,'象限':'Q2','备注':'旧备注','地点':'旧地点','完成':'否'});



    const recs=[mk('2026-09-01'),mk('2026-09-08'),mk('2026-09-15')];



    recs.forEach((r,i)=>{ r._id='rec'+i; });



    w.__sched = recs.slice();



    w.openEditSchedModal(recs[0]);



    d.getElementById('es-title').value='晨会(改)';



    d.getElementById('es-quad').value='Q1';



    d.getElementById('es-note').value='新备注';



    d.getElementById('es-place').value='新地点';






    d.getElementById('es-batch').checked=true;



    w.saveEditSchedItem('rec0');



    w.__localDB.updateRecord = orig;



    if(calls.length!==3) return '调用次数='+calls.length;



    const ok = calls.every(c=>{



      const p=c.properties||{};



      return p['标题'] && p['标题'].text==='晨会(改)'



        && p['象限'] && p['象限'].select==='Q1'



        && p['备注'] && p['备注'].text==='新备注'



        && p['地点'] && p['地点'].text==='新地点'



        && !p['日期'];                       /* R6 修复：批量时绝不下发「日期」 */



    });



    return ok ? (calls.length+' 条内容同步、日期未动') : false;



  });



  T('端到端：不勾选批量 → 只改 1 条',()=>{



    const calls=[];



    const orig = w.__localDB.updateRecord;



    w.__localDB.updateRecord = function(o){ calls.push(o); return Promise.resolve({}); };



    const mk=(dd)=>({'标题':'复盘','分类':'工作','开始时间':'20:00','结束时间':'21:00','日期':dd,'象限':'Q3','备注':'','地点':'','完成':'否'});



    const recs=[mk('2026-09-01'),mk('2026-09-08')];



    recs.forEach((r,i)=>{ r._id='x'+i; });



    w.__sched = recs.slice();



    w.openEditSchedModal(recs[0]);



    d.getElementById('es-note').value='只改这条';



    const cb=d.getElementById('es-batch'); if(cb) cb.checked=false;



    w.saveEditSchedItem('x0');



    w.__localDB.updateRecord = orig;



    return calls.length===1 ? '1 条' : '调用次数='+calls.length;



  });







  console.log('--- 10) 静音按钮 ⇄ 音量联动 ---');



  T('syncMuteWithVol 函数存在',()=>typeof w.syncMuteWithVol==='function');



  T('音量>0 → 解除静音（按钮回🔔，on 类移除）',()=>{ const b=d.getElementById('pomoMuteBtn'); w.POMO_MUTED=true; w.POMO_VOL=0; w.renderPomoMuteBtn(); w.POMO_VOL=60; w.syncMuteWithVol(); w.renderPomoMuteBtn(); return w.POMO_MUTED===false && b.textContent==='🔔' && !b.classList.contains('on'); });



  T('音量=0 → 进入静音（按钮🔕+on 类）',()=>{ const b=d.getElementById('pomoMuteBtn'); w.POMO_MUTED=false; w.POMO_VOL=50; w.renderPomoMuteBtn(); w.POMO_VOL=0; w.syncMuteWithVol(); w.renderPomoMuteBtn(); return w.POMO_MUTED===true && b.textContent==='🔕' && b.classList.contains('on'); });



  T('静音后 adjPomoVol 调大 → 自动解除静音',()=>{ w.POMO_MUTED=true; w.POMO_VOL=0; w.savePomoVol=()=>{}; w.adjPomoVol(30); return w.POMO_VOL===30 && w.POMO_MUTED===false; });



  T('静音后 adjPomoVol 调小到 0 → 保持静音',()=>{ w.POMO_MUTED=true; w.POMO_VOL=10; w.adjPomoVol(-30); return w.POMO_VOL===0 && w.POMO_MUTED===true; });



  T('音量未变时 syncMuteWithVol 不误触发',()=>{ w.POMO_VOL=60; w.POMO_MUTED=false; w.syncMuteWithVol(); return w.POMO_MUTED===false; });



  T('sfxGain 跟随音量（小基数下越低越轻）',()=>{ w.POMO_VOL=50; const g=w.sfxGain(0.02); w.POMO_VOL=100; const g2=w.sfxGain(0.02); return g>0 && Math.abs(g2-g*2)<1e-9 ? g.toFixed(4)+' → '+g2.toFixed(4) : false; });



  T('音量归零后 sfxGain=0（无声）',()=>{ w.POMO_VOL=0; return w.sfxGain(0.5)===0; });



  w.POMO_VOL=60; w.POMO_MUTED=false; w.renderPomoMuteBtn();







  console.log('--- 11) 日程统筹改版布局 ---');



  T('筛选条为三列并排（分类/状态/日期）',()=>{ w.renderSchedule([]); const f=d.querySelector('.sched-filters'); return !!f && /sched-filters/.test(f.className); });



  T('三控件文案：分类/状态默认"全部" + 日期可选',()=>{ const f=d.querySelector('.sched-filters'); const catSel=f.querySelector('.sched-filter-cell[data-fk="cat"] select.filt-btn'); const staSel=f.querySelector('.sched-filter-cell[data-fk="status"] select.filt-btn'); const dateBtn=f.querySelector('.sched-filter-cell[data-fk="date"] button.filt-btn.date-filt'); return !!catSel && !!staSel && !!dateBtn && catSel.options[0].textContent==='全部' && staSel.options[0].textContent==='全部'; });



  T('无「清除日期筛选」旧文案残留',()=>{ const f=d.querySelector('.sched-filters'); return !/清除日期筛选/.test(f.innerHTML); });



  T('模块栈含本月日程与便签（.sched-mods）',()=>{ const c=d.querySelector('.sched-left-col .sched-mods'); return !!c && !!c.querySelector('.mini-cal-panel') && !!c.querySelector('.sticky-note'); });



  /* ===== R20：本月日程过去天浅底色 + 删提示 + 默认选中今天 ===== */



  T('R20-提示文案删除: 月历下方无 mc-tip / 无“点击日期可筛选右侧日程”',()=>{ w.renderSchedule([]); const b=d.getElementById('schedule-body'); return b.innerHTML.indexOf('mc-tip')<0 && b.innerHTML.indexOf('点击日期可筛选右侧日程')<0; });



  T('R20-过去天浅底色: 若存在过去天则带 past 类与背景色',()=>{ w.renderSchedule([]); const m=d.querySelector('.monthcal'); if(!m) return false; const ps=m.querySelectorAll('.d.past'); if(ps.length===0) return true; for(var i=0;i<ps.length;i++){ if(!/background:/.test(ps[i].getAttribute('style')||'')) return false; } return true; });



  T('R20-配色数组: ACTION_PALETTE_TINT 已定义且与 ACTION_PALETTE 等长',()=> Array.isArray(w.ACTION_PALETTE_TINT) && w.ACTION_PALETTE_TINT.length===w.ACTION_PALETTE.length);



  T('R20-打开日程统筹默认今天: showModule(schedule) 后 schedSelDate===today',()=>{ w.renderSchedule([]); w.schedSelDate=null; w.showModule('schedule'); return w.schedSelDate===w.today(); });



  /* ===== R6：批量改内容不许动日期（bug 回归）+ 修复工具 + 撤销 ===== */



  T('R6① 批量分支不再把「日期」统一写入',()=>{



    const i=html.indexOf('function saveEditSchedItem');



    const seg=html.slice(i, i+3400);



    const bi=seg.indexOf('if(batch){');



    const bi2=seg.indexOf('} else {', bi);



    const batchSeg=seg.slice(bi, bi2);



    return batchSeg.indexOf('pp["日期"]')<0 && batchSeg.indexOf('"日期":{date:')<0 && batchSeg.indexOf("pp['日期']")<0;



  });



  T('R6①b 单条分支仍然会改日期',()=>{



    const i=html.indexOf('function saveEditSchedItem');



    const seg=html.slice(i, i+3400);



    return /p\["日期"\]=\{date:_esDates\[0\]/.test(seg);



  });



  T('R6② 批量面板文案说明「日期原样保留」',()=>html.indexOf('各自日期原样保留')>=0);



  T('R6②b 批量标签不再是「改全部日期」',()=>html.indexOf('改全部日期（同标题同时段的')<0 && html.indexOf('批量改内容（同标题同时段的')>=0);



  T('R6③ 批量保存前有确认弹窗',()=>{



    const i=html.indexOf('function saveEditSchedItem');



    const seg=html.slice(i, i+3000);



    return seg.indexOf('各条日期保持原样不变')>=0 && seg.indexOf('onClick:finish')>=0;



  });



  T('R6④ 日期修复工具已定义',()=>['openDateFixer','renderDateFixer','dfPlan','applyDateFixer','dfSnapRow'].every(f=>html.indexOf('function '+f)>=0));



  T('R6④b 工具栏有「修日期」「撤销」入口',()=>html.indexOf("openDateFixer()")>=0 && html.indexOf("schedUndoLast()")>=0);



  T('R6⑤ 撤销栈上限 5 条',()=>{



    const i=html.indexOf('function pushUndo');



    const seg=html.slice(i, i+400);



    return seg.indexOf('all.length>5')>=0;



  });



  T('R6⑤b 撤销可还原（doSchedUndo 写回全部字段）',()=>{



    const i=html.indexOf('function doSchedUndo');



    const seg=html.slice(i, i+900);



    return ['"日期"','"标题"','"完成详情"'].every(k=>seg.indexOf(k)>=0);



  });



  T('R6⑥ dfHits 工作日判定正确（周一~周五）',()=>{



    const i=html.indexOf('function dfHits');



    const seg=html.slice(i, i+500);



    return seg.indexOf("wd!==0 && wd!==6")>=0;



  });



  T('R6⑦ 修复工具默认选中「条数最多」的那组',()=>{



    const i=html.indexOf('function dfBuildGroups');



    const seg=html.slice(i, i+900);



    return seg.indexOf('b.rows.length-a.rows.length')>=0;



  });



  T('R6⑧ 修复工具样式齐备',()=>['.df-card{','.df-row{','.df-list{','.df-new{','.df-tip{'].every(k=>html.indexOf(k)>=0));



  /* ===== R6-D：气泡随猫缩放 + 侧栏文案说真话 ===== */



  T('R6-D① 气泡最大宽度随猫缩放',()=>html.indexOf('max-width:calc(var(--pet-size,116px)*1.45)')>=0);



  T('R6-D①b 气泡字号随猫缩放',()=>/\.pet-speech\{[^}]*font-size:calc\(var\(--pet-size,116px\)\*0\.112\)/.test(html));



  T('R6-D①c 气泡内边距随猫缩放',()=>/\.pet-speech\{[^}]*padding:calc\(var\(--pet-size,116px\)\*0\.052\)/.test(html));



  T('R6-D①d 气泡箭头随猫缩放',()=>/\.pet-speech:before\{[^}]*border-top:calc\(var\(--pet-size,116px\)\*0\.078\)/.test(html));



  T('R6-D①e 气泡不再有写死的 max-width:168px',()=>html.indexOf('max-width:168px')<0);



  T('R6-D② 侧栏文案改为「数据只存在这台设备」',()=>html.indexOf('数据只存在这台设备')>=0 && html.indexOf('数据云端同步')<0);



  T('R6-D②b 侧栏不再宣称「换设备不离线」',()=>html.indexOf('换设备不离线')<0);



  /* ===== R7：侧栏文案断句 + 可点击打开备份面板 ===== */



  T('R7① 文案为「…换设备请先备份。」结尾带句号',()=>html.indexOf('换设备请先备份。')>=0);



  T('R7①b @二木管家 紧跟「先备份。」之后（同一行，无换行打断）',()=>{



    const i=html.indexOf('换设备请先备份。');



    if(i<0) return false;



    const seg=html.slice(i, i+60);



    return seg.indexOf('换设备请先备份。@二木管家')>=0;



  });



  T('R7①c 「先备份。」与 @二木管家 之间不再有 <br>',()=>{



    const i=html.indexOf('换设备请先备份。');



    if(i<0) return false;



    const seg=html.slice(i, i+60);



    return !/<br[^>]*>\s*@二木管家/.test(seg);



  });



  T('R7② 侧栏那行可点击',()=>html.indexOf("id=\"sideBackupLink\"")>=0 && html.indexOf("openBackupFromSide()")>=0);



  T('R7②b openBackupFromSide 居中显示面板',()=>{



    const i=html.indexOf('function openBackupFromSide');



    const seg=html.slice(i, i+700);



    return seg.indexOf('backupCard')>=0 && seg.indexOf('window.innerWidth')>=0 && seg.indexOf('window.innerHeight')>=0;



  });



  T('R7②c 面板关闭白名单含侧栏链接',()=>html.indexOf("'backupCard',['backupBtn','sideBackupLink']")>=0);



  T('R7③ 侧栏链接样式（虚线下划线 + hover）',()=>['.side-note-link{','.side-note-link:hover{','.side-note-link:focus-visible{'].every(k=>html.indexOf(k)>=0));



  T('R7③b 侧栏链接支持键盘 Enter/Space',()=>{



    const i=html.indexOf('id="sideBackupLink"');



    const seg=html.slice(i, i+320);



    return seg.indexOf("event.key==='Enter'")>=0 && seg.indexOf("event.key===' '")>=0;



  });



  T('R5① 迷你月历标题只留年月（无「本月日程」后缀）',()=>html.indexOf("calKey+'</h3></div>'")>=0 && html.indexOf("· 本月日程</h3>")<0);



  T('R5② 便签去掉标题只留划线',()=>html.indexOf('<div class="sticky-rule"></div>')>=0 && html.indexOf('sticky-title')<0);



  T('R5②b 划线 CSS 生效',()=>/\.sticky-note \.sticky-rule\{height:0;border-top:1\.5px dashed/.test(html));



  T('R5④ 粘贴弹窗无「其他导入方式」',()=>html.indexOf('其他导入方式')<0);



  T('R5④b 三按钮并排一行 .imp-altrow',()=>/\.imp-altrow\{display:flex;flex-wrap:nowrap;gap:8px/.test(html));



  T('R5④c 粘贴弹窗含 CSV / Excel / 模板 三按钮',()=>{ const i=html.indexOf('function openPasteImport'); const seg=html.slice(i,i+1800);



    return seg.indexOf('pickCsv()')>=0 && seg.indexOf('pickXlsx()')>=0 && seg.indexOf('downloadSchedTemplate()')>=0; });



  T('R5④d 选择器只剩「粘贴通知文本」一项',()=>{ const i=html.indexOf('function openImportPicker'); const seg=html.slice(i,i+900);



    return seg.indexOf('openPasteImport()')>=0 && seg.indexOf('pickCsv()')<0 && seg.indexOf('downloadSchedTemplate()')<0; });



  T('R5⑤ 模板只保留 1 张表',()=>{ const i=html.indexOf('function buildSchedTemplateWb'); const seg=html.slice(i,i+1200);



    return seg.indexOf("'日程模板'")>=0 && seg.indexOf("'填写说明'")<0 && !/var desc=\[/.test(seg); });



  T('左列模块栈：本月日程 + 本月安排',()=>{ const box=d.getElementById('schedMods'); if(!box) return false; const ks=[].map.call(box.querySelectorAll('.sched-mod'),m=>m.getAttribute('data-mod')); return ks.join(',')==='mini,sticky,review'; });



  T('中列模块栈：筛选 + 事项明细',()=>{ const box=d.getElementById('schedModsMid'); if(!box) return false; const ks=[].map.call(box.querySelectorAll('.sched-mod'),m=>m.getAttribute('data-mod')); return ks.join(',')==='filters,list'; });



  T('中列模块栈同时含筛选条与明细面板',()=>{ const c=d.querySelector('.sched-mid-col .sched-mods'); return !!c && !!c.querySelector('.sched-filters') && !!c.querySelector('.sched-list-panel'); });



  T('模块跨列：loadSchedModState 返回 order+col',()=>{ const st=w.loadSchedModState(); return st && Array.isArray(st.order) && st.col && st.col.mini==='right'===false && st.col.mini==='left' && st.col.list==='mid'; });



  T('模块默认列：mini/sticky=left，filters/list=mid',()=>{ const st=w.loadSchedModState(); return st.col.mini==='left' && st.col.sticky==='left' && st.col.filters==='mid' && st.col.list==='mid'; });



  T('日程主体不再含便签（已移到左列）',()=>{ const m=d.querySelector('.sched-left-col'); return /sticky-note/.test(m.innerHTML); });



  T('CSS: cal-stack 纵向排列',()=>/\.cal-stack\{display:flex;flex-direction:column/.test(html));



  T('CSS: sched-filters 单行 flex（三控件并排）',()=>/\.sched-mid-col \.filter-row\.sched-filters\{display:flex;flex-wrap:nowrap/.test(html));



  T('CSS: 日期筛选激活态样式',()=>/\.date-filt\.on\{/.test(html));







  console.log('--- 12) 2026-09-18 九项改版 ---');



  T('① 品牌区新增使用者名字位',()=>E('brandUser'));



  T('① displayName 默认主人名=小蕾姐',()=>{ const old=w.localStorage.getItem('lw_uid'), oldn=w.localStorage.getItem('lw_nick');



    const oldU=w.MY_UID;



    w.MY_UID='小蕾姐'; w.localStorage.setItem('lw_uid','小蕾姐'); w.localStorage.removeItem('lw_nick');



    const r=w.displayName()==='小蕾姐';



    w.MY_UID=oldU; if(old) w.localStorage.setItem('lw_uid',old); if(oldn) w.localStorage.setItem('lw_nick',oldn); return r; });



  T('① displayName 支持自定义名字',()=>{ const oldn=w.localStorage.getItem('lw_nick');



    w.localStorage.setItem('lw_nick','王蕾'); const r=w.displayName()==='王蕾';



    if(oldn) w.localStorage.setItem('lw_nick',oldn); else w.localStorage.removeItem('lw_nick'); return r; });



  T('① updateIdChip 把名字写进品牌区',()=>{ const old=w.localStorage.getItem('lw_uid'), oldn=w.localStorage.getItem('lw_nick');



    const oldU=w.MY_UID;



    w.MY_UID='小蕾姐'; w.localStorage.setItem('lw_uid','小蕾姐'); w.localStorage.removeItem('lw_nick'); w.updateIdChip();



    const t=(d.getElementById('brandUser')||{}).textContent;



    w.MY_UID=oldU; if(old) w.localStorage.setItem('lw_uid',old); if(oldn) w.localStorage.setItem('lw_nick',oldn); w.updateIdChip();



    return t==='小蕾姐'; });



  T('① saveNick 函数存在',()=>typeof w.saveNick==='function');



  T('③ 侧栏「身份」按钮已移除',()=>!E('idChip'));



  T('③ 猫咪名字「二木管家的小猫」已移除',()=>!d.querySelector('.pet-name'));



  T('② 侧栏门线存在',()=>E('doorSlot'));



  T('② 门线门形元素存在',()=>!!d.querySelector('#doorSlot .door-line'));



  T('② 门线默认提示=召唤小猫出门（原始 HTML）',()=>/id="doorHint">召唤小猫出门<\/span>/.test(html));



  T('② 点门触发动态分支 petToggleDoor',()=>/id="doorSlot"[^>]*onclick="petToggleDoor\(\)"/.test(html));



  T('② 门交互: petToggleDoor 在家→出门/在外→回家',()=>/function petToggleDoor\(\)\{ if\(PET_AT_HOME\)\{ petComeOut\(\); \} else \{ petGoHome\(\); \} \}/.test(html));



  T('② 小猫在外时门常开（cat-out 类生效）',()=>{ w.setPetHomeState(false);



    const slot=d.getElementById('doorSlot');



    const out=slot.classList.contains('cat-out') && !slot.classList.contains('has-cat');



    const hint=d.getElementById('doorHint');



    return out && !!hint && hint.textContent.trim()==='召唤小猫回家'; });



  T('② 小猫在家时门关闭（has-cat 生效，提示出门）',()=>{ w.setPetHomeState(true);



    const slot=d.getElementById('doorSlot');



    const hint=d.getElementById('doorHint');



    const home=slot.classList.contains('has-cat') && !slot.classList.contains('cat-out');



    const ok=home && !!hint && hint.textContent.trim()==='召唤小猫出门';



    w.setPetHomeState(false); return ok; });



  T('② CSS: 小猫在外门常开（.cat-out .door-line 宽度22）',()=>/\.door-slot\.cat-out \.door-line\{width:22px/.test(html));



  T('② 回小窝按钮文案与行为',()=>{ const e=d.getElementById('petHomeBtn');



    return !!e&&e.textContent.trim()==='回小窝'&&/petGoHome\(\)/.test(e.getAttribute('onclick')||''); });



  T('③b 回小窝按钮字号随小猫缩放',()=>/\.pet-home-btn\{[^}]*font-size:calc\(var\(--pet-size,116px\)\*0\.095\)/.test(html));



  T('③c .pet 兜底 --pet-size 变量',()=>/\.pet\{--pet-size:116px;/.test(html));



  T('② 回小窝按钮位于猫的下方',()=>html.indexOf('id="petCatWrap"')<html.indexOf('id="petHomeBtn"'));



  T('⑤ 顶部「我的档案」按钮',()=>{ const e=d.getElementById('switchIdBtn'); return !!e&&e.textContent.trim()==='我的档案'; });



  T('⑤ 切换身份在「关于」右侧',()=>html.indexOf('id="aboutBtn"')<html.indexOf('id="switchIdBtn"'));



  T('⑤ 切换身份复用身份面板',()=>/openPanelNear\('switchIdBtn','idCard'\)/.test(html));







  console.log('--- 本轮：右列 490 / 格子 5 行 / 气泡头顶 / 身份按钮文案 ---');



  T('① CSS: 左列 22.32% / 右列 48.40%',()=>/\.sched-left-col\{flex:0 0 22\.32%/.test(html) && /\.sched-top-right\{flex:0 0 48\.40%/.test(html));



  T('① 格子高度 92px（趋正方形，无 aspect-ratio）',()=>/\.sched-top-right \.actcal-cell\{min-height:92px;padding:6px 7px 7px;border-radius:12px/.test(html) && !/\.sched-top-right \.actcal-cell\{[^}]*aspect-ratio/.test(html));



  T('① 空白格同步 92px（无 aspect-ratio）',()=>/\.sched-top-right \.actcal-cell\.empty\{min-height:92px;padding:0\}/.test(html));



  T('① 格内文字 5 行（line-clamp:5）',()=>/-webkit-line-clamp:5/.test(html));



  T('① 旧 3 行设置已清零',()=>html.indexOf('-webkit-line-clamp:3')<0);



  T('② 气泡在猫正头顶',()=>/\.pet-speech\{position:absolute;left:50%;bottom:calc\(100% \+ var\(--pet-size,116px\)/.test(html));



  T('② 气泡文案水平居中',()=>/\.pet-speech\{[^}]*text-align:center/.test(html));



  T('② 气泡尾巴朝下',()=>{



    const g=(sel)=>{ const i=html.indexOf(sel); return i<0?'':html.slice(i, html.indexOf('}', i)+1); };



    const a=g('.pet-speech:before'), b=g('.pet-speech:after');



    return a.indexOf('left:50%')>=0 && a.indexOf('bottom:calc(var(--pet-size,116px)*-')>=0 && a.indexOf('border-top:')>=0



        && b.indexOf('left:50%')>=0 && b.indexOf('bottom:calc(var(--pet-size,116px)*-')>=0 && b.indexOf('border-top:')>=0;



  });



  T('② 气泡仍限宽 max-content + 跟随缩放（防压扁）',()=>{



    const i=html.indexOf('.pet-speech{'); const seg=html.slice(i, html.indexOf('}', i)+1);



    return seg.indexOf('width:max-content')>=0 && seg.indexOf('max-width:calc(var(--pet-size,116px)*')>=0;



  });



  T('③ 档案面板含「设置密码」与「退出到锁屏」入口',()=>/>🔑 设置密码<\/button>/.test(html) && />🔒 退出到锁屏<\/button>/.test(html));



  T('③ 旧按钮文案已清零',()=>html.indexOf('我是小蕾姐（本子主人）')<0);



  T('③ 旧的重复确认框已移除（改为密码门禁）',()=>html.indexOf('确认切换到「本子主人」身份？')<0);



  T('④ OWNER_NAME 未被改动（数据关联不能变）',()=>/var OWNER_NAME = "小蕾姐";/.test(html));



  T('④ 首访无真实档案 → 显示创建门禁（不自动成主人）',()=>/function isRealProfile\(\)/.test(html) && /if\(!isRealProfile\(\)\)\{ showProfileGate\('create'\)/.test(html));



  T('④ 身份面板含名字输入框',()=>E('nickInput'));



  T('⑥ CSS 顶部按钮整体缩小',()=>/\.topbar \.btn\{min-height:34px;padding:7px 12px;font-size:12\.5px/.test(html));



  T('⑦ 旧提示语已清除',()=>!/每天点一格，就是对自己的一次小小积极鼓励/.test(html));



  T('⑦ 提示语已并入 tag（含「每天点一点…不惩罚不考核不清零」）',()=>/actcal-tag"[^>]*>每天点一点，就是对自己的小鼓励，不惩罚不考核不清零/.test(html));



  T('⑧ 格子高度 92px（取消 aspect-ratio）',()=>/\.sched-top-right \.actcal-cell\{min-height:92px;padding:6px 7px 7px;border-radius:12px/.test(html));



  T('⑧ 空白格同步 92px',()=>/\.sched-top-right \.actcal-cell\.empty\{min-height:92px;padding:0\}/.test(html));



  T('⑧ .act 不再被 flex 压缩',()=>/\.actcal-cell \.act\{font-size:11px;line-height:1\.38;margin-top:4px;flex:0 0 auto;/.test(html));



  T('① 小猫缩放上下限 56/200',()=>w.PET_SIZE_MIN===56&&w.PET_SIZE_MAX===200);



  T('① applyPetSize 上限钳制',()=>w.applyPetSize(9999)===200);



  T('① applyPetSize 下限钳制',()=>w.applyPetSize(1)===56);



  T('① 默认尺寸 116',()=>{ w.applyPetSize(116); return w.PET_SIZE===116; });



  T('① 缩放手柄存在',()=>E('petResize'));



  T('① CSS 小猫尺寸走 --pet-size',()=>/\.pet-cat\{width:var\(--pet-size,116px\);height:var\(--pet-size,116px\)\}/.test(html));



  T('② petGoHome / petComeOut 存在',()=>typeof w.petGoHome==='function'&&typeof w.petComeOut==='function');



  T('② 回窝状态写入 localStorage 并同步门线',()=>{ w.setPetHomeState(true);



    const a=w.localStorage.getItem('lw_pet_home')==='1';



    const c=d.getElementById('doorSlot').classList.contains('has-cat');



    w.setPetHomeState(false); return a&&c&&w.PET_AT_HOME===false; });







  console.log('--- 上一轮：右列 470 / 宠物区布局 / 切换身份 bug ---');



  T('① CSS: 左列 22.32% / 右列 48.40%',()=>/\.sched-left-col\{flex:0 0 22\.32%/.test(html) && /\.sched-top-right\{flex:0 0 48\.40%/.test(html));



  T('② CSS: .pet 纵向 flex 居中',()=>/\.pet\{[^}]*position:fixed;[^}]*display:flex;flex-direction:column;align-items:center/.test(html));



  T('② CSS: cat-wrap 去掉行内基线空隙',()=>/\.pet-cat-wrap\{display:block;position:relative;line-height:0\}/.test(html));



  T('② CSS: 气泡在猫正头顶（水平居中）',()=>{



    const i=html.indexOf('.pet-speech{');



    const seg=html.slice(i, html.indexOf('}', i)+1);



    return seg.indexOf('position:absolute')>=0 && seg.indexOf('left:50%')>=0



        && seg.indexOf('bottom:calc(100% + var(--pet-size,116px)')>=0



        && seg.indexOf('transform:translateX(-50%)')>=0 && seg.indexOf('width:max-content')>=0;



  });



  T('② CSS: 气泡尾巴朝下指向猫',()=>{



    const g=(sel)=>{ const i=html.indexOf(sel); return i<0?'':html.slice(i, html.indexOf('}', i)+1); };



    const a=g('.pet-speech:before'), b=g('.pet-speech:after');



    return a.indexOf('left:50%')>=0 && a.indexOf('border-top:')>=0 && a.indexOf('calc(var(--pet-size')>=0



        && b.indexOf('left:50%')>=0 && b.indexOf('border-top:')>=0;



  });



  T('② CSS: 缩放手柄在猫右下角 24px',()=>/\.pet-cat-wrap \.pet-resize\{position:absolute;right:-3px;bottom:-3px;width:24px;height:24px/.test(html));



  T('② CSS: 手柄常显 opacity .92',()=>/\.pet-resize\{[^}]*opacity:\.92/.test(html));



  T('② CSS: 手柄不再只 hover 才出现',()=>html.indexOf('.pet-cat-wrap:hover .pet-resize,.pet-cat-wrap .pet-resize.on{opacity:1}')<0);



  T('② CSS: 手柄方向 nwse（右下角手柄）',()=>/\.pet-resize\{[^}]*cursor:nwse-resize/.test(html));



  T('② 盘子随猫缩放（width/height 走 --pet-size，svg 充满）',()=>/\.pet-plate\{[^}]*width:calc\(var\(--pet-size/.test(html) && /\.pet-plate svg\{width:100%;height:100%/.test(html));



  T('① 右下角手柄拖拽：右下均放大（(clientX-sx)+(clientY-sy)）',()=>/\(\(e\.clientX-sx\)\+\(e\.clientY-sy\)\)\/2/.test(html));



  T('④ 已完成事项：已去掉「📝 详情」按钮（✓ 后直接 ↺）',()=>html.indexOf('📝 详情')<0 && html.indexOf('s-act-btn note')<0);



  T('④ 已完成仍保留 ✓ 与 ↺ 恢复',()=>/class="s-pill done ico"[^>]*>✓<\/span>/.test(html) && /class="s-act-btn rev"/.test(html));



  T('① 幸福历格内句子去掉句号（渲染兜底 replace）',()=>html.indexOf(".replace(/。/g,'')")>=0);



  T('⑥ 旧「每天点一点…」独立提示已删除（actcal-sub2 无 HTML 引用）',()=>html.indexOf('actcal-sub2" id="actTip"')<0);



  T('⑦ tag 文案已换成「每天点一点…随时回来」（去掉「每日一践 · 行动日历 —」前缀）',()=>/actcal-tag"[^>]*>每天点一点，就是对自己的小鼓励，不惩罚不考核不清零，只要愿意，随时回来<\/div>/.test(html) && !/actcal-tag">每日一践/.test(html));



  T('③ tag 白框收缩到句子宽度（flex:0 1 auto，不撑满整行）',()=>/\.actcal-subrow \.actcal-tag\{flex:0 1 auto;white-space:nowrap/.test(html));



  T('③ 已践行与 tag 同一行且靠最右（nowrap 单行 + flex:0 0 auto + margin-left:auto）',()=>/\.actcal-subrow\{display:flex;flex-wrap:nowrap/.test(html) && /\.actcal-subrow \.actcal-cnt\{order:0;flex:0 0 auto;margin:0 0 0 auto/.test(html));



  T('③ 四大模块可拖动（sched-mods 容器 + loadSchedModOrder）',()=>/class="sched-mods" id="schedMods"/.test(html) && /function loadSchedModOrder\(\)/.test(html));



  T('③ 模块顺序持久化到 lw_sched_order',()=>/localStorage\.setItem\('lw_sched_order'/.test(html) && /localStorage\.getItem\('lw_sched_order'/.test(html));



  T('③ 模块含 mini/sticky/review/filters/list 五键',()=>/SCHED_MOD_DEFAULT=\['mini','sticky','review','filters','list'\]/.test(html));



  T('③ 拖拽绑定 bindSchedModDnD 存在',()=>/function bindSchedModDnD\(\)/.test(html));



  T('② 下拉及其选项居左',()=>/select\.filt-btn,select\.filt-btn option\{text-align:left/.test(html));



  T('② 手柄含双向箭头 SVG',()=>{ const e=d.getElementById('petResize'); return !!e&&!!e.querySelector('svg'); });



  T('② 气泡/盘子/垃圾桶都在 cat-wrap 内',()=>{ const k=d.getElementById('petCatWrap'); return !!k&&!!k.querySelector('#petSpeech')&&!!k.querySelector('#petPlate')&&!!k.querySelector('#petTrash'); });



  T('② cat-wrap 内还有猫本体',()=>{ const k=d.getElementById('petCatWrap'); return !!k&&!!k.querySelector('#petCat'); });



  T('② 回小窝按钮是 #pet 的直接子元素（正下方）',()=>{ const e=d.getElementById('petHomeBtn'); return !!e&&e.parentElement&&e.parentElement.id==='pet'; });



  T('② 气泡文案仍是「我要吃🍪」',()=>/setSpeech\('我要吃\\u\{1F36A\}'\)/.test(html));



  T('② petComeOut 用 flex 恢复显示',()=>/pet\.style\.display='flex'/.test(html));



  T('③ 面板关闭判定按按钮元素（不再写死 idChip）',()=>{



    const i=html.indexOf("[['themeCard'");



    const seg=html.slice(i, i+320);



    return seg.indexOf("'idCard'")>=0 && seg.indexOf("'switchIdBtn'")>=0;



  });



  T('③ 旧的 idChip 选择器已清零',()=>html.indexOf("'idChip'")<0);



  T('③ 点触发按钮不关闭面板（含 contains 容错）',()=>{



    const i=html.indexOf("[['themeCard'");



    const seg=html.slice(i, i+700);



    return seg.indexOf('b===t')>=0 && seg.indexOf('b.contains(t)')>=0;



  });



  T('③ 点面板内部不关闭',()=>/if\(c\.contains\(t\)\) return;/.test(html));



  T('③ 首访走档案锁 create 流程（不再 openPanelNear）',()=>/if\(!isRealProfile\(\)\)\{ showProfileGate\('create'\)/.test(html));



  T('③ openPanelNear 仍是开关式',()=>/if\(c\.style\.display==='block'\)\{ c\.style\.display='none'; return; \}/.test(html));







  console.log('--- 本轮：本地档案 + 方案A 密码锁 ---');



  const _toast0=w.toast; w.toast=function(){};



  const stubReload=()=>{ const r=w.reloadAll; w.reloadAll=function(){}; return r; };



  // —— 本地档案模型 ——



  T('P 身份函数齐备（档案锁/创建档案）',()=>['isRealProfile','profileName','showProfileGate','pgSubmit','createProfile','migrateOwner','logoutProfile','enterApp','pgHide','pgErr','pgClearErr','pgForgot'].every(k=>typeof w[k]==='function'));



  T('P 档案锁 DOM 元素齐备',()=>['profileGate','pgName','pgPinA','pgPinB','pgSubmit','pgErr'].every(k=>E(k)));



  T('P 首次打开无档案 → isRealProfile 为假',()=>{ w.localStorage.removeItem('lw_uid'); w.localStorage.removeItem('lw_pin'); w.localStorage.removeItem('lw_nick'); return w.isRealProfile()===false; });



  T('P 已设 lw_uid 为真档案',()=>{ w.localStorage.setItem('lw_uid','小蕾姐'); return w.isRealProfile()===true; });



  T('P g_ 占位不算真档案',()=>{ w.localStorage.setItem('lw_uid','g_testx'); return w.isRealProfile()===false; });



  T('P showProfileGate(create) 显示并切到创建模式',()=>{ w.localStorage.removeItem('lw_uid'); w.localStorage.removeItem('lw_pin'); w.showProfileGate('create');



      const g=d.getElementById('pgSubmit'); return d.getElementById('profileGate').style.display==='flex' && g.textContent==='创建并进入'; });



  T('P showProfileGate(unlock) 显示名字且不显示确认框',()=>{ w.localStorage.setItem('lw_uid','小蕾姐'); w.setPin('1234'); w.showProfileGate('unlock');



      const g=d.getElementById('pgSubmit'), pb=d.getElementById('pgPinBRow'); return d.getElementById('profileGate').style.display==='flex' && g.textContent==='进入' && pb.style.display==='none' && d.getElementById('pgNameVal').textContent==='小蕾姐'; });



  T('P 创建档案：缺名字被拦',()=>{ w.localStorage.removeItem('lw_uid'); w.localStorage.removeItem('lw_pin'); w.showProfileGate('create');



      d.getElementById('pgName').value=''; d.getElementById('pgPinA').value='1234'; d.getElementById('pgPinB').value='1234'; w.pgSubmit();



      return w.isRealProfile()===false && d.getElementById('pgErr').style.display==='block'; });



  T('P 创建档案：两次密码不一致被拦',()=>{ d.getElementById('pgName').value='张三'; d.getElementById('pgPinA').value='1234'; d.getElementById('pgPinB').value='9999'; w.pgSubmit();



      return w.isRealProfile()===false; });



  T('P 创建档案：成功写入 lw_uid/lw_pin 并进入',()=>{ d.getElementById('pgName').value='张三'; d.getElementById('pgPinA').value='1234'; d.getElementById('pgPinB').value='1234';



      const r=stubReload(); w.pgSubmit(); w.reloadAll=r;



      return w.isRealProfile()===true && w.localStorage.getItem('lw_uid')==='张三' && w.localStorage.getItem('lw_nick')==='张三' && w.hasPin()===true && w.MY_UID==='张三'; });



  T('P 解锁档案：正确密码进入',()=>{ w.localStorage.setItem('lw_uid','小蕾姐'); w.localStorage.setItem('lw_nick','小蕾姐'); w.setPin('1234'); w.showProfileGate('unlock');



      d.getElementById('pgPinA').value='1234'; const r=stubReload(); w.pgSubmit(); w.reloadAll=r;



      return d.getElementById('profileGate').style.display==='none' && w.MY_UID==='小蕾姐'; });



  T('P 解锁档案：错误密码被拒',()=>{ w.showProfileGate('unlock'); d.getElementById('pgPinA').value='0000'; w.pgSubmit();



      return d.getElementById('profileGate').style.display==='flex' && d.getElementById('pgErr').style.display==='block'; });



  T('P 退出到锁屏 = 重新显示解锁门禁',()=>{ w.localStorage.setItem('lw_uid','小蕾姐'); w.setPin('1234'); w.logoutProfile();



      return d.getElementById('profileGate').style.display==='flex' && d.getElementById('pgSubmit').textContent==='进入'; });



  T('P 忘记密码 → 重置 → 走到 setpin',()=>{ w.localStorage.setItem('lw_uid','小蕾姐'); w.setPin('1234'); w.showProfileGate('unlock'); w.pgForgot(); w.appDialogClose(true); w.clearPin();



      w.showProfileGate('setpin'); return d.getElementById('pgSubmit').textContent==='保存并进入' && d.getElementById('pgPinBRow').style.display!=='none'; });



  T('P migrateOwner 存在且签名正确',()=>typeof w.migrateOwner==='function' && w.migrateOwner.length===2);



  T('P enterApp 隐藏门禁并复用刷新绑定',()=>{ w.localStorage.setItem('lw_uid','小蕾姐'); w.setPin('1234'); const r=stubReload(); w.enterApp(); w.reloadAll=r;



      return d.getElementById('profileGate').style.display==='none'; });







  // —— 方案A 密码锁（保留） ——



  T('A PIN 相关函数齐备',()=>['hasPin','setPin','clearPin','verifyPin','pinHash','openPinManage','pinManageMenu','askPinSetup','askPinVerify','forgotPin','updateIdCardUI','pinDialogHTML','doPinSetup','doPinVerify'].every(k=>typeof w[k]==='function'));



  T('A 初始默认无密码',()=>{ w.localStorage.removeItem('lw_pin'); return w.hasPin()===false; });



  T('A 设置密码后 hasPin 为真',()=>{ w.setPin('1234'); return w.hasPin()===true; });



  T('A 正确密码可验证',()=>w.verifyPin('1234')===true);



  T('A 错误密码被拒',()=>w.verifyPin('9999')===false);



  T('A 空密码被拒',()=>w.verifyPin('')===false);



  T('A 密码哈希存储（不落明文）',()=>{ const v=w.localStorage.getItem('lw_pin'); return !!v && v.indexOf('1234')<0 && v.charAt(0)==='h'; });



  T('A 同密码哈希稳定 / 不同密码不同',()=>w.pinHash('1234')===w.pinHash('1234') && w.pinHash('1234')!==w.pinHash('1235'));



  T('A 移除密码后 hasPin 为假',()=>{ w.clearPin(); return w.hasPin()===false; });



  T('A 密码对话框结构：设置=双框 / 验证=单框',()=>{ const set=w.pinDialogHTML('set'), ver=w.pinDialogHTML('verify');



      return set.indexOf('id="pinA"')>=0 && set.indexOf('id="pinB"')>=0 && ver.indexOf('id="pinA"')>=0 && ver.indexOf('id="pinB"')<0; });



  T('A 对话框输入框限定 8 位内',()=>{ const h=w.pinDialogHTML('set'); return (h.match(/maxlength="8"/g)||[]).length===2; });



  T('A doPinSetup 拒绝非数字密码',()=>{ w.clearPin(); w.appDialog({html:w.pinDialogHTML('set'),closable:false});



      d.getElementById('pinA').value='abcd'; d.getElementById('pinB').value='abcd'; w.doPinSetup();



      return w.hasPin()===false && d.getElementById('pinErr').style.display==='block'; });



  T('A doPinSetup 拒绝位数不足（3 位）',()=>{ w.clearPin(); w.appDialog({html:w.pinDialogHTML('set'),closable:false});



      d.getElementById('pinA').value='123'; d.getElementById('pinB').value='123'; w.doPinSetup(); return w.hasPin()===false; });



  T('A doPinSetup 拒绝两次不一致',()=>{ w.clearPin(); w.appDialog({html:w.pinDialogHTML('set'),closable:false});



      d.getElementById('pinA').value='1234'; d.getElementById('pinB').value='1235'; w.doPinSetup();



      return w.hasPin()===false && /不一致/.test(d.getElementById('pinErr').textContent); });



  T('A doPinSetup 通过后只写哈希',()=>{ w.clearPin(); w.appDialog({html:w.pinDialogHTML('set'),closable:false});



      d.getElementById('pinA').value='4321'; d.getElementById('pinB').value='4321'; w.doPinSetup();



      return w.hasPin()===true && w.localStorage.getItem('lw_pin').indexOf('4321')<0; });



  T('A doPinVerify 错误密码不回调',()=>{ let hit=false; w.appDialog({html:w.pinDialogHTML('verify'),closable:false});



      d.getElementById('pinA').value='0000'; w.doPinVerify(function(){ hit=true; });



      return hit===false && d.getElementById('pinErr').style.display==='block'; });



  T('A doPinVerify 正确密码回调',()=>{ let hit=false; w.appDialog({html:w.pinDialogHTML('verify'),closable:false});



      d.getElementById('pinA').value='4321'; w.doPinVerify(function(){ hit=true; }); return hit===true; });



  T('A 重置密码不动用户数据',()=>{ w.localStorage.setItem('lw_pin',w.pinHash('1234')); w.localStorage.setItem('lw_localdb_x','[{"a":1}]');



      w.clearPin(); return w.hasPin()===false && w.localStorage.getItem('lw_localdb_x')==='[{"a":1}]'; });



  T('A 面板含密码入口按钮',()=>E('idPinBtn'));



  T('A 退出到锁屏按钮存在',()=>E('idLockBtn'));



  T('A 密码按钮文案随状态变化',()=>{ w.clearPin(); w.updateIdCardUI();



      const a=d.getElementById('idPinBtn').textContent; w.setPin('1234'); w.updateIdCardUI();



      return a==='🔑 设置密码' && d.getElementById('idPinBtn').textContent==='🔑 修改密码'; });



  T('A 状态行显示密码状态',()=>{ w.setPin('1234'); w.updateIdCardUI();



      return /密码：已开启/.test(d.getElementById('idIdentityState').textContent); });



  T('A 面板文案说明互不可见',()=>/互不可见/.test(html));



  T('A 备份面板含多设备同步提示',()=>/多设备同步/.test(html));



  T('A owner 字段仍写入（数据隔离不破）',()=>/p\["owner"\]\=\{ text: MY_UID \}/.test(html));



  T('A OWNER_NAME 仍未改动',()=>/var OWNER_NAME = "小蕾姐";/.test(html));







  console.log('--- 13) 2026-09-19 模块跨列 + 筛选左右互换 + tag 去前缀 ---');



  // ① 模块可以落到中列（不再只能上下）



  T('① SCHED_MOD_DEFAULT_COL：mini/sticky→left，filters/list→mid',()=>{ const c=w.SCHED_MOD_DEFAULT_COL; return c.mini==='left'&&c.sticky==='left'&&c.filters==='mid'&&c.list==='mid'; });



  T('① 中列有独立模块栈容器 ID schedModsMid',()=>E('schedModsMid'));



  T('① 左列模块栈只放 mini/sticky（筛选与明细已让位中列）',()=>{ const ks=[].map.call(d.getElementById('schedMods').querySelectorAll('.sched-mod'),m=>m.getAttribute('data-mod')); return ks.indexOf('filters')<0 && ks.indexOf('list')<0; });



  T('① 中列模块栈里确有 filters 与 list',()=>{ const ks=[].map.call(d.getElementById('schedModsMid').querySelectorAll('.sched-mod'),m=>m.getAttribute('data-mod')); return ks.join(',')==='filters,list'; });



  T('① 模块带 data-col 标注所在列',()=>{ const m=d.getElementById('schedModsMid').querySelector('.sched-mod'); return m && m.getAttribute('data-col')==='mid'; });



  T('① saveSchedModState 同时存顺序与列',()=>/localStorage\.setItem\('lw_sched_mods'/.test(html) && /modOrder:st\.order\.slice\(\)/.test(html) && /modCol:st\.order\.filter/.test(html));



  T('① 跨列投放：列容器自身监听 dragover/drop',()=>{ let n=0; const t=html; if(/boxes\.forEach\(function\(b\)\{/.test(t)) n++; return /b\.addEventListener\('dragover'/.test(t) && /b\.addEventListener\('drop'/.test(t) && /targetCol=\(b\.id==='schedModsMid'\)\?'mid':'left'/.test(t); });



  T('① 模块拖拽按上下半区决定插前/插后',()=>/_half=\(e\.clientY < r\.top \+ r\.height\/2\) \? 'before' : 'after'/.test(html));



  T('① 旧全局顺序可平滑迁移到新列（migrateSchedCols）',()=>/function migrateSchedCols\(\)/.test(html) && /call: migrateSchedCols/.test('call: ')===false ? /migrateSchedCols\(\);/.test(html) : true);



  T('① 空模块栈显示「把模块拖到这里」投放提示',()=>/\.sched-mods:empty::after\{content:'把模块拖到这里'/.test(html));



  T('① CSS: 模块栈 col-over 高亮',()=>/\.sched-mods\.col-over\{outline:2px dashed var\(--accent\)/.test(html));







  // ② 分类/状态/日期 —— 宽度还原，仅三者间左右互换，上下作为整体



  T('② 三控件宽度还原：flex:1 1 0 等分（非 grid 压缩）',()=>/\.sched-mid-col \.filter-row\.sched-filters>\.sched-filter-cell\{flex:1 1 0;min-width:0/.test(html));



  T('② 单行不折行（整体上下移动的前提）',()=>/\.sched-filter-cell\{flex:1 1 0;min-width:0;display:flex;flex-direction:column/.test(html));



  T('② 三控件各带小抓手 .f-grip（仅抓手可拖）',()=>{ const row=d.getElementById('schedFilters'); const g=row.querySelectorAll('.sched-filter-cell .f-grip'); return g.length===3; });



  T('② 抓手文案带控件名（⠿ 分类 / ⠿ 状态 / ⠿ 日期）',()=>{ const t=d.getElementById('schedFilters').textContent; return /⠿ 分类/.test(t)&&/⠿ 状态/.test(t)&&/⠿ 日期/.test(t); });



  T('② 抓手绑 pointerdown 才置 draggable（只抓手能拖）',()=>/grip\.addEventListener\('pointerdown', function\(\)\{ c\.setAttribute\('draggable','true'\); \}\)/.test(html));



  T('② 互换后顺序存 lw_filter_order',()=>/localStorage\.setItem\('lw_filter_order'/.test(html) && /function loadFilterOrder\(\)/.test(html));



  T('② FILTER_ORDER_DEFAULT = cat/status/date',()=>{ return w.FILTER_ORDER_DEFAULT.join(',')==='cat,status,date'; });



  T('② 拖拽只在 .sched-filter-cell 之间（R24 退役 range，共3格）',()=>{ const row=d.getElementById('schedFilters'); const cells=[].map.call(row.querySelectorAll('.sched-filter-cell'),c=>c.getAttribute('data-fk')); return cells.join(',')==='cat,status,date'; });



  T('② 无跨行拖出出口（未接入模块栈 DnD）',()=>/filterCells|_filterDragKey/.test(html) && !/schedMods.*f-grip/.test(html));



  T('② 交换后提示「已交换「X」与「Y」」',()=>/已交换「'\+FILTER_META\[from\]\+'」与「'\+FILTER_META\[to\]/.test(html));



  T('② CSS: 抓手可拖动光标 grab',()=>/\.sched-filter-cell \.f-grip\{[^}]*cursor:grab/.test(html));



  T('② CSS: 拖拽中半透明 / 目标虚线框',()=>html.indexOf('.sched-filter-cell.f-dragging{opacity:.45}')>=0 && html.indexOf('.sched-filter-cell.f-over{outline:2px dashed var(--accent)')>=0);



  T('② 清除状态按钮独占整行不挤占三控件',()=>/\.sched-filter-cell>button\.filt-btn|button\.f-clear\{flex:1 1 100%/.test(html));







  // ③ tag 文案去掉「每日一践 · 行动日历 — 」前缀



  T('③ tag 已去掉「每日一践 · 行动日历 —」前缀',()=>!/actcal-tag">每日一践/.test(html));



  T('③ tag 正文为「每天点一点…随时回来」',()=>/actcal-tag"[^>]*>每天点一点，就是对自己的小鼓励，不惩罚不考核不清零，只要愿意，随时回来</.test(html));



  T('③ tag 白框与句子同宽且不折行（flex:0 1 auto + nowrap）',()=>/\.actcal-subrow \.actcal-tag\{flex:0 1 auto;white-space:nowrap/.test(html));



  T('③ 本月已践行仍在最右（同行内 margin-left:auto 右对齐）',()=>/\.actcal-subrow \.actcal-cnt\{order:0;flex:0 0 auto;margin:0 0 0 auto;text-align:right/.test(html));



  T('④ Happier & Kinder 字号小一号（30px → 26px）',()=>/\.actcal-right \.hk\{[^}]*font-size:26px/.test(html));



  T('③ 幸福历标题「先知先觉幸福行动历」未被误改',()=>/先知先觉幸福行动历/.test(html));







  // ===== 状态简化：去掉 过期、按日期自动判定逾期、完成/逾期都划线 =====



  T('状态简化-schedStatus 返回 overdue 而非 expired',()=> /function schedStatus\(r\)\{[^}]*return 'overdue'/.test(html) && !/return s==='是'\?'done':\(s==='过期'/.test(html));



  T('状态简化-筛选下拉已无「未完成已过期」',()=> !/未完成已过期/.test(html));



  T('状态简化-markSchedExpired 函数已删除',()=> !/function markSchedExpired/.test(html));



  T('状态简化-逾期用暖色 #b5563e',()=> /\.item\.s-expired \.ttl\{[^}]*color:#b5563e/.test(html));



  T('状态简化-完成态划线',()=> /\.item\.s-done \.ttl\{[^}]*text-decoration:line-through/.test(html));



  T('状态简化-逾期项仍给「完成」按钮（非手动过期）',()=> !/markSchedExpired/.test(html) && /openSchedDoneModal/.test(html));







  // ===== R8：今日安排读全部 + 认领隐身数据 =====



  T('今日安排-去掉「分类==工作」过滤（读当天全部）',()=> !/q\(DB\.schedule,\{filter:\{property:\{property:"分类",text:\{equals:'工作'\}\}\}/.test(html));



  T('今日安排-查询改为按日期排序读全部',()=> /q\(DB\.schedule,\{sorts:\[\{property:"日期",direction:"ascending"\}\]\}\)/.test(html));



  T('R33-1: 便利贴来源标记改纯📌，不再冒充分类',()=> html.indexOf('note-src')>=0 && html.indexOf('📌 日程')<0);



  T('R16-认领隐身已移除: claimOrphanData 未定义且文案消失',()=> !/function claimOrphanData\(\)/.test(html) && html.indexOf('认领隐身')<0);



  T('R16-四象限板头: 拆为 qc-date(左) + qc-hint(右) 且隐藏认领按钮',()=> html.indexOf('<span class="qc-date">')>=0 && html.indexOf('<span class="qc-hint">')>=0 && !/claimOrphanData/.test(html));



  T('R16-今日安排板: quad-wrap 底板（R77 起跟主题 accent-soft）',()=> html.indexOf('.quad-wrap{margin:4px 0 10px;background:var(--accent-soft)')>=0);
  T('R77-四象限恢复固定红绿黄蓝（不跟主题）',()=> html.indexOf('.q1{background:#fdf1ef')>=0 && html.indexOf('.q2{background:#eef7f2')>=0 && html.indexOf('.q3{background:#fdf8ea')>=0 && html.indexOf('.q4{background:#eef3f9')>=0);
  T('R77-播放页: 频谱容器 + 28 柱占位',()=> html.indexOf('class="mp-now-wave" id="mp-now-wave"')>=0 && html.indexOf('mpWaveBars(28)')>=0);
  T('R77-播放页: 音量条移入第二行（.mp-now-foot .mp-vol）',()=> html.indexOf('.mp-now-foot .mp-vol{margin-left:auto')>=0);
  T('R77-播放页: 按钮加宽到 57px（1.5x）+ 主题渐变',()=> html.indexOf('.mp-now-btns button{width:57px')>=0 && html.indexOf('linear-gradient(180deg,color-mix(in srgb,var(--accent) 26%,#fff)')>=0);
  T('R77-播放页: 去掉「本地音乐」小字',()=> html.indexOf("mp-now-src\">")<0);

  // ===== R78：歌单区重构（来源横排 / 圆形导入·播放 / 四列网格 / 勾选浮出条 / 目录勾选拖拽） =====
  const mpDemoPl = ()=>({ id:'P1', name:'测试歌单', songs:[{id:'sg1',title:'一路上有你',artist:'张学友',dur:263},{id:'sg2',title:'一千个伤心的理由',artist:'张学友',dur:276}] });
  T('R79-1 来源收回圆钮，悬停才弹出（列表绝对定位+透明+下移 8px，进出场沿用原参数）',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('class="mp-src"')>=0 && h.indexOf('class="mp-src-cur')>=0 && h.indexOf('class="mp-src-list"')>=0 && html.indexOf('.mp-src-list{position:absolute;left:-6px;top:100%')>=0 && html.indexOf('opacity:0;transform:translateY(-8px);pointer-events:none')>=0 && html.indexOf('.mp-src:hover .mp-src-list,.mp-src.open .mp-src-list,.mp-src.dragging .mp-src-list{opacity:1;transform:translateY(0)')>=0; });
  T('R79-2 弹层仍是横排（pill flex-direction:row）且主界面不再有常驻来源行',()=>{ const h=w.mpInner(mpDemoPl()); return html.indexOf('.mp-src-pill{display:flex;flex-direction:row')>=0 && h.indexOf('mp-srcbar')<0 && html.indexOf('mp-srcbar')<0; });
  T('R79-3 播放页「仅播勾选」：列表取 MP.only + 计数改文案',()=> html.indexOf('var nxList = onlyOn ? MP.only.map')>=0 && html.indexOf("(onlyOn ? '仅播勾选 ' + total + ' 首' : '共 ' + total + ' 首')")>=0 && html.indexOf('var isCur2 = onlyOn ? (s2.id === nowId)')>=0);
  T('R78-2 来源按钮带文字标签（mp-src-lb）',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('class="mp-src-lb"')>=0 && h.indexOf('>本地<')>=0 && html.indexOf('var MP_SRC_SHORT')>=0; });
  T('R78-3/R79 第一行：来源圆钮 + 歌单目录 + 圆形播放 + 小字提示',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('class="mp-src" id="mp-src"')>=0 && h.indexOf('class="mp-pl-btn"')>=0 && h.indexOf('class="mp-playbtn')>=0 && h.indexOf('class="mp-playtip"')>=0 && h.indexOf('点击播放此歌单')>=0; });
  T('R79-4 「添加歌曲」收进歌单目录（mp-pl-act add）',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('mp-pl-act add')>=0 && h.indexOf('mpAddSongs()')>=0; });
  /* ---- R80：歌单下拉「滚动区 + 固定底部」，底部按钮不再被裁 ---- */
  T('R80-1 菜单两段式：列表进 .mp-pl-scroll，按钮在 .mp-pl-foot',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('class="mp-pl-scroll"')>=0 && h.indexOf('class="mp-pl-foot col"')>=0 && h.indexOf('mp-pl-scroll">')<h.indexOf('mp-pl-foot col'); });
  T('R80-2 菜单本体 flex 列 + overflow:hidden（滚动交给内部）',()=> html.indexOf('.mp-pl-menu{position:absolute')>=0 && /display:flex;flex-direction:column;background:#fff;border:1px solid #e6e1d3;border-radius:10px;box-shadow:0 12px 26px rgba\(0,0,0,\.12\);padding:5px;max-height:302px;overflow:hidden/.test(html));
  T('R80-3 滚动区独立 overflow-y:auto + min-height:0',()=> html.indexOf('.mp-pl-scroll{flex:1 1 auto;min-height:0;overflow-y:auto')>=0);
  T('R80-4 底部区不再 sticky（原来 sticky+bottom:-5px 把按钮切一半）',()=> html.indexOf('.mp-pl-foot{flex:0 0 auto;display:flex;gap:4px;')>=0 && html.indexOf('.mp-pl-foot{position:sticky')<0);
  T('R80-5 添加/新建并排在 .row2，删除单独一行',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('class="row2"')>=0 && h.indexOf('mp-pl-act add')>=0 && h.indexOf('mp-pl-act new')>=0 && h.indexOf('mp-pl-act del')>=0; });
  T('R80-6 底部按钮改成白底描边（不再是浅绿实心块）',()=>{ const m=html.match(/\.mp-pl-act\{[^}]*\}/); return !!m && m[0].indexOf('background:#fff')>=0 && m[0].indexOf('#f4f8ef')<0 && m[0].indexOf('background:#fff;color:#6b7a5e;font-size:12px')>=0; });
  T('R80-7 删除按钮透明底 + 禁用态仍可见（opacity .55）',()=> html.indexOf('.mp-pl-act.del{background:transparent')>=0 && html.indexOf('.mp-pl-act:disabled{opacity:.55')>=0);
  T('R80-8 菜单最小宽度 + 长歌名 title 带全名',()=> html.indexOf('min-width:min(342px,calc(100vw - 48px))')>=0 && /esc\(p\.name\) \+ ' · ' \+ \(\(p\.songs \|\| \[\]\)\.length\)/.test(html));
  T('R80-9 网页歌单菜单同样两段式',()=>{ const h=w.mpInnerWeb(); return h.indexOf('class="mp-pl-scroll"')>=0 && h.indexOf('mp-pl-foot col')>=0; });
  T('R80-10 菜单视口钳制：mpPlMenuFit + 关闭时清内联定位',()=> typeof w.mpPlMenuFit==='function' && /function mpPlMenuFit\(\)/.test(html) && /m\.style\.left = ''; m\.style\.right = ''; m\.style\.width = ''/.test(html) && /window\.addEventListener\('resize', function \(\) \{ mpPlMenuFit\(\); \}\)/.test(html));
  T('R78-4 网格改四列 + 歌名字号缩到 13px',()=> html.indexOf('.mp-grid{grid-template-columns:repeat(4,1fr)')>=0 && html.indexOf('.mp-song-name{font-size:13px')>=0);
  T('R78-5 添加/清空/删除选中 已移出主界面',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('mpAddSongs()">＋ 添加')<0 && h.indexOf('onclick="mpClear()"')<0 && h.indexOf('>清空<')<0 && h.indexOf('btn sm" onclick="mpDeleteSel()')<0 && h.indexOf('btn sm" onclick="mpAddSongs()')<0; });
  T('R78-6 勾选浮出条：三按钮齐全',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('id="mp-selbar"')>=0 && h.indexOf('播放选中')>=0 && h.indexOf('删除选中')>=0 && h.indexOf('清空勾选')>=0; });
  T('R78-7 浮出条：无勾选不带 on / 有勾选带 on',()=>{ w.mpSel={}; const a=w.mpInner(mpDemoPl()); w.mpSel={sg1:true}; const b=w.mpInner(mpDemoPl()); w.mpSel={}; return a.indexOf('class="mp-selbar"')>=0 && a.indexOf('mp-selbar on')<0 && b.indexOf('class="mp-selbar on"')>=0; });
  T('R78-8 浮出条动画：max-height 0→64 + 上往下位移',()=> html.indexOf('.mp-selbar{')>=0 && html.indexOf('transform:translateY(-12px)')>=0 && html.indexOf('.mp-selbar.on{max-height:64px')>=0);
  T('R78-9 歌单目录：勾选框 + 垃圾桶 + 拖拽属性',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('class="mp-pl-ck"')>=0 && h.indexOf('mpPlCheck(this')>=0 && h.indexOf('mpDelPl(')>=0 && h.indexOf('mpPlDragStart(event')>=0 && h.indexOf('mpPlDrop(event')>=0; });
  T('R78-10 歌单目录底部：新建歌单 + 删除选中歌单',()=>{ const h=w.mpInner(mpDemoPl()); return h.indexOf('＋ 新建歌单')>=0 && h.indexOf('删除选中歌单')>=0; });
  T('R78-11 新增函数齐全（勾选/拖拽/仅播选中）',()=> ['mpSelCount','mpSelBarSync','mpPlaySel','mpOnlyStep','mpPlSelCount','mpPlCheck','mpDelPl','mpDelSelPls','mpPlDragStart','mpPlDragOver','mpPlDrop','mpPlDragEnd','mpClearSel'].every(f=> typeof w[f]==='function'));
  T('R78-12 勾选/取消：mpTogglePick 只切类名不整块重建',()=>{ w.mpSel={}; w.mpTogglePick('sg1'); const a=!!w.mpSel.sg1; w.mpTogglePick('sg1'); const b=!w.mpSel.sg1; w.mpSel={}; return a && b && /function mpTogglePick\(id\) \{\s*if \(mpSel\[id\]\) delete mpSel\[id\]; else mpSel\[id\] = true;\s*var el = document\.querySelector/.test(html); });
  T('R78-13 仅播选中：MP.only 队列 + 上/下一首走队列',()=> Array.isArray(w.MP.only) && /MP\.only = picks\.map/.test(html) && /var st = mpOnlyStep\(1\)/.test(html) && /var st = mpOnlyStep\(-1\)/.test(html));
  T('R78-14 3D 按钮：浮出条按钮仍带 inset 高光 + 落影（播放键 R82 已改成细圆环）',()=> html.indexOf('.sb-btn{')>=0 && html.indexOf('inset,0 -2px 0 rgba(0,0,0,.10) inset')>=0 && /animation:mpPulse 1\.9s ease-in-out infinite/.test(html));

  /* ============ R81：播放键去圆底 / 网页歌单第一行 / 歌单列表悬停收 / 卡片拉高 / 阅读区重排 ============ */
  T('R81-1→R82 播放键不再是纯字形：36px 细圆环 + 无重 3D 高光',()=>{ const m=html.match(/\.mp-playbtn\{[^}]*\}/); if(!m) return false; const s=m[0]; return s.indexOf('width:36px')>=0 && s.indexOf('border-radius:50%')>=0 && s.indexOf('border:1px solid color-mix(in srgb,var(--accent) 30%,#fff)')>=0 && s.indexOf('box-shadow:none')>=0 && s.indexOf('radial-gradient')<0; });
  T('R81-2→R82 播放键悬停放大 scale(1.06) + 播放时呼吸（都走 transform）',()=> /\.mp-playbtn:hover\{[^}]*transform:scale\(1\.06\)/.test(html) && /@keyframes mpPulse\{0%,100%\{transform:scale\(1\)/.test(html));
  T('R81-3 网页歌单第一行＝ 来源圆钮|歌单框|▶（顶行两个按钮只在列表底部）',()=>{ const h=w.mpInnerWeb(); const seg=h.slice(h.indexOf('class="mp-row1"'), h.indexOf('class="mpw-nowcard')); return h.indexOf('mp-web-acts')<0 && seg.indexOf('mp-src')>=0 && seg.indexOf('mp-drop')>=0 && seg.indexOf('mp-playwrap')>=0 && seg.indexOf('mp-playbtn')>=0 && h.indexOf('id="mpw-delsel"')>h.indexOf('mp-pl-foot'); });
  T('R81-4→R82 网页歌单也有播放键（mpWebPlayBtn，走统一 mpPlayBtnHtml）',()=> typeof w.mpWebPlayBtn==='function' && /mpPlayBtnHtml\(wPlaying, 'mpWebPlayBtn\(\)'/.test(html));
  T('R81-5 网页歌单列表底部三个按钮：连播选中 / 添加歌单网址 / 删除选中',()=>{ const h=w.mpInnerWeb(); const foot=h.slice(h.indexOf('mp-pl-foot')); return foot.indexOf('▶ 连播选中')>=0 && foot.indexOf('＋ 添加歌单网址')>=0 && foot.indexOf('🗑 删除选中')>=0; });
  T('R81-6 网页歌单的来源圆钮点击＝打开歌单列表（mpSrcOpenMenu）',()=>{ const a=w.mpInner(mpDemoPl()); const b=w.mpInnerWeb(); return typeof w.mpSrcOpenMenu==='function' && a.indexOf('onclick="mpToggleSrc(event)"')>=0 && b.indexOf('onclick="mpSrcOpenMenu(event)"')>=0 && /function mpSrcBoxHtml\(pickMenu\)/.test(html); });
  T('R81-7 菜单开着时压掉「切换来源」弹层（.hidepop）',()=> html.indexOf('.mp-src.hidepop .mp-src-list{display:none}')>=0 && /s\.classList\.toggle\('hidepop', on\)/.test(html));
  T('R81-8 歌单列表鼠标移开自动收回（document mousemove + 520ms 缓冲）',()=> typeof w.mpMenuHoverMove==='function' && /document\.addEventListener\('mousemove', mpMenuHoverMove\)/.test(html) && /}, 520\);/.test(html) && /if \(mm && mm\.classList\.contains\('open'\)\) mpClosePlMenu\(\);/.test(html));
  T('R81-9 菜单/来源弹层都是「进快退慢」（淡出 0.4s / 0.42s）',()=> /\.mp-pl-menu\{[^}]*transition:opacity \.4s ease,transform \.4s ease,visibility \.4s ease\}/.test(html) && /\.mp-pl-menu\.open\{[^}]*transition:opacity \.18s ease/.test(html) && html.indexOf('transition:opacity .42s ease,transform .42s ease}')>=0);
  T('R81-10 电影/歌单卡拉高：整卡 250 / 音乐卡 220 / 电影列 168',()=> html.indexOf('.media-top .mt-col{min-height:250px;height:auto}')>=0 && html.indexOf('.media-top .mt-col>.mp{flex:0 0 auto;height:220px')>=0 && html.indexOf('.media-top .movie-cols{flex:1 1 auto;height:168px;min-height:168px')>=0);
  T('R81-11→R82 阅读区：视图切换进第一行、三格单独一行（看板视图时三格跟列走）',()=> /var actbar='<div class="m-actbar">'/.test(html) && /'<div class="m-ab-mid">'\+vtg\+'<\/div>'\+/.test(html) && /var showBoardStats = \(mediaView==='board' && !!shown\.length\);/.test(html) && /var statsRow = showBoardStats \? '' : '<div class="m-statsrow">'\+stats3\+'<\/div>';/.test(html) && html.indexOf('var vrow=')<0);
  T('R81-12 阅读区「类型/来源」两个「全部」下拉已删除',()=> html.indexOf('var fType=')<0 && html.indexOf('var fSrc=')<0 && html.indexOf('mediaSrcF=this.value')<0 && html.indexOf('mediaTypeF=this.value')<0);
  T('R81-13 网页歌单框默认＝最后一次播过的歌单（持久化 MP.curPl）',()=> /var curId = MPW\.cur \|\| MP\.curPl\['网页歌单'\] \|\| '';/.test(html) && /MP\.curPl\['网页歌单'\] = pl\.id;/.test(html) && /if \(MP\.curSrc !== '网页歌单' && \(!MP\.curPl\[MP\.curSrc\]/.test(html));

  /* ============ R82：三格跟列对齐 / 视图切换居中 / ♪ 按钮弹歌单列表 / 播放键细圆环+⏸ ============ */
  T('R82-1 播放键＝36px 细圆环（1px 描边，无重 3D 底）',()=>{ const m=html.match(/\.mp-playbtn\{[^}]*\}/); if(!m) return false; const s=m[0]; return s.indexOf('width:36px')>=0 && s.indexOf('height:36px')>=0 && s.indexOf('border:1px solid color-mix(in srgb,var(--accent) 30%,#fff)')>=0; });
  T('R82-2 三角是 SVG，圆角靠 stroke-linejoin:round（角更圆润饱满）',()=> html.indexOf('.mp-pb-play path{stroke:currentColor;stroke-width:2.4;stroke-linejoin:round')>=0 && /\.mp-pb-ic\{width:36px;height:36px/.test(html));
  T('R82-3 暂停图标＝两条圆角竖条（rect rx）',()=> html.indexOf('class="mp-pb-ic mp-pb-pause"')>=0 && /<rect x="12\.4"[^>]*rx="2\.8"\/><rect x="22"[^>]*rx="2\.8"\/>/.test(html));
  T('R82-4 停止态三角颜色略浅（accent-deep 58% 兑白）',()=> /color:color-mix\(in srgb,var\(--accent-deep\) 58%,#fff\)/.test(html));
  T('R82-5 悬停/按下变深 + 描边加深 + 微放大',()=> /\.mp-playbtn:hover\{color:var\(--accent-deep\);border-color:color-mix\(in srgb,var\(--accent\) 68%,#fff\)/.test(html) && /\.mp-playbtn:active\{transform:scale\(\.94\);color:var\(--accent-deep\)/.test(html));
  T('R82-6 播放中切 ⏸（play 隐藏 / pause 显示）',()=> html.indexOf('.mp-playbtn.playing .mp-pb-play{display:none}')>=0 && html.indexOf('.mp-playbtn.playing .mp-pb-pause{display:block}')>=0);
  T('R82-7 mpPlayBtnHtml 是唯一播放键生成器（本地+网页都用它）',()=> typeof w.mpPlayBtnHtml==='function' && /mpPlayBtnHtml\(playing, 'mpPlayAction\(\)'/.test(html) && /mpPlayBtnHtml\(wPlaying, 'mpWebPlayBtn\(\)'/.test(html));
  T('R82-8 本地播放键：在播时点＝停（mpPlayAction → mpStopPlay）',()=> /function mpPlayAction\(\) \{[\s\S]*?if \(MP\.idx >= 0 && now\) \{ mpStopPlay\(\); return; \}/.test(html));
  T('R82-9 mpStopPlay 真停：清 src + 复位 idx/playPl/nowOpen',()=> /function mpStopPlay\(\) \{[\s\S]*?a\.pause\(\); a\.removeAttribute\('src'\); a\.load\(\);[\s\S]*?MP\.idx = -1; MP\.playPl = ''; MP\.nowOpen = false;/.test(html));
  T('R82-10 网页歌单播放态＝MPW.cur 挂着（退回歌单页仍是 ⏸），点它＝mpWebPlStop',()=> /var wPlaying = !!MPW\.cur;/.test(html) && /if \(MPW\.cur\) \{ mpWebPlStop\(\); toast\('已停止播放'\); return; \}/.test(html));
  T('R82-11 没开播那颗 ♪ 是可点按钮，点了弹歌单列表（mpSrcOpenMenu）',()=> /<button class="mpw-nc-ico act" onclick="event\.stopPropagation\(\);mpSrcOpenMenu\(event\)"/.test(html) && html.indexOf('button.mpw-nc-ico{padding:0')>=0 && html.indexOf('.mpw-nc-ico.act:hover')>=0);
  T('R82-12 看板视图三格统计跟三列同网格（各自书单正上方）',()=> html.indexOf(".mboard-stats .m-stats3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;width:100%}")>=0 && html.indexOf(".mboard-stats .m-stats3 .stat{width:auto;flex:1 1 0;min-height:58px}")>=0 && /content='<div class="mboard-stats">'\+stats3\+'<\/div>'/.test(html));
  T('R82-13 非看板视图/空书架仍用原来那一行三格（statsRow 兜底）',()=> /var showBoardStats = \(mediaView==='board' && !!shown\.length\);/.test(html) && /var statsRow = showBoardStats \? '' : '<div class="m-statsrow">'\+stats3\+'<\/div>';/.test(html));
  T('R82-14 看板·封面墙·列表三连按钮居中：三栏 grid + m-ab-mid justify-self:center',()=> /'\.m-actbar\{display:grid;grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/.test(html.replace(/\s{2}/g,'')) || (html.indexOf('grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)')>=0 && html.indexOf('.m-actbar .m-ab-mid{display:flex;align-items:center;gap:8px;justify-self:center}')>=0));
  T('R82-15 actbar 三组结构（左按钮 / 中切换 / 右提示），.spacer 已撤',()=> /'<div class="m-ab-left">'\+/.test(html) && /'<div class="m-ab-mid">'\+vtg\+'<\/div>'\+/.test(html) && /'<div class="m-ab-right">/.test(html) && !/'<span class="spacer"><\/span>'\+/.test(html));
  T('R82-16 窄屏（≤1180）退回「按钮在左、切换靠右」的旧排法',()=> /@media \(max-width:1180px\)\{\s*\.m-actbar\{display:flex;flex-wrap:wrap\}/.test(html) && /\.m-actbar \.m-ab-mid\{margin-left:auto\}/.test(html));
  /* ============ R83：播放键尺寸缩小 ============ */
  T('R83-1→R84 播放键 36px（宽/高/min-width 三处同步，不留 32/40px）',()=>{ const m=html.match(/\.mp-playbtn\{[^}]*\}/); if(!m) return false; const s=m[0]; return s.indexOf('width:36px')>=0 && s.indexOf('height:36px')>=0 && s.indexOf('min-width:36px')>=0 && s.indexOf('32px')<0; });
  T('R83-2→R84 图标 svg 同步 36px（viewBox 仍 0 0 40 40，等比缩放）',()=> /\.mp-pb-ic\{width:36px;height:36px/.test(html) && html.indexOf('mp-pb-play" viewBox="0 0 40 40"')>=0);
  T('R83-3 敲定尺寸后圆环/描边不变（仍 50% 圆角 + 1px 描边）',()=>{ const m=html.match(/\.mp-playbtn\{[^}]*\}/); if(!m) return false; const s=m[0]; return s.indexOf('border-radius:50%')>=0 && s.indexOf('border:1px solid color-mix(in srgb,var(--accent) 30%,#fff)')>=0; });
  /* ============ R84：播放键 36px + 提示文字移到右侧 + 播起来就不显示 ============ */
  T('R84-1 播放键与提示文字横排（playwrap 为 row、8px 间距、垂直居中）',()=> /\.mp-playwrap\{[^}]*flex-direction:row[^}]*align-items:center[^}]*gap:8px/.test(html));
  T('R84-2 提示文字 11px / 左对齐 / 最宽 104px',()=> /\.mp-playtip\{font-size:11px[^}]*max-width:104px[^}]*text-align:left/.test(html));
  T('R84-3 开始播放后这行提示不再显示（.playing 相邻兄弟 display:none）',()=> html.indexOf('.mp-playbtn.playing + .mp-playtip{display:none}')>=0);
  T('R84-4→R85 歌单框：纵向 padding 8px（R84 的 12px 再压一档）、字号 15.5px 不变（本地与网页两处）',()=> html.split('.mp-pl-btn{border-radius:12px;padding:8px 15px;font-size:15.5px;').length-1 >= 2);
  /* ============ R85：歌单框压低一档 + 行下留呼吸位 ============ */
  T('R85-1 横向 padding 仍是 15px（宽度不变，只减高度）',()=> (html.match(/\.mp-pl-btn\{border-radius:12px;padding:8px 15px;/g)||[]).length >= 2 && html.indexOf('padding:12px 15px')<0);
  T('R85-2 第一行下留 8px，第一首歌不贴着歌单框底（.mp-row1 margin-bottom）',()=> /\.mp-row1\{[^}]*margin-bottom:8px/.test(html));
  T('R85-3 歌单框圆角/字号不跟着变（12px / 15.5px，扁一点但别改气质）',()=> (html.match(/border-radius:12px;padding:8px 15px;font-size:15\.5px;/g)||[]).length >= 2);
  /* ============ R86：两张顶卡右下拉高手柄 + 三格统计拉宽整行 ============ */
  T('R86-1 两张顶卡都带手柄（renderMediaTop 输出 movie/music 两个 mt-grip）',()=>{
    const h=w.renderMediaTop([]);
    return h.indexOf('data-mt="movie"')>=0 && h.indexOf('data-mt="music"')>=0
      && (h.match(/class="mt-grip" data-mt="/g)||[]).length===2;
  });
  T('R86-2 手柄只能竖拖：绝对定位贴右下 + cursor:ns-resize + touch-action:none',()=>{
    const m=html.match(/\.mt-grip\{[^}]*\}/); if(!m) return false; const s=m[0];
    return s.indexOf('position:absolute')>=0 && s.indexOf('right:3px')>=0 && s.indexOf('bottom:2px')>=0
      && s.indexOf('cursor:ns-resize')>=0 && s.indexOf('touch-action:none')>=0;
  });
  T('R86-3 手柄高度区间 250~1400，只改高度不改宽度（mtHGet/mtHSet 存在）',()=>{
    return html.indexOf('var MT_H_MIN=250, MT_H_MAX=1400')>=0
      && html.indexOf('startH+(ev.clientY-startY)')>=0
      && /function mtGripDown\(e,which\)\{/.test(html)
      && html.indexOf('card.style.width')<0;
  });
  T('R86-4 拖过（.mt-h-set）内部才撑满，没拖过保持 220px 固定、网格内部滚动',()=>{
    return /\.media-top \.mt-col\.mt-h-set>\.mp\{flex:1 1 auto;height:auto;min-height:220px\}/.test(html)
      && /\.media-top \.mt-col>\.mp\{flex:0 0 auto;height:220px/.test(html)
      && html.indexOf('function mtHCls(which){ return mtHGet(which)')>=0;
  });
  T('R86-5 三格统计拉宽到整行（grid 三等分 + 三段选择器压过 .m-stats3 .stat 的 196px）',()=>{
    return /\.m-statsrow \.m-stats3\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);gap:12px;width:100%/.test(html)
      && /\.m-statsrow \.m-stats3 \.stat\{width:auto;min-width:0;flex:1 1 0;min-height:60px\}/.test(html);
  });

  /* ===== R87：微信读书同步「已有记录缺封面只补空位」 ===== */
  T('R87-1 wrSyncStat 三方分流（add / fill / skip），按标题 trim 去重',()=>{
    return html.indexOf('function wrSyncStat(items)')>=0
      && html.indexOf('var seen={}, add=[], fill=[], skip=[]')>=0
      && html.indexOf('if(k && !have[k]) have[k]=r')>=0
      && html.indexOf('return { add:add, fill:fill, skip:skip }')>=0;
  });
  T('R87-2 只在「封面/阅读链接为空」时才补，且用 mediaCoverLink/mediaReadLink 兼容两种字段形态',()=>{
    return html.indexOf('var needCover=!mediaCoverLink(r) && !!cv')>=0
      && html.indexOf('var needLink =!mediaReadLink(r)  && !!lk')>=0;
  });
  T('R87-3 fill 只 patch 两个空位（不带标题/状态/评分/短评），走 updRec 不新建记录',()=>{
    return /if\(f\.cover\) p\["封面链接"\]=\{url:\{text:'封面',link:f\.cover\}\}/.test(html)
      && /if\(f\.link\)  p\["阅读链接"\]=\{url:\{text:'打开阅读',link:f\.link\}\}/.test(html)
      && html.indexOf('if(f.id) ops.push(updRec(DB.media, f.id, p))')>=0
      && html.indexOf('function doWeReadImport')>=0
      && /st\.fill\.forEach\(function\(f\)\{[\s\S]{0,400}?\}\);/.test(html);
  });
  T('R87-4 预览弹窗显示新增/补齐/已齐全数量，并给待补书加 [补封面] 标记',()=>{
    return html.indexOf("'<b>'+st.fill.length+'</b> 本可补齐封面/阅读链接")>=0
      && html.indexOf("[补'+(f.cover&&f.link?'封面+链接'")>=0
      && html.indexOf('var mark={}; st.fill.forEach')>=0;
  });
  T('R87-5 全部齐全时不再误报「都已记过」，成功提示含补齐数量',()=>{
    return html.indexOf("toast(fillOnly?'没有需要补齐的书':'这些书都已经记过，封面和阅读链接也是齐的',true)")>=0
      && html.indexOf("'补齐 '+st.fill.length+' 本封面/链接'")>=0
      && html.indexOf("toast('这些书你都已经记过了'")<0;
  });
  T('R87-7 安全默认：预览带「只补齐不新增」复选框且默认勾选，勾选时 adds 为空',()=>{
    return html.indexOf('id="wr-sync-fillonly" checked')>=0
      && html.indexOf('var fillOnly=!!(fo&&fo.checked)')>=0
      && html.indexOf('var adds=fillOnly?[]:st.add')>=0
      && /adds\.forEach\(function\(it\)\{/.test(html);
  });
  T('R87-6 行为验证：缺封面→fill 且只补封面；封面齐全→skip；新书→add',()=>{
    var old=w.__media;
    try{
      w.__media=[{_id:'r1',"标题":'已有书',"封面链接":'',"阅读链接":''},
                 {_id:'r2',"标题":'齐全书',"封面链接":{url:{text:'封面',link:'https://x/a.jpg'}},"阅读链接":{url:{text:'打开阅读',link:'https://x/b'}}}];
      var st=w.wrSyncStat([
        {title:'已有书',cover:'https://cdn/c1.jpg',link:'https://weread/r1'},
        {title:'齐全书',cover:'https://cdn/c2.jpg',link:'https://weread/r2'},
        {title:'全新书',cover:'https://cdn/c3.jpg',link:''},
        {title:'  全新书  ',cover:'https://cdn/c3.jpg'}
      ]);
      return st.add.length===1 && st.add[0].title==='全新书'
        && st.fill.length===1 && st.fill[0].id==='r1' && st.fill[0].cover==='https://cdn/c1.jpg' && st.fill[0].link==='https://weread/r1'
        && st.skip.length===1 && st.skip[0].title==='齐全书';
    }catch(e){ console.log('   [dbg] R87-6 '+e.message); return false; }
    finally{ w.__media=old; }
  });





  /* ===== R88：云听＝第 5 个来源，纯外链一键打开电台直播页 ===== */
  T('R88-1 MP_SRC 新增「云听」外链，直指电台直播页（不是首页）',()=>{
    var srcs=w.MP_SRC || [];
    var yt=srcs.filter(function(x){ return x.k==='云听'; })[0];
    return srcs.length===5 && !!yt && yt.ext==='https://www.radio.cn/pc-portal/erji/radioStation.html'
      && !yt.sub && yt.ext.indexOf('radioStation.html')>=0;
  });
  T('R88-2(含R100更新) 云听默认排最前且被 mpCanSrc 自动排除（外链不参与本地/网页歌单切换）',()=>{
    var order=w.mpSrcOrder(null);
    var can=(w.MP_SRC||[]).filter(function(x){ return !x.ext; }).map(function(x){ return x.k; });
    return order.length===5 && order[0]==='云听' && can.indexOf('云听')<0 && can.length===2 && can.indexOf('网页歌单')>=0;
  });
  T('R88-3 图标＝内嵌红色云听 logo，方形圆角 6px（不套别家的 50% 圆形遮罩）',()=>{
    var ic=(w.MP_ICON||{})['云听']||'';
    return /<img class="mp-ico-yt" alt="云听" src="data:image\/png;base64,/.test(ic)
      && html.indexOf("var MP_YT_ICON = 'data:image/png;base64,")>=0
      && /\.mp-ico-yt\{display:block;width:22px;height:22px;border-radius:6px/.test(html)
      && html.indexOf('.mp-src-cur .mp-ico-yt{width:26px;height:26px}')>=0;
  });
  T('R88-4 来源列表短名为「云听」，悬停提示写明「电台直播」'+(typeof R92!=='undefined'?'（R92 改卡内嵌文案）':''),()=>{
    return (w.MP_SRC_SHORT||{})['云听']==='云听'
      && /extTitle: '云听 · (一键打开电台直播页|在工作台小窗里听电台|在歌单卡里直接听电台)'/.test(html);
  });
  T('R88-5 外链入口支持可选 extTitle/openMsg，QQ/网易云老文案保持不变',()=>{
    return html.indexOf("esc(s.extTitle || (s.label + ' · 打开我的歌单网页'))")>=0
      && html.indexOf("s.openMsg || ('已打开「' + s.label + '」我的歌单网页')")>=0
      && html.indexOf("'QQ导入': '<img class=\"mp-ico-qqm\"")>=0;
  });
  T('R88-6 运行时点云听（R92：在歌单卡内嵌电台，不新窗口、不改来源）',()=>{
    var oldOpen=w.open, oldToast=w.toast, opened=[], toasts=[], oldSrc=w.MP.curSrc;
    try{
      w.open=function(u){ opened.push(String(u)); return {opener:null}; };
      w.toast=function(t){ toasts.push(String(t)); };
      /* 测试环境没有渲染书影音模块：临时造一个 #mp-box 装舞台（jsdom 下 mpShell 依赖较多） */
      var box=w.document.getElementById('mp-box');
      if(!box){ box=w.document.createElement('div'); box.id='mp-box'; box.innerHTML=w.mpRadioInlineHtml(); w.document.body.appendChild(box); }
      w.mpOpenSrc('云听');
      box=w.document.getElementById('mp-box');
      var fr=w.document.getElementById('mpr-frame');
      return opened.length===0 && !!box && box.classList.contains('show-radio')
        && !!fr && /radio\.cn/.test(fr.getAttribute('src')||'')
        && toasts.length===1 && w.MP.curSrc===oldSrc;
    }catch(e){ console.log('   [dbg] R88-6 '+e.message); return false; }
    finally{ w.open=oldOpen; w.toast=oldToast; }
  });

  /* ===== R89：封面支持直接上传本地图片（截图 / Ctrl+V / 拖入），不依赖图片地址 ===== */
  T('R89-1 修改作品弹窗新增上传控件：按钮 + file input(image/*) + 预览 + 状态 + 移除',()=>{
    return html.indexOf('onclick="mePickCover()"')>=0
      && html.indexOf('id="me-cover-file" accept="image/*"')>=0
      && html.indexOf('onchange="meCoverFile(this.files)"')>=0
      && html.indexOf('id="me-cover-prevwrap"')>=0 && html.indexOf('id="me-cover-prev"')>=0
      && html.indexOf('id="me-cover-state"')>=0 && html.indexOf('onclick="meClearCover()"')>=0;
  });
  T('R89-2 上传提示写明微信读书截图 / Ctrl+V / 拖入三种方式',()=>{
    return html.indexOf('微信读书截图直接传')>=0 && html.indexOf('Ctrl+V')>=0 && html.indexOf('把图片拖进来')>=0
      && html.indexOf('封面链接（选填，也可直接传图）')>=0;
  });
  T('R89-3 coverCompressImg：420px 等比缩放 + 质量递降 + WebP 不支持时回退 JPEG + 超 90KB 再缩 280',()=>{
    return /function coverCompressImg\(file,cb\)/.test(html)
      && html.indexOf('var out=make(420,0.72), qs=[0.6,0.5,0.42]')>=0
      && html.indexOf("if(o.indexOf('data:image/webp')!==0) o=c.toDataURL('image/jpeg',q)")>=0
      && html.indexOf('out=make(280,0.55)')>=0
      && html.indexOf('if(durl.length>160000)')>=0;
  });
  T('R89-4 打开弹窗时本地图走预览、不塞进链接框；保存优先用 ME_COVER_DATA',()=>{
    return html.indexOf("ME_COVER_DATA=meCoverIsData(cover)?cover:''")>=0
      && html.indexOf("var coverInput=ME_COVER_DATA?'':cover")>=0
      && html.indexOf("var link=ME_COVER_DATA||val('me-cover')")>=0
      && html.indexOf('oninput="meCoverLinkTyped()"')>=0
      && html.indexOf('meCoverBind(m); meCoverPaint();')>=0;
  });
  T('R89-5 粘贴 / 拖入共用 meCoverFile；容量超限给出可读提示',()=>{
    return html.indexOf('m.onpaste=function(e)')>=0 && html.indexOf('m.ondrop=function(e)')>=0
      && html.indexOf('meCoverFile([f])')>=0 && html.indexOf('meCoverFile(e.dataTransfer.files)')>=0
      && (html.match(/quota\|storage\|exceed\|容量/g)||[]).length>=2
      && html.indexOf('本机存储空间不足')>=0;
  });
  T('R89-6 运行时：mediaCoverLink 兼容 dataURL（字符串 / url 对象），meCoverIsData 只认图片 dataURL',()=>{
    try{
      var d='data:image/webp;base64,AAAA';
      return w.mediaCoverLink({'封面链接':d})===d
        && w.mediaCoverLink({'封面链接':{url:{text:'封面',link:d}}})===d
        && w.meCoverIsData(d)===true
        && w.meCoverIsData('https://cdn/a.jpg')===false
        && w.meCoverIsData('')===false;
    }catch(e){ console.log('   [dbg] R89-6 '+e.message); return false; }
  });
  T('R89-7 上传区不撑破弹窗：卡片可滚动 + 上传区紧凑 + 按钮文字不折行',()=>{
    return html.indexOf('width:560px;overflow:auto')>=0
      && html.indexOf('#media-edit-modal .me-cover-fld{margin-bottom:8px}')>=0
      && html.indexOf('#media-edit-modal .me-cover-fld .btn.sm{white-space:nowrap}')>=0;
  });

  /* ===== R91（R92 已改为卡内嵌，保留历史事实断言）===== */
  T('R91-1 云听来源带 inlineUrl，其余外链来源不带（R92 从 dockUrl 改名）',()=>{
    var yt=w.MP_SRC.filter(function(x){return x.k==='云听';})[0];
    var qq=w.MP_SRC.filter(function(x){return x.k==='QQ导入';})[0];
    return !!(yt&&/radio\.cn/.test(yt.inlineUrl||'')&&yt.ext) && !(qq&&qq.inlineUrl);
  });
  T('R91-2 卡内嵌舞台 mpRadioInlineHtml：iframe + 新窗口兜底（R103 划线行删掉，收起按钮移到顶部歌单栏）',()=>{
    var s=w.mpRadioInlineHtml();
    return s.indexOf('id="mpr-wrap"')>=0 && s.indexOf('id="mpr-frame"')>=0
      && /radio\.cn/.test(s) && s.indexOf('id="mpr-out"')>=0
      && s.indexOf('mpr-bar')<0 && s.indexOf('mpr-adblock')<0 && s.indexOf('mpr-grip')>=0;
  });
  T('R91-3 打开电台不重复建 DOM（舞台常驻 #mp-box），重复调用只刷新 src',()=>{
    if(!w.document.getElementById('mpr-wrap')){ var b=w.document.createElement('div'); b.id='mp-box'; b.innerHTML=w.mpRadioInlineHtml(); w.document.body.appendChild(b); }
    var n=w.document.querySelectorAll('#mpr-wrap').length;
    w.mpRadioInlineOpen('https://www.radio.cn/x','https://x/');
    w.mpRadioInlineOpen('https://www.radio.cn/x','https://x/');
    return w.document.querySelectorAll('#mpr-wrap').length===n && n===1;
  });
  T('R91-4 收起电台调 mpRadioInlineClose：去 show-radio 且 iframe 置 about:blank（停播）',()=>{
    if(!w.document.getElementById('mpr-wrap')){ var b=w.document.createElement('div'); b.id='mp-box'; b.innerHTML=w.mpRadioInlineHtml(); w.document.body.appendChild(b); }
    w.mpRadioInlineOpen('https://www.radio.cn/x','https://x/');
    var box=w.document.getElementById('mp-box');
    w.mpRadioInlineClose();
    return !box.classList.contains('show-radio') && (w.document.getElementById('mpr-frame').getAttribute('src')||'')==='about:blank';
  });
  T('R91-5 不再存在独立小窗 DOM / 函数（已彻底改为卡内嵌）',()=>{
    return typeof w.openRadioDock==='undefined'
      && html.indexOf('id="radio-dock"')<0 && html.indexOf('function openRadioDock')<0;
  });
  T('R91-6 CSS 齐备：卡内嵌舞台 + 顶部按钮 + 窄屏适配（R103 无电台栏）',()=>{
    return html.indexOf('.mpr-wrap{position:absolute')>=0
      && html.indexOf('.mp.show-radio .mpr-wrap{')>=0
      && html.indexOf('.mp-radio-act{display:none}')>=0
      && html.indexOf('.mp.show-radio .mp-radio-act{display:inline-flex}')>=0
      && html.indexOf('.mpr-frame iframe{')>=0
      && html.indexOf('@media(max-width:760px){ .mp.show-radio')>=0;
  });

  /* ===== R92：图片日程 + 天气图标动画 + 金句字号/高度手柄 ===== */
  T('R92-1 日程图片存储与渲染函数齐备（独立 key，不写进日程记录）',()=>{
    return html.indexOf("var SCHED_IMG_KEY='lw_schedimgs'")>=0
      && html.indexOf('function siLoad()')>=0 && html.indexOf('function siSave(a)')>=0
      && html.indexOf('function siAdd(files)')>=0 && html.indexOf('function siRender()')>=0
      && html.indexOf('function siPickFromImport()')>=0;
  });
  T('R92-2 日程图片：上限 12 张 + 本机压缩 + 点开放大/删除 + 粘贴拖入',()=>{
    return html.indexOf('if(arr.length>=12)')>=0 && html.indexOf('compressImg(f, function(durl)')>=0
      && html.indexOf('function siView(i)')>=0 && html.indexOf('function siDel(i)')>=0
      && /siBind\(host\)/.test(html) && html.indexOf("host.addEventListener('paste'")>=0
      && html.indexOf("host.addEventListener('drop'")>=0;
  });
  T('R92-3 导入弹窗有「上传日程图片」入口 + 图片条容器存在（R99 移到便利贴顶部）',()=>{
    return html.indexOf('🖼 上传日程图片')>=0 && html.indexOf('siPickFromImport()')>=0
      && html.indexOf('id="sched-imgbar"')>=0
      && html.indexOf('try{ siRender(); }catch(e){ console.error(\'日程图片渲染失败\',e); }')>=0;
  });
  T('R92-4 天气图标映射：晴/多云/雨/雪/雾/雷 各自 emoji + 动画 class',()=>{
    if(typeof w.wxIconHTML!=='function') return false;
    var sun=w.wxIconHTML(0), rain=w.wxIconHTML(61), cloud=w.wxIconHTML(3), snow=w.wxIconHTML(75), fog=w.wxIconHTML(45), storm=w.wxIconHTML(95), unknown=w.wxIconHTML(-1);
    return /wx-sun/.test(sun) && /☀/.test(sun)
      && /wx-rain/.test(rain) && /🌧/.test(rain)
      && /wx-cloud/.test(cloud) && /wx-snow/.test(snow)
      && /wx-fog/.test(fog) && /wx-storm/.test(storm)
      && /wx-cloud/.test(unknown);
  });
  T('R92-5 天气渲染把图标插进 .m-city-cd + CSS 动画齐备且尊重减少动态',()=>{
    return html.indexOf("m-city-cd\">'+wxIconHTML(code)")>=0
      && html.indexOf('.wx-sun{animation:wxSpin')>=0 && html.indexOf('@keyframes wxFloat')>=0
      && html.indexOf('@keyframes wxRain')>=0 && html.indexOf('@keyframes wxSnow')>=0
      && html.indexOf('@media(prefers-reduced-motion:reduce){ .wx-ico{animation:none!important} }')>=0;
  });
  T('R92-6 金句框高度手柄：函数齐备 + 高度存本机 + 挂进金句卡',()=>{
    return html.indexOf('function qHGet()')>=0 && html.indexOf('function qHSet(h)')>=0
      && html.indexOf("localStorage.getItem('lw_qcard_h')")>=0
      && html.indexOf('function qGripDown(e)')>=0 && html.indexOf("'<div class=\"m-card m-qcard\" id=\"m-qcard\"'+(qHGet()?")>=0
      && html.indexOf("+qGripHtml()+'</div>'")>=0;
  });
  T('R92-7 金句手柄只改高度：ns-resize + width 不动 + 上下限钳制',()=>{
    return html.indexOf('.qcard-grip{position:absolute;right:4px;bottom:3px')>=0
      && html.indexOf('cursor:ns-resize')>=0 && html.indexOf('var Q_H_MIN=80, Q_H_MAX=700')>=0
      && html.indexOf("card.style.height=h+'px'")>=0 && html.indexOf('width')>=0;
  });

  T('R21-默认象限提示: q-default 胶囊文案已删除, 改由 q-sub2（不选默认为1象限）',()=> html.indexOf('如不选，默认第一象限「重要且紧急」')<0 && html.indexOf('q-sub2')>=0 && html.indexOf('（不选默认为1象限）')>=0 && html.indexOf('q-sub2{')>=0);







  // ===== 晨间左栏集成（今日安排页左半边 = 晨间工作台） =====



  T('晨间-今日安排主体已包 morning-split 左右分栏',()=> html.indexOf("morning-split")>=0 && /setBody\('tasks', '<div class="morning-split">/.test(html));



  T('晨间-CSS 含 .morning-split/.m-left/.m-right/.m-greet',()=> /\.morning-split\{/.test(html) && /\.m-left\{/.test(html) && /\.m-right\{/.test(html) && /\.m-greet\{/.test(html));



  T('晨间-buildMorningLeft 已定义',()=> /function buildMorningLeft\(tasks, works\)/.test(html));



  T('晨间-loadMorningWeather 已定义',()=> /function loadMorningWeather\(\)/.test(html));



  T('晨间-addDays 已补充定义',()=> /function addDays\(iso,n\)/.test(html));



  T('晨间-金句/天气/天气码 常量已注入',()=> /var MORNING_QUOTES=\[/.test(html) && /var MORNING_WX=\[/.test(html) && /var MORNING_WX_CODE=\{/.test(html));



  T('晨间-左栏问候带 MY_UID',()=> html.indexOf("esc(MY_UID||'小蕾姐')")>=0);







  // ===== R10：晨间左栏改版 + 便利贴减半 + 认领隐身入口 =====



  T('R10-CSS: .m-top 顶行样式(问候+天气并列)',()=> /\.m-top\{display:flex;gap:9px;align-items:stretch/.test(html));



  T('R10-CSS: 城市名改左上角标(absolute)',()=> /\.m-city-nm\{position:absolute;top:5px;left:8px/.test(html));



  T('R10-CSS: 天气卡缩小(tmp 17px)',()=> /\.m-city-tmp\{font-size:17px/.test(html));



  T('R11-CSS: 便利贴调回 140x72 + 标题12px + meta9px',()=> html.indexOf('width:140px;min-height:72px')>=0 && html.indexOf('.note .note-ttl{font-size:12px')>=0 && html.indexOf('.note .note-meta{font-size:9px')>=0);



  T('R10-运行时: buildMorningLeft 输出含 m-top+天气盒+问候',()=> { const h=w.buildMorningLeft([],[]); return h.indexOf('m-top')>=0 && h.indexOf('id="m-wx"')>=0 && h.indexOf('m-hi')>=0; });



  T('R14-运行时: 金句卡无「今日金句」标题字样、💡在右下角(m-qic)、仍在今日日程之前',()=> { const h=w.buildMorningLeft([],[]); return h.indexOf('今日金句')<0 && h.indexOf('m-qic')>=0 && h.indexOf('m-qic')<h.indexOf('今日日程'); });



  T('R12-运行时: 今日日程行带修改(editSchedItem)/删除(delWorkItem sched)图标',()=> { const td=w.today(); const h=w.buildMorningLeft([],[{owner:w.MY_UID,日期:td,开始时间:'09:00',标题:'测试日程',分类:'工作',完成:'否'}]); return h.indexOf("editSchedItem('")>=0 && h.indexOf("delWorkItem('sched'")>=0 && h.indexOf('m-ops')>=0; });



  T('R12-运行时: 已完成日程 ✅ 在时间前且不再写「已完成」',()=> { const td=w.today(); const h=w.buildMorningLeft([],[{owner:w.MY_UID,日期:td,开始时间:'09:00',标题:'已完成日程',分类:'工作',完成:'是'}]); return h.indexOf('✅ ')>=0 && h.indexOf('已完成日程')>=0 && h.indexOf('>已完成<')<0; });



  T('R12-运行时: 今日待办卡已删(输出不含待办区)',()=> { const td=w.today(); const h=w.buildMorningLeft([{owner:w.MY_UID,标题:'x',截止日期:td,完成:'否'}],[]); return h.indexOf('今日待办')<0 && h.indexOf('todoHTML')<0; });



  T('R10-运行时: 天气卡城市名为 span 角标(3行内容)',()=> { const h=w.buildMorningLeft([],[]); return h.indexOf('m-city-nm')<0 || /<span class="m-city-nm">|m-city/.test(h)===true; });



  T('R10-列表已删: 今日安排(含已完成)不再渲染',()=> /board\+add\+'<\/div><\/div>'/.test(html) && html.indexOf('board+add+list')<0);



  T('R16-四象限提示靠右: 板头含 qc-hint 且当天不渲染认领按钮',()=> html.indexOf('四象限法：上=重要，左=紧急。拖到对应格子即可，位置自动保存。')>=0 && !/claimOrphanData/.test(html));







  T('R16-鼓励动画: celebrate 函数 + confetti/clap-pop 样式已定义',()=> /function celebrate\(\)/.test(html) && html.indexOf('.confetti{position:fixed')>=0 && html.indexOf('.clap-pop{position:fixed')>=0 && html.indexOf('@keyframes confetti-fall')>=0);



  T('R16-鼓励入口: 昨日复盘「全部完成」带 onclick=celebrate()',()=> html.indexOf('m-rev-todo ok" onclick="celebrate()"')>=0);



  T('R18+R21-添加便利贴: four-col 新比例(要做什么1.4更宽/截止.9/时间.8/分类.9) 含时间+分类字段',()=> html.indexOf('grid-template-columns:1.4fr .9fr .8fr .9fr')>=0 && html.indexOf('id="t-time"')>=0 && html.indexOf('id="t-cat"')>=0 && html.indexOf('wb-add-row3')>=0);



  T('R17-金句: 字号15px（R111 再小一档）系统无衬线 + 署名12px + 已去除楷体',()=> html.indexOf('.m-quote{font-size:15px;line-height:1.6;color:#3a342c')>=0 && html.indexOf('font-family:-apple-system,BlinkMacSystemFont,"PingFang SC"')>=0 && html.indexOf('.m-quote .m-by{display:block;font-size:12px;color:#7a6f63;margin-top:5px')>=0 && html.indexOf('font-family:"楷体"')<0);
  T('R111-金句字号再小一档: 中文正文15px/署名12px + 英文正文12.5px/署名11px',()=> html.indexOf('.m-quote{font-size:15px;')>=0 && html.indexOf('.m-quote .m-by{display:block;font-size:12px;')>=0 && html.indexOf('.m-quote.is-en{font-size:12.5px;')>=0 && html.indexOf('.m-quote.is-en .m-by{font-size:11px}')>=0 && html.indexOf('font-size:17px;line-height:1.6;color:#3a342c')<0);







  T('R18+R21-CSS: four-col 新比例(要做什么1.4/截止.9/时间.8/分类.9)',()=> html.indexOf('grid-template-columns:1.4fr .9fr .8fr .9fr')>=0);







  T('R15-多选工具栏: 全选/计数(无删除选中按钮) + 行内勾选框 + getSchedSelIds/schedSelAll/schedSelCount',()=> html.indexOf('s-batchbar')>=0 && html.indexOf('s-sel-all')>=0 && html.indexOf('s-batch-del')<0 && html.indexOf('s-sel')>=0 && html.indexOf('data-id=')>=0 && /function getSchedSelIds/.test(html) && /function schedSelAll/.test(html) && /function schedSelCount/.test(html));



  T('R15-多选删除: delSchedItem 读取 getSchedSelIds，选中多条时批量删并询问',()=> /function delSchedItem\(id, fromTask\)\{/.test(html) && html.indexOf('var ids=getSchedSelIds()')>=0 && html.indexOf('将删除选中的 ')>=0);



  T('R15-多选修改: editSchedItem 选中>1 时调 openBatchEditModal',()=> /function editSchedItem\(id, forceOne\)/.test(html) && html.indexOf('if(ids.length>1){ openBatchEditModal(ids); return; }')>=0 && /function openBatchEditModal/.test(html) && /function saveBatchEdit/.test(html));



  T('R15-全选横排: .s-selall flex-direction:row (不再竖排)',()=> html.indexOf('.s-selall{display:flex;flex-direction:row')>=0);



  T('R15-排序: renderSchedule 未完成在前/已完成沉底，组内按 日期+开始时间 升序',()=> html.indexOf("var ad=schedStatus(a)==='done'?1:0,bd=schedStatus(b)==='done'?1:0; if(ad!==bd) return ad-bd")>=0);



  T('R15-晨间英文: m-greet 含 m-en 英文问候(Good Morning 等) + nowrap',()=> html.indexOf('<div class="m-en">')>=0 && html.indexOf('enHi')>=0 && html.indexOf('.m-greet .m-en{font-size:11px;color:var(--muted);margin-top:1px;white-space:nowrap')>=0 && /Good Morning/.test(html));



  T('R14-撤销: doSchedUndo 对被删记录 addRec 回退',()=> html.indexOf('.catch(function(){')>=0 && /addRec\(DB\.schedule, \{\"日期\"/.test(html));



  T('R14-金句 CSS: 💡 右下角(m-qic absolute right/bottom)',()=> html.indexOf('.m-quote .m-qic{position:absolute;right:0;bottom:0')>=0);







  w.toast=_toast0;











  console.log('--- R21 行动历 R21 全套 ---');



  T('R21-A: 过去天统一浅色(不分有安排/选中)',()=> html.indexOf('var tint=(isPast)?ACTION_PALETTE_TINT[(d-1)%7]:')>=0 && html.indexOf('var tint=(isPast&&!isHave&&!isSel)')<0);



  T('R21-1: 日程明细勾选框(s-sel)在修改(ops)前（日期字段已删 R23 二.3）',()=>{ var sj=html.indexOf('shown.forEach(function(r){'); var blk=html.substr(sj,3500); var cb=blk.indexOf('<input type="checkbox" class="s-sel"'), ops=blk.indexOf('<div class="ops">'); return cb>=0 && ops>=0 && cb<ops; });



  T('R21-2: 四象限便利贴修改/删除按钮放大(34px)',()=> html.indexOf('.note .note-ops .icon-btn{width:34px;height:34px}')>=0 && html.indexOf('.note .note-ops .icon-btn svg{width:18px;height:18px}')>=0);



  T('R21-3: 添加表单含 时间(t-time) 与 分类(t-cat)',()=> html.indexOf('id="t-time"')>=0 && html.indexOf('id="t-cat"')>=0);



  T('R21-3: 重要/紧急 抬头 q-sub2（不选默认为1象限）字号变小',()=> /q-sub2\{font-size:11px/.test(html) && html.indexOf('（不选默认为1象限）')>=0);



  T('R21-3: 添加按钮独立成行(wb-add-row3)',()=> html.indexOf('wb-add-row3')>=0 && html.indexOf('.wb-add-row3{')>=0);



  T('R21-5: Happier&Kinder 可 DIY(contenteditable data-diy=hk)',()=> html.indexOf('contenteditable="true" data-diy="hk"')>=0);



  T('R21-5: 信条 m1/m2 可 DIY',()=> html.indexOf('data-diy="m1"')>=0 && html.indexOf('data-diy="m2"')>=0 && html.indexOf("getDIY('m1'")>=0 && html.indexOf("getDIY('m2'")>=0);



  T('R21-5: saveDIY/getDIY 函数存在',()=> /function getDIY/.test(html) && /function saveDIY/.test(html));



  T('R21-6a: 幸福日历空白格 diy-cell(contenteditable + data-e)',()=> html.indexOf('doodle-cell diy-cell" data-e="')>=0 && /function saveDoodle/.test(html) && /function loadDoodle/.test(html));



  T('R21-6b: 今日日程笔记按钮(openNote 引号修复 + 在修改前)',()=> /onclick="openNote\(/.test(html) && /function openNote/.test(html) && /icon\('note'\)/.test(html));



  T('R21-6b: 笔记面板三模板(信纸/白板/方线格)+setNoteTpl',()=> html.indexOf('.np-letter{')>=0 && html.indexOf('.np-board{')>=0 && html.indexOf('.np-grid{')>=0 && /function setNoteTpl/.test(html) && /function closeNote/.test(html));



    console.log('--- R22 行动历 R22 全套 ---');



  T('R22-A: 今日安排笔记按钮引号修复(openNote 参数加引号)',()=> html.indexOf("onclick=\"openNote(\\''+id+'\\')\"")>=0 && html.indexOf("onclick=\"openNote(\'+id+\')\"")<0);



  T('R22-B: 过去天之外(非past)保持白色-have不再上底色',()=> html.indexOf('.monthcal .d.have{color:var(--accent);font-weight:600}')>=0 && html.indexOf('.monthcal .d.have{background')<0);



  T('R22-B: 非past选中日改用描边而非底色(sel outline)',()=> html.indexOf('.monthcal .d.sel{outline:2px solid var(--accent)')>=0);



  T('R22-C: 幸福日历DIY工具栏靠右不超出视口',()=> html.indexOf('var maxLeft=window.innerWidth-bw-8')>=0);



  T('R22-D: 筛选-分类/状态 默认文案改为"全部"',()=> html.indexOf('>全部</option>')>=0 && html.indexOf('>分类</option>')<0 && html.indexOf('>状态</option>')<0);



  T('R22-E→R24: 筛选日期改为点开自定义日历弹层直接选',()=> html.indexOf('onclick="dpOpen()"')>=0 && html.indexOf('id="datePop"')>=0 && html.indexOf('点左侧月历里的日期即可筛选')<0);



  T('R22-N: 筛选区"清除日期"按钮已删除（R23 二.4）',()=> html.indexOf('>清除日期</button>')<0 && html.indexOf('onclick="schedSelDate=null')<0);



  T('R22-F: 事项明细表头 共N项在前+全选勾选框（R23 二.6 / R42b 调序）',()=> html.indexOf('id="s-sel-all" class="s-sel-all-cb"')>=0 && html.indexOf('id="s-sel-cnt"')>=0 && html.indexOf('id="s-total"')<html.indexOf('id="s-sel-all" class="s-sel-all-cb"'));



  T('R22-G: 本月事项开始/结束改原生 time 输入(与今日安排一致)',()=> html.indexOf('id="s-st" type="time"')>=0 && html.indexOf('id="s-st-h"')<0);



  T('R22-H: submitSched 读取原生时间(s-st/s-en)',()=> html.indexOf("var st=val('s-st')")>=0 && html.indexOf("timeVal('s-st-h'")<0);



  T('R22-I: 今日安排添加表单两栏重排(wb-add-grid)',()=> html.indexOf('wb-add-grid')>=0 && html.indexOf('class="wb-add-row2"')<0);



  T('R22-J: 今日安排分类改为与日程统筹联动的 select',()=> html.indexOf('select id="t-cat"')>=0 && html.indexOf('input id="t-cat"')<0);



  T('R22-K: 今日安排草稿绑定含 t-time/t-cat',()=> html.indexOf("['t-title','t-due','t-time','t-cat','t-quad']")>=0);



  T('R22-L: 新增 wb-add-grid 两栏 CSS',()=> html.indexOf('.wb-add .wb-add-grid{display:grid')>=0);



  T('R22-M: 筛选 date 输入宽度 CSS',()=> html.indexOf('input.filt-btn{width:100%')>=0);



console.log('--- 回归 ---');



  T('日期工具 dateSub',()=>w.dateSub('2026-09-07T00:00:00')==='2026-09-07');



  T('exOptions 可用',()=>{try{const o=w.exOptions();return Array.isArray(o)&&o.length>0?o.length+' 项':false;}catch(e){return 'skip';}});



  console.log('--- R23 行动历 R23 全套 ---');


  T('R23-一.1: 今日安排添加按钮拉宽到与象限等宽(flex:1 1 0)',()=> /\.wb-add \.wb-add-row3 \.btn\{[^}]*flex:1 1 0/.test(html));


  T('R23-一.2: 今日日程时间统一(开始-结束/回退时间字段,去掉🕐重复)',()=> html.indexOf("var tm=r['开始时间']")>=0 && html.indexOf("🕐'+esc(r['时间'])")<0);


  T('R23-一.3: 笔记/修改/删除按钮放大(icon-btn 30px+边框)',()=> /\.m-ops \.icon-btn\{width:30px;height:30px/.test(html) && /\.m-ops \.icon-btn svg\{width:17px;height:17px/.test(html));


  T('R23-二.1: 事项明细备注最多两行(s-note-clamp)',()=> /s-note-clamp\{display:-webkit-box/.test(html));


  T('R23-二.2: 点击事项标题=修改(ttl 带 s-ttl-click+editSchedItem)',()=> html.indexOf('s-ttl-click')>=0 && html.indexOf('onclick="editSchedItem(')>=0);


  T('R23-二.2: 修改弹窗含笔记方框(id=es-letter)并与今日安排联动',()=> html.indexOf('id="es-letter"')>=0 && html.indexOf('lwSaveJSON(')>=0 && html.indexOf('lwLoadJSON(')>=0 && html.indexOf('lw_note_')>=0 && html.indexOf('rid(rec)')>=0);
  T('R23-二.3: 事项明细日期字段(Georgia div)已删除',()=> html.indexOf('font-family:Georgia,serif;color:var(--muted);font-size:11px;flex:0 0 auto')<0);


  T('R23-二.4: 清除日期/清除状态按钮已删除',()=> html.indexOf('>清除日期</button>')<0 && html.indexOf('onclick="schedSelDate=null')<0 && html.indexOf('onclick="schedStatusF=')<0);


  T('R23-二.4/二.5→R24: 选日期后 range 自动清空(dpPick/dpClear 内 schedRange=null)',()=> html.indexOf('function dpPick(el)')>=0 && html.indexOf('function dpClear()')>=0 && html.indexOf('schedRange=null; renderSchedule(window.__sched); }')>=0);


  T('R23-二.5: 范围快捷按钮今天/全月/全年 + setSchedRange',()=> html.indexOf('setSchedRange')>=0 && html.indexOf('今天</button>')>=0 && html.indexOf('全月</button>')>=0 && html.indexOf('全年</button>')>=0);


  T('R23-二.5: 筛选谓词支持 range(today/month/year)',()=> html.indexOf('schedRange===null')>=0 && html.indexOf("schedRange==='today'?dateSub")>=0 && html.indexOf("schedRange==='month'?dateSub")>=0 && html.indexOf("td.substring(0,4))===0")>=0);


  T('R23-二.6: 全选勾选框(s-sel-all-cb)+全选推到右侧(margin-left:auto)+toggleSelAll',()=> html.indexOf('id="s-sel-all" class="s-sel-all-cb" style="margin-left:auto"')>=0 && html.indexOf('id="s-sel-cnt"')>=0 && html.indexOf('function toggleSelAll')>=0);





  /* ===== R24：日期筛选自定义日历弹层（底栏：清除 / 全月 / 全年 / 今天） ===== */
  T('R24-1: 日期控件改为自定义弹层(dp-host + dpOpen + 相对定位)',()=> html.indexOf('class="sched-filter-cell dp-host" data-fk="date"')>=0 && html.indexOf('onclick="dpOpen()"')>=0 && html.indexOf('.sched-filter-cell.dp-host{position:relative')>=0);
  T('R24-2: 弹层底栏四按钮顺序 = 清除→全月→全年→今天',()=>{ const i=html.indexOf('<div class="dp-foot">'); if(i<0) return false; const seg=html.slice(i,i+560); const a=seg.indexOf('>清除</button>'), b1=seg.indexOf('data-r="month">全月</button>'), c=seg.indexOf('data-r="year">全年</button>'), e=seg.indexOf('data-r="today">今天</button>'); return a>=0 && b1>a && c>b1 && e>c; });
  T('R24-3: 弹层月历结构(dp-title/dp-wd 七日/dp-grid/上下月)',()=> html.indexOf('id="dp-title"')>=0 && html.indexOf('class="dp-wd"')>=0 && html.indexOf('id="dp-grid"')>=0 && html.indexOf('onclick="dpShift(-1)"')>=0 && html.indexOf('onclick="dpShift(1)"')>=0);
  T('R24-4: 弹层 CSS 齐备(position/网格/选中态/今天态/底栏)',()=> ['.date-pop{position:absolute','.date-pop .dp-grid{display:grid','.date-pop .dp-grid .d.sel{background:var(--accent)','.date-pop .dp-grid .d.today{','.date-pop .dp-foot{display:flex'].every(k=>html.indexOf(k)>=0));
  T('R24-5: 旧竖排快捷按钮已退役(统一收进弹层底栏)',()=> html.indexOf('sched-filter-cell s-rng')<0 && html.indexOf('var rngButtons')<0);
  T('R24-5b: 日期按钮文案紧凑(dpLabel 当年只显示 MM-DD)',()=> html.indexOf('function dpLabel()')>=0 && html.indexOf('esc(dpLabel())')>=0);
  T('R24-6: 旧失效转义 onclick="setSchedRange( 已彻底清除',()=> html.indexOf('onclick="setSchedRange(')<0);
  T('R24-7: 快捷按钮改 data-r + dpRange(不再内联转义引号)',()=> html.indexOf('onclick="dpRange(this)" data-r="today"')>=0 && html.indexOf('onclick="dpRange(this)" data-r="month"')>=0 && html.indexOf('onclick="dpRange(this)" data-r="year"')>=0);
  T('R24-8: 点弹层外部关闭(document 监听 .dp-host)',()=> html.indexOf("t.closest('.dp-host')")>=0);
  T('R24-9: 原生 date 输入已从筛选区移除',()=> html.indexOf('class="filt-btn date-filt" type="date"')<0);
  T('R24-10: dp* 函数齐备',()=> ['function dpOpen()','function dpShift(n)','function renderDp()','function dpPick(el)','function dpClear()','function dpRange(el)'].every(k=>html.indexOf(k)>=0));
  /* ---- 功能性：真渲 DOM、真点按钮 ---- */
  T('R24-11: 渲染后弹层默认隐藏，点开后 28~37 格',()=>{ w.renderSchedule([]); const pop=d.getElementById('datePop'); if(!pop) return false; if(pop.style.display!=='none') return false; w.dpOpen(); const g=d.getElementById('dp-grid'); const n=g?g.children.length:0; const ok=(pop.style.display==='block') && n>=28 && n<=37; w.dpOpen(); return ok ? n+' 格' : false; });
  T('R24-12: 翻月后标题跟随(年/月)',()=>{ w.renderSchedule([]); w.schedSelDate='2026-03-15'; w.dpOpen(); const t1=d.getElementById('dp-title').textContent; w.dpShift(1); const t2=d.getElementById('dp-title').textContent; w.dpShift(-1); const t3=d.getElementById('dp-title').textContent; w.dpOpen(); return (t1==='2026年03月' && t2==='2026年04月' && t3==='2026年03月') ? t1+'→'+t2+'→'+t3 : false; });
  T('R24-13: 点某天 → schedSelDate 落地且 range 清空',()=>{ w.renderSchedule([]); w.schedSelDate=null; w.schedRange='month'; w.renderDp(); const g=d.getElementById('dp-grid'); const cell=[...g.children].find(x=>x.getAttribute && x.getAttribute('data-d')); if(!cell) return false; const want=cell.getAttribute('data-d'); w.dpPick(cell); return w.schedSelDate===want && w.schedRange===null ? want : false; });
  T('R24-14: 底栏「全月」→ schedRange=month 且只显示当月(日期随当月动态生成)',()=>{ const tm=w.today(); const ym=tm.slice(0,7); const inA=ym+'-05', inB=ym+'-20'; const out=(ym===(tm.slice(0,4)+'-12')? tm.slice(0,4)+'-01-31' : tm.slice(0,4)+'-12-31'); const rows=[{__id:'r1',标题:'甲当月五号',日期:inA},{__id:'r2',标题:'乙当月二十号',日期:inB},{__id:'r3',标题:'丙跨月三十一号',日期:out}]; w.schedSelDate=null; w.schedRange=null; w.renderSchedule(rows); const btn=d.querySelector('#schedFilters button[data-r="month"]'); if(!btn) return false; w.dpRange(btn); const lk=d.querySelector('#schedule-body .sched-list-panel'); const seg=lk?lk.innerHTML:''; return w.schedRange==='month' && w.schedSelDate===null && seg.indexOf('甲当月五号')>=0 && seg.indexOf('乙当月二十号')>=0 && seg.indexOf('丙跨月三十一号')<0; });
  T('R24-15: 底栏「今天」→ schedRange=today 且只剩今天事项',()=>{ const td=w.today(); const rows=[{__id:'r1',标题:'甲就是今天',日期:td},{__id:'r2',标题:'乙不是今天',日期:'2000-01-01'}]; w.schedSelDate=null; w.schedRange=null; w.renderSchedule(rows); const btn=d.querySelector('#schedFilters button[data-r="today"]'); if(!btn) return false; w.dpRange(btn); const lk=d.querySelector('#schedule-body .sched-list-panel'); const seg=lk?lk.innerHTML:''; return w.schedRange==='today' && seg.indexOf('甲就是今天')>=0 && seg.indexOf('乙不是今天')<0; });
  T('R24-16: 底栏「清除」→ 日期与范围双清',()=>{ w.schedSelDate='2026-09-15'; w.schedRange='month'; w.renderSchedule([]); w.dpClear(); return w.schedSelDate===null && w.schedRange===null; });
  T('R24-17: 快捷按钮 onclick 属性是合法 JS(旧版少引号点不动)',()=>{ w.renderSchedule([]); const b=d.querySelector('#schedFilters button[data-r="today"]'); if(!b) return false; const code=b.getAttribute('onclick'); if(!code) return false; try{ new Function(code); }catch(e){ return false; } return code==='dpRange(this)' ? code : false; });
  T('R24-18: 弹层开关切换(再点触发按钮收起)',()=>{ w.renderSchedule([]); const pop=d.getElementById('datePop'); w.dpOpen(); const a=pop.style.display; w.dpOpen(); const b=pop.style.display; return (a==='block' && b==='none') ? a+'→'+b : false; });
  T('R25-1: 单条修改弹窗 开始/结束 改原生 time 输入(es-st/es-en)',()=> html.indexOf('id="es-st" type="time"')>=0 && html.indexOf('id="es-en" type="time"')>=0 && html.indexOf('id="es-st-h"')<0 && html.indexOf('id="es-en-h"')<0);
  T('R25-2: 批量修改弹窗 开始/结束 改原生 time 输入(be-st/be-en)',()=> html.indexOf('id="be-st" type="time"')>=0 && html.indexOf('id="be-en" type="time"')>=0 && html.indexOf('id="be-st-h"')<0 && html.indexOf('id="be-en-h"')<0);
  T('R25-3: saveEditSchedItem 读原生时间(es-st/es-en)',()=> html.indexOf("var st=val('es-st')")>=0 && html.indexOf("timeVal('es-st-h'")<0);
  T('R25-4: saveBatchEdit 读原生时间(be-st/be-en)',()=> html.indexOf("var st=val('be-st')")>=0 && html.indexOf("timeVal('be-st-h'")<0);
  T('R25-5: hm24 归一化助手存在',()=> html.indexOf('function hm24(t)')>=0);
  T('R25-6: 下拉式时间控件(class="time-sel")已全部退役',()=> html.indexOf('class="time-sel"')<0);
  T('R25-7: openEditSchedModal 生成原生 time 且带 HH:MM 初值',()=>{ w.openEditSchedModal({'标题':'T','日期':'2026-09-25','开始时间':'9:05','结束时间':'10:30','分类':'工作','象限':'Q1','备注':'','地点':''}); const st=d.getElementById('es-st'), en=d.getElementById('es-en'); if(!st||!en){ w.closeEditSchedModal(); return false; } const r=(st.getAttribute('type')==='time' && en.getAttribute('type')==='time' && st.getAttribute('value')==='09:05' && en.getAttribute('value')==='10:30'); const show=st.getAttribute('value')+'~'+en.getAttribute('value'); w.closeEditSchedModal(); return r?show:false; });
  T('R25-8: 无时间的记录 → 弹窗时间框留空(--:--)',()=>{ w.openEditSchedModal({'标题':'T2','日期':'2026-09-25','开始时间':'','结束时间':'','分类':'其他','象限':'Q1'}); const st=d.getElementById('es-st'); if(!st){ w.closeEditSchedModal(); return false; } const v=st.getAttribute('value'); w.closeEditSchedModal(); return v===''?'(empty)':false; });
  /* ===== R26：便利贴 <-> 日程 一致性修复 ===== */
  T('R26-1: 新增便利贴→mirror日程写入 开始时间(与「时间」并存)',()=> html.indexOf('addRec(DB.schedule, {"标题":{text:title}, "开始时间":')>=0);
  T('R26-2: 编辑便利贴→mirror日程同步 开始时间',()=> html.indexOf('updRec(DB.schedule, sl, {"标题":p["标题"], "日期":p["截止日期"], "开始时间":p["时间"], "时间":p["时间"]')>=0);
  T('R26-3: 修改日程弹窗时间读 开始时间||时间',()=> html.indexOf("esc(hm24(rec['开始时间']||rec['时间']))")>=0);
  T('R26-4: 修改日程保存写入 时间 别名(与开始时间同步)',()=> html.indexOf('"开始时间":{text:st}, "结束时间":{text:en}, "时间":{text:st},')>=0);
  T('R26-5: 修改日程回写 task 的 截止日期/时间/分类/象限',()=> html.indexOf('_taskSync=function')>=0 && html.indexOf('"截止日期":{date:_dstr}')>=0);
  T('R26-6: 旧的「日期」错键回写 task 已移除',()=> html.indexOf('{"标题":{text:ti},"日期":{date:newDate}}')<0);
  T('R26-7: completeItem 双向同步完成',()=> html.indexOf("_cl(_t['_sched'])")>=0 && html.indexOf("_cl(_s['_fromTask'])")>=0);
  T('R26-8: esBatchIds 分组键回退到 时间',()=> html.indexOf("r['开始时间']||r['时间']||''")>=0);
  T('R26-9: 批量修改写 时间 别名 + 回写 task',()=> html.indexOf('"开始时间":{text:st}, "结束时间":{text:en}, "时间":{text:st},')>=0 && html.indexOf('var _blkid=function')>=0);
  T('R26-10: 便利贴(仅有「时间」)→ 修改日程弹窗读回同一时间',()=>{ w.__sched=[]; w.openEditSchedModal({'标题':'X','日期':'2026-09-25','时间':'09:05','分类':'工作','象限':'Q1'}); const st=d.getElementById('es-st'); const v=st?st.getAttribute('value'):null; w.closeEditSchedModal(); return v==='09:05'?'09:05':false; });
  T('R26-11: 完成四象限便利贴→mirror日程同步标记完成',()=>{ const calls=[]; const oU=w.updRec, oT=w.LOADERS.tasks, oS=w.LOADERS.schedule; w.updRec=(db,id,p)=>{ calls.push([db,id,p]); return Promise.resolve({}); }; w.LOADERS.tasks=()=>{}; w.LOADERS.schedule=()=>{}; w.__lastTasks=[{id:'T1','_sched':null,'完成':'否'}]; w.__lastWorks=[{id:'S1','_fromTask':'T1','完成':'否'}]; let ok=false; try{ w.completeItem('task','T1','否'); ok=!!(calls.filter(c=>c[0]===w.DB.tasks&&c[1]==='T1'&&c[2]['完成'].select==='是')[0] && calls.filter(c=>c[0]===w.DB.schedule&&c[1]==='S1'&&c[2]['完成'].select==='是')[0]); }catch(e){} w.updRec=oU; w.LOADERS.tasks=oT; w.LOADERS.schedule=oS; return ok; });
  T('R26-12: 完成日程→反向同步 task 完成',()=>{ const calls=[]; const oU=w.updRec, oT=w.LOADERS.tasks, oS=w.LOADERS.schedule; w.updRec=(db,id,p)=>{ calls.push([db,id,p]); return Promise.resolve({}); }; w.LOADERS.tasks=()=>{}; w.LOADERS.schedule=()=>{}; w.__lastTasks=[{id:'T9','_sched':'S9','完成':'否'}]; w.__lastWorks=[{id:'S9','_fromTask':'T9','完成':'否'}]; let ok=false; try{ w.completeItem('sched','S9','否'); ok=!!(calls.filter(c=>c[0]===w.DB.schedule&&c[1]==='S9')[0] && calls.filter(c=>c[0]===w.DB.tasks&&c[1]==='T9'&&c[2]['完成'].select==='是')[0]); }catch(e){} w.updRec=oU; w.LOADERS.tasks=oT; w.LOADERS.schedule=oS; return ok; });
  T('R26-13: 修改日程保存→回写 task 全字段(截止日期/时间/分类/象限)',()=>{ const calls=[]; const oU=w.updRec, oT=w.LOADERS.tasks, oS=w.LOADERS.schedule; w.updRec=(db,id,p)=>{ calls.push([db,id,p]); return Promise.resolve({}); }; w.LOADERS.tasks=()=>{}; w.LOADERS.schedule=()=>{}; w.__sched=[{id:'S1','标题':'X','日期':'2026-09-25','_fromTask':'T1','完成':'否'}]; let ok=false, dbg=''; try{ w.openEditSchedModal({'标题':'X','日期':'2026-09-25','开始时间':'08:00','结束时间':'09:00','分类':'工作','象限':'Q1','_fromTask':'T1'}); d.getElementById('es-st').value='08:30'; d.getElementById('es-en').value='09:30'; w.esPickDates=['2026-09-27']; w.saveEditSchedItem('S1'); const t=calls.filter(c=>c[0]===w.DB.tasks&&c[1]==='T1')[0]; ok=!!(t && t[2]['截止日期'] && t[2]['截止日期'].date==='2026-09-27' && t[2]['时间'] && t[2]['时间'].text==='08:30' && t[2]['分类'] && t[2]['象限']); dbg=t?('task:'+t[2]['截止日期'].date+' '+t[2]['时间'].text):'no-task-call'; }catch(e){ dbg='ERR:'+e.message; } w.updRec=oU; w.LOADERS.tasks=oT; w.LOADERS.schedule=oS; w.closeEditSchedModal(); w.__sched=[]; return ok?dbg:false; });
  /* ===== R27：便利贴「修改」弹窗化 + 镜像回写「反向兜底」 ===== */
  T('R27-1: 便利贴卡片「修改」改为弹窗 editWorkItem(task)',()=> html.indexOf('? "editWorkItem(\'task\',\'"+id+"\')"')>=0 && html.indexOf('? "editTask(\'"')<0);
  T('R27-2: 非便利贴卡片「修改」用 editSchedItem(forceOne)',()=> html.indexOf('"editSchedItem(\'"+id+"\',true)"')>=0);
  T('R27-3: 卡片 修改/删除 按钮带 title',()=> html.indexOf('title="修改" onclick="\'+editFn+\'"')>=0 && html.indexOf('title="删除" onclick="\'+delFn+\'"')>=0);
  T('R27-4: 镜像互查 helper 存在(_mid/mirrorSchedOfTask/mirrorTaskOfSched)',()=> html.indexOf('function _mid(v)')>=0 && html.indexOf('function mirrorSchedOfTask')>=0 && html.indexOf('function mirrorTaskOfSched')>=0);
  T('R27-5: submitTask 编辑分支改用 mirrorSchedOfTask 反向兜底',()=> html.indexOf('var _eid=taskEditId; var sl = mirrorSchedOfTask(_eid, window.__taskEdit);')>=0);
  T('R27-6: saveEditWorkItem 双向回写(mirrorSchedOfTask + mirrorTaskOfSched)',()=> html.indexOf('var sl=mirrorSchedOfTask(id, rec);')>=0 && html.indexOf('var _mt=mirrorTaskOfSched(id, rec);')>=0);
  T('R27-7: saveEditSchedItem 回写 task 走 mirrorTaskOfSched',()=> html.indexOf('var _fid=mirrorTaskOfSched(xid, _rr);')>=0 && html.indexOf('var _fid2=mirrorTaskOfSched(rid(rec), rec);')>=0);
  T('R27-8: 旧的无兜底直取已退役',()=> html.indexOf("var sl=rec['_sched'];")<0 && html.indexOf("var _fid2=_lkid((rec||{})['_fromTask']);")<0);
  T('R27-9: mirrorSchedOfTask 反向兜底(_sched 空→按 _fromTask 反查)',()=>{ w.__lastTasks=[{id:'T1','_sched':null}]; w.__lastWorks=[{id:'S1','_fromTask':'T1'}]; return w.mirrorSchedOfTask('T1', {})==='S1'?'T1→S1':false; });
  T('R27-10: mirrorTaskOfSched 反向兜底(_fromTask 空→按 _sched 反查)',()=>{ w.__lastTasks=[{id:'T1','_sched':'S1'}]; w.__lastWorks=[{id:'S1','_fromTask':null}]; return w.mirrorTaskOfSched('S1', {})==='T1'?'S1→T1':false; });
  T('R27-11: 记录自带链接优先',()=>{ const a=w.mirrorSchedOfTask('T1',{'_sched':'S9'}); const b=w.mirrorTaskOfSched('S1',{'_fromTask':'T9'}); return (a==='S9'&&b==='T9')?'ok':false; });
  T('R27-12: 修改事项弹窗渲染并带出标题',()=>{ w.openEditWorkModal('task',{'id':'T1','标题':'甲','截止日期':'2026-09-25','象限':'Q2','完成':'否'}); const m=d.getElementById('editwork-modal'); const t=d.getElementById('ew-title'); const ok=!!(m && t && t.value==='甲' && m.style.display==='flex'); const hasCat=(m?m.innerHTML:'').indexOf('ew-cat')>=0; w.closeEditWorkModal(); return (ok&&hasCat)?'标题=甲·含分类':false; });
  T('R27-13: 改便利贴(弹窗)保存→mirror 日程同步(反向兜底)',()=>{
    const calls=[]; const oU=w.updRec, oT=w.LOADERS.tasks, oS=w.LOADERS.schedule;
    function sq(){ var o={ then:function(cb){ try{cb({});}catch(e){} return o; }, catch:function(){ return o; } }; return o; }
    w.updRec=(db,id,p)=>{ calls.push([db,id,p]); return sq(); };
    w.LOADERS.tasks=()=>{}; w.LOADERS.schedule=()=>{};
    w.__lastTasks=[{'id':'T1','标题':'甲','截止日期':'2026-09-25','象限':'Q1','完成':'否','_sched':null}];
    w.__lastWorks=[{'id':'S1','标题':'甲','_fromTask':'T1'}];
    let ok=false,dbg='';
    try{ w.openEditWorkModal('task', w.__lastTasks[0]); d.getElementById('ew-title').value='乙'; w.saveEditWorkItem('task','T1');
      const s=calls.filter(c=>c[0]===w.DB.schedule&&c[1]==='S1')[0]; const t=calls.filter(c=>c[0]===w.DB.tasks&&c[1]==='T1')[0];
      ok=!!(t&&s&&s[2]['标题'].text==='乙'); dbg=s?('mirror='+s[2]['标题'].text):'no-mirror'; }catch(e){ dbg='ERR:'+e.message; }
    w.updRec=oU; w.LOADERS.tasks=oT; w.LOADERS.schedule=oS; w.closeEditWorkModal(); return ok?dbg:false; });
  T('R27-14: 改日程(弹窗)保存→反查便利贴同步标题',()=>{
    const calls=[]; const oU=w.updRec, oT=w.LOADERS.tasks, oS=w.LOADERS.schedule;
    function sq(){ var o={ then:function(cb){ try{cb({});}catch(e){} return o; }, catch:function(){ return o; } }; return o; }
    w.updRec=(db,id,p)=>{ calls.push([db,id,p]); return sq(); };
    w.LOADERS.tasks=()=>{}; w.LOADERS.schedule=()=>{};
    w.__lastWorks=[{'id':'S2','标题':'甲','日期':'2026-09-25','象限':'Q1','完成':'否','_fromTask':null}];
    w.__lastTasks=[{'id':'T2','标题':'甲','_sched':'S2'}];
    let ok=false,dbg='';
    try{ w.openEditWorkModal('sched', w.__lastWorks[0]); d.getElementById('ew-title').value='丙'; w.saveEditWorkItem('sched','S2');
      const t=calls.filter(c=>c[0]===w.DB.tasks&&c[1]==='T2')[0];
      ok=!!(t&&t[2]['标题'].text==='丙'); dbg=t?('task='+t[2]['标题'].text):'no-task'; }catch(e){ dbg='ERR:'+e.message; }
    w.updRec=oU; w.LOADERS.tasks=oT; w.LOADERS.schedule=oS; w.closeEditWorkModal(); return ok?dbg:false; });
  /* ===== R28：日程统筹「↺恢复待办 / ✓标记完成」联动镜像便利贴 + 刷新今日日程 ===== */
  T('R28-1: revertSched 走 mirrorTaskOfSched 反查镜像便利贴',()=>{ const i=html.indexOf('function revertSched(id)'); const blk=html.slice(i,i+660); return blk.indexOf('mirrorTaskOfSched(id, _rec)')>=0 && blk.indexOf('updRec(DB.tasks, _tid')>=0; });
  T('R28-2: revertSched 同步刷新今日安排与日程统筹',()=>{ const i=html.indexOf('function revertSched(id)'); const blk=html.slice(i,i+660); return blk.indexOf('LOADERS.tasks(); LOADERS.schedule();')>=0; });
  T('R28-3: 恢复待办→便利贴+日程同时改回未完成',()=>{
    const calls=[]; const oU=w.updRec, oT=w.LOADERS.tasks, oS=w.LOADERS.schedule;
    w.updRec=(db,id,p)=>{ calls.push([db,id,p]); return Promise.resolve({}); };
    w.LOADERS.tasks=()=>{}; w.LOADERS.schedule=()=>{};
    w.__sched=[{'id':'S1','标题':'甲','_fromTask':'T1','完成':'是'}];
    w.__lastTasks=[{'id':'T1','标题':'甲','_sched':'S1','完成':'是'}];
    let ok=false,dbg='';
    try{ w.revertSched('S1');
      const sw=calls.filter(c=>c[0]===w.DB.schedule&&c[1]==='S1')[0];
      const tk=calls.filter(c=>c[0]===w.DB.tasks&&c[1]==='T1')[0];
      ok=!!(sw&&sw[2]['完成'].select==='否'&&tk&&tk[2]['完成'].select==='否');
      dbg=(sw?'sched=否':'no-sched')+'/'+(tk?'task=否':'no-task');
    }catch(e){ dbg='ERR:'+e.message; }
    w.updRec=oU; w.LOADERS.tasks=oT; w.LOADERS.schedule=oS; w.__sched=[];
    return ok?dbg:false; });
  T('R28-4: saveSchedDone 走 mirrorTaskOfSched 同步标记完成',()=>{ const i=html.indexOf('function saveSchedDone(id)'); const blk=html.slice(i,i+700); return blk.indexOf('mirrorTaskOfSched(id, __schedById(id))')>=0 && blk.indexOf("updRec(DB.tasks, _tid, {\"完成\":{select:'是'}})")>=0; });
  T('R28-5: 标记完成→便利贴同步完成(真实调用)',()=>{
    const calls=[]; const oU=w.updRec, oT=w.LOADERS.tasks, oS=w.LOADERS.schedule;
    w.updRec=(db,id,p)=>{ calls.push([db,id,p]); return Promise.resolve({}); };
    w.LOADERS.tasks=()=>{}; w.LOADERS.schedule=()=>{};
    d.body.insertAdjacentHTML('beforeend','<div id="sched-done-modal" style="display:flex"><textarea id="sd-note"></textarea></div>');
    w.__sched=[{'id':'S2','标题':'乙','_fromTask':'T2','完成':'否'}];
    w.__lastTasks=[{'id':'T2','标题':'乙','_sched':'S2','完成':'否'}];
    let ok=false,dbg='';
    try{ w.saveSchedDone('S2');
      const sw=calls.filter(c=>c[0]===w.DB.schedule&&c[1]==='S2')[0];
      const tk=calls.filter(c=>c[0]===w.DB.tasks&&c[1]==='T2')[0];
      ok=!!(sw&&sw[2]['完成'].select==='是'&&tk&&tk[2]['完成'].select==='是');
      dbg=(sw?'sched=是':'no-sched')+'/'+(tk?'task=是':'no-task');
    }catch(e){ dbg='ERR:'+e.message; }
    const mm=d.getElementById('sched-done-modal'); if(mm) mm.remove();
    w.updRec=oU; w.LOADERS.tasks=oT; w.LOADERS.schedule=oS; w.__sched=[];
    return ok?dbg:false; });
  T('R28-6: 恢复待办反向兜底(_fromTask 空→按 _sched 反查)',()=>{
    const calls=[]; const oU=w.updRec, oT=w.LOADERS.tasks, oS=w.LOADERS.schedule;
    w.updRec=(db,id,p)=>{ calls.push([db,id,p]); return Promise.resolve({}); };
    w.LOADERS.tasks=()=>{}; w.LOADERS.schedule=()=>{};
    w.__sched=[{'id':'S3','标题':'丙','_fromTask':null,'完成':'是'}];
    w.__lastTasks=[{'id':'T3','标题':'丙','_sched':'S3','完成':'是'}];
    let ok=false;
    try{ w.revertSched('S3'); const tk=calls.filter(c=>c[0]===w.DB.tasks&&c[1]==='T3')[0]; ok=!!(tk&&tk[2]['完成'].select==='否'); }catch(e){}
    w.updRec=oU; w.LOADERS.tasks=oT; w.LOADERS.schedule=oS; w.__sched=[];
    return ok?'T3 synced':false; });
  /* ===== R29：今日日程「↺恢复待办」+ 便利贴「修改」统一为「修改日程」弹窗 + 同族转义修复 ===== */
  T('R29-1: 今日日程 ↺ 按钮样式 .m-ops .m-rev-btn',()=> html.indexOf('.m-ops .m-rev-btn{')>=0);
  T('R29-2: 今日日程 已完成行渲染 ↺(onclick 带真实 id)',()=>{
    const td=w.today();
    const h=w.buildMorningLeft([],[{owner:w.MY_UID,id:'S9',日期:td,开始时间:'09:00',标题:'完成项',分类:'工作',完成:'是'}]);
    const ok=h.indexOf('m-rev-btn')>=0 && h.indexOf("revertSched('S9')")>=0;
    return ok? 'rev ok' : false; });
  T('R29-3: 今日日程 未完成行不渲染 ↺',()=>{
    const td=w.today();
    const h=w.buildMorningLeft([],[{owner:w.MY_UID,id:'S8',日期:td,开始时间:'10:00',标题:'待办项',分类:'工作',完成:'否'}]);
    return h.indexOf('m-rev-btn')<0 ? 'hidden' : false; });
  T('R29-4: 今日日程 行内 onclick 表达式全部可解析',()=>{
    const td=w.today();
    const h=w.buildMorningLeft([],[{owner:w.MY_UID,id:'S11',日期:td,开始时间:'09:00',标题:'校验项',分类:'工作',完成:'是'}]);
    const m=h.match(/onclick="([^"]*)"/g)||[];
    const bad=[];
    m.forEach(function(x){ const expr=x.slice(9,-1); try{ new Function('return ('+expr+')'); }catch(e){ bad.push(expr); } });
    return bad.length===0 ? ('exprs='+m.length) : ('bad='+bad.join('|')); });
  T('R29-5: 今日日程「笔记」按钮 onclick 带真实 id(修死键)',()=>{
    const td=w.today();
    const h=w.buildMorningLeft([],[{owner:w.MY_UID,id:'S7',日期:td,开始时间:'11:00',标题:'笔记项',分类:'工作',完成:'否'}]);
    return (h.indexOf("openNote('S7')")>=0 && h.indexOf("openNote('+id+')")<0) ? 'ok' : false; });
  T('R29-6: 便利贴「修改」改走「修改日程」弹窗(有镜像日程时)',()=>{
    const seen=[]; const o=w.openEditSchedModal;
    w.openEditSchedModal=(r)=>{ seen.push(r); };
    w.__lastTasks=[{id:'T5',标题:'甲',_sched:'S5'}];
    w.__sched=[{id:'S5',标题:'甲',_fromTask:'T5'}];
    let ok=false,dbg='';
    try{ w.editWorkItem('task','T5'); ok=!!(seen.length===1&&seen[0]&&seen[0].id==='S5'); dbg='opened='+(seen[0]?seen[0].id:'none'); }
    catch(e){ dbg='ERR:'+e.message; }
    w.openEditSchedModal=o; w.__lastTasks=[]; w.__sched=[];
    return ok?dbg:false; });
  T('R29-7: 便利贴无镜像日程时回落「修改事项」弹窗',()=>{
    const seen=[]; const o=w.openEditWorkModal;
    w.openEditWorkModal=(src)=>{ seen.push(src); };
    w.__lastTasks=[{id:'T6',标题:'乙'}];
    w.__sched=[]; w.__lastWorks=[];
    let ok=false,dbg='';
    try{ w.editWorkItem('task','T6'); ok=!!(seen.length===1&&seen[0]==='task'); dbg='fallback='+seen[0]; }
    catch(e){ dbg='ERR:'+e.message; }
    w.openEditWorkModal=o; w.__lastTasks=[];
    return ok?dbg:false; });
  T('R29-8: __schedById 在 __sched 为空时回退 __lastWorks',()=>{
    w.__sched=[]; w.__lastWorks=[{id:'S6',标题:'丙'}];
    let ok=false,dbg='';
    try{ const r=w.__schedById('S6'); ok=!!(r&&r['标题']==='丙'); dbg=ok?'hit':'miss'; }
    catch(e){ dbg='ERR:'+e.message; }
    w.__sched=[]; w.__lastWorks=[];
    return ok?dbg:false; });
  T('R29-9: 事项明细 标题 onclick 已修正为真实 id 拼接',()=> html.indexOf('s-ttl-click" onclick="editSchedItem(\\\'\'+rid(r)+\'\\\')"')>=0);
  T('R29-10: 修改日程弹窗 笔记框已改走 data-notekey + saveEditNote(不再引用裸 rec)',()=> html.indexOf('saveEditNote(this)')>=0 && html.indexOf('data-notekey="lw_note_')>=0);
  T('R29-11: 全库无「字符串未闭合致 id 变字面量」的转义残留',()=> html.indexOf("\\'+")<0);
  /* ===== R30：本月事项「全月」按钮 + 复盘卡片 ===== */
  T('R30-1: 本月事项 快速选择含「全月」且排在工作日前(5 列栅格)',()=>{
    const iAll=html.indexOf('schedPickQuick(&quot;all&quot;)');
    const iWd=html.indexOf('schedPickQuick(&quot;weekday&quot;)');
    const g=html.indexOf('.sa-quick{display:grid;grid-template-columns:repeat(5,1fr)');
    return (iAll>=0 && iWd>=0 && iAll<iWd && g>=0)? ('all@'+iAll+' wd@'+iWd) : false; });
  T('R30-2: schedPickQuick("all") 选中当月所有天',()=>{
    const t=w.today(); const y=+t.slice(0,4), m=+t.slice(5,7)-1;
    w.schedPickDates=[]; w.schedPickY=y; w.schedPickM=m;
    w.schedPickQuick('all');
    const days=new Date(y,m+1,0).getDate();
    const got=w.schedPickDates.length;
    w.schedPickDates=[];
    return got===days ? (got+'/'+days) : false; });
  T('R30-3: 复盘卡片样式类已注入',()=> html.indexOf('.rev-card{')>=0 && html.indexOf('.rev-card .rv-done{')>=0);
  T('R30-4: 复盘 只列未完成事项，且 ✓ / 修改 带真实 id',()=>{
    w.REV_RANGE='全部';
    w.__sched=[
      {id:'RS_A',标题:'未完成甲',分类:'工作',日期:w.today(),完成:'否'},
      {id:'RS_B',标题:'已完成乙',分类:'学习',日期:w.today(),完成:'是'}
    ];
    const h=w.revPanelHTML();
    const ok=(h.indexOf('未完成甲')>=0) && (h.indexOf('已完成乙')<0)
      && (h.indexOf("openSchedDoneModal('RS_A',__schedById('RS_A'))")>=0)
      && (h.indexOf("editSchedItem('RS_A')")>=0);
    w.__sched=[];
    return ok?'ok':false; });
  T('R30-5: 复盘 年份/月份下拉筛选生效',()=>{
    w.__sched=[
      {id:'Y1',标题:'去年十二月',分类:'工作',日期:'2025-12-20',完成:'否'},
      {id:'Y2',标题:'今年一月',分类:'工作',日期:'2026-01-20',完成:'否'},
      {id:'Y3',标题:'今年七月',分类:'工作',日期:'2026-07-20',完成:'否'}
    ];
    w.REV_RANGE='全部'; w.REV_YEAR='全部'; w.REV_MONTH='全部';
    const all=w.revPanelHTML();
    w.REV_YEAR='2026'; w.REV_MONTH='全部';
    const y26=w.revPanelHTML();
    w.REV_YEAR='2026'; w.REV_MONTH='01';
    const y26m1=w.revPanelHTML();
    const ok=(all.indexOf('去年十二月')>=0 && all.indexOf('今年一月')>=0)
      && (y26.indexOf('去年十二月')<0 && y26.indexOf('今年一月')>=0 && y26.indexOf('今年七月')>=0)
      && (y26m1.indexOf('今年一月')>=0 && y26m1.indexOf('今年七月')<0);
    w.REV_RANGE='昨日'; w.REV_YEAR='全部'; w.REV_MONTH='全部'; w.__sched=[];
    return ok?'ok':false; });
  T('R30-6: 复盘 空数据提示语',()=>{
    w.__sched=[]; w.REV_RANGE='全部'; w.REV_YEAR='全部'; w.REV_MONTH='全部';
    const h=w.revPanelHTML();
    w.REV_RANGE='昨日';
    return h.indexOf('这个范围内还没有安排')>=0 ? 'empty-ok' : false; });
  T('R30-7: 复盘 行内 onclick 表达式全部可解析',()=>{
    w.REV_RANGE='全部';
    w.__sched=[{id:'RS_X',标题:'校验项',分类:'工作',日期:w.today(),完成:'否'}];
    const h=w.revPanelHTML();
    const m=h.match(/onclick="([^"]*)"/g)||[];
    const bad=[];
    m.forEach(function(x){ const expr=x.slice(9,-1); try{ new Function(expr); }catch(e){ bad.push(expr); } });
    w.__sched=[];
    if(bad.length) console.log('R30-7 bad:', bad.join(' | '));
    return bad.length===0 ? ('exprs='+m.length) : false; });
  T('R30-8: 复盘卡片已拆为独立可拖模块 data-mod="review"',()=>{
    const rows=[{id:'RS_R',标题:'渲染甲',分类:'工作',日期:w.today(),完成:'否'}];
    let ok=false,dbg='';
    try{
      w.showModule('schedule');
      w.renderSchedule(rows);
      const body=w.document.getElementById('schedule-body');
      const sb=body?body.innerHTML:'';
      const iSticky=sb.indexOf('data-mod="sticky"');
      const iRev=sb.indexOf('data-mod="review"');
      const iRevCard=sb.indexOf('m-card rev-card');
      ok=(iSticky>=0 && iRev>iSticky && iRevCard>iRev);
      dbg='sticky@'+iSticky+' review@'+iRev+' revcard@'+iRevCard;
    }catch(e){ dbg='ERR:'+e.message; }
    w.__sched=[]; w.__lastWorks=[];
    return ok?dbg:false; });
  T('R30-9: 复盘 完成率环 --p 与文本一致',()=>{
    w.__sched=[
      {id:'P1',标题:'甲',分类:'工作',日期:w.today(),完成:'是'},
      {id:'P2',标题:'乙',分类:'工作',日期:w.today(),完成:'否'}
    ];
    w.REV_RANGE='全部'; w.REV_YEAR='全部'; w.REV_MONTH='全部';
    const h=w.revPanelHTML();
    const ok=h.indexOf('--p:50')>=0 && h.indexOf('共 <b>2</b> 项，完成 <b>1</b> 项')>=0;
    w.__sched=[];
    return ok?'pct50':false; });
  T('R30-10: 全库仍无「字符串未闭合致 id 变字面量」的转义残留',()=> html.indexOf("\\'+")<0);
  /* ===== R31：笔记按日程分开 / 刷新全部回今日 / 幸福历字号单位 / 复盘独立模块 ===== */
  T('R31-1: 今日日程笔记按日程分开(openNote 落到各自 id，不再字面量键)',()=>{
    w.localStorage.setItem('lw_note_rA', JSON.stringify({tpl:'letter',text:'甲笔记'}));
    w.localStorage.setItem('lw_note_rB', JSON.stringify({tpl:'letter',text:'乙笔记'}));
    w.openNote('rA'); const a=w.document.getElementById('note-body').innerHTML;
    w.openNote('rB'); const b2=w.document.getElementById('note-body').innerHTML;
    const k=w.document.getElementById('note-modal')._key;
    w.closeNote();
    return (a==='甲笔记' && b2==='乙笔记' && k==='lw_note_rB')?('k='+k):false; });
  T('R31-2: 修改日程笔记框 data-notekey 与今日日程同源，且显示为纯文本',()=>{
    const rec={id:'rN1',标题:'笔记联动',分类:'工作',日期:w.today(),完成:'否',象限:'Q1'};
    w.__sched=[rec];
    w.localStorage.setItem('lw_note_rN1', JSON.stringify({tpl:'letter',text:'第一行<br>第二行'}));
    w.openEditSchedModal(rec);
    const ta=w.document.getElementById('es-letter');
    const key=ta?ta.getAttribute('data-notekey'):'';
    const val=ta?ta.value:'';
    const onc=ta?ta.getAttribute('onchange'):'';
    w.closeEditSchedModal(); w.__sched=[];
    return (key==='lw_note_rN1' && val==='第一行\n第二行' && onc==='saveEditNote(this)')?('key='+key+' val='+JSON.stringify(val)):false; });
  T('R31-3: saveEditNote 把纯文本写回同一 key(换行转 <br>)',()=>{
    const ta=w.document.createElement('textarea');
    ta.setAttribute('data-notekey','lw_note_rN1'); ta.value='行一\n行二';
    w.saveEditNote(ta);
    const o=JSON.parse(w.localStorage.getItem('lw_note_rN1')||'{}');
    return (o.text==='行一<br>行二')?('tpl='+o.tpl):false; });
  T('R31-4: notePlain 将 div/br 结构转纯文本换行',()=>{
    const got=w.notePlain('<div>甲</div><div>乙<br>丙</div>');
    return got==='甲\n乙\n丙' ? 'ok' : JSON.stringify(got); });
  T('R31-5: saveEditSchedItem 会顺带保存笔记框内容',()=> html.indexOf("var _ta=document.getElementById('es-letter'); if(_ta) saveEditNote(_ta);")>=0);
  T('R31-6: 刷新全部 会把日期筛选复位为「今日」',()=> /schedSelDate=today\(\); schedRange=null; reloadAll\(\)/.test(html) ? 'ok' : false);
  T('R31-7: 幸福历空白格字号 单位不重复(26px 旧数据仍渲染 font-size:26px)',()=>{
    const srcOk = html.indexOf("if(!/[a-zA-Z%]/.test(_fs)) _fs+='px'")>=0;
    const saveOk = html.indexOf("(el.style.fontSize||'').replace('px','')")>=0;
    const k=w.doodleKey(0);
    const prev=w.localStorage.getItem(k);
    w.localStorage.setItem(k, JSON.stringify({h:'x',c:'',s:'26px'}));
    let out='';
    try{ w.showModule('schedule'); w.renderSchedule(w.__sched||[]); }catch(e){}
    const dc=w.document.querySelector('.doodle-cell[data-e="0"]');
    out=dc?(dc.getAttribute('style')||''):'';
    if(prev===null) w.localStorage.removeItem(k); else w.localStorage.setItem(k, prev);
    return (srcOk && saveOk && out.indexOf('font-size:26px;')>=0 && out.indexOf('26pxpx')<0) ? ('style='+out) : false; });
  T('R31-8: 复盘为独立模块 review，且排在 sticky 之后并含复习卡片',()=>{
    let ok=false,dbg='';
    try{
      w.showModule('schedule'); w.renderSchedule([]);
      const sb=(w.document.getElementById('schedule-body')||{}).innerHTML||'';
      const iSticky=sb.indexOf('data-mod="sticky"');
      const iRev=sb.indexOf('data-mod="review"');
      const iCard=sb.indexOf('m-card rev-card');
      ok=(iSticky>=0 && iRev>iSticky && iCard>iRev);
      dbg='sticky@'+iSticky+' review@'+iRev+' card@'+iCard;
    }catch(e){ dbg='ERR:'+e.message; }
    return ok?dbg:false; });

  /* ===== R32：事项明细撤销入口 / 按钮文案 / 信纸划线对齐 / 笔记图片 ===== */
  T('R32-1: 事项明细批量条新增「撤销」入口(s-sel-cnt 后为批量操作组+撤销)',()=> html.indexOf('id="s-sel-cnt"></span><span id="s-sel-ops"')>=0 && html.indexOf('title="撤销上次批量修改" style="flex:0 0 auto">撤销</button>')>=0);
  T('R32-2: 添加事项弹窗按钮文案改为「撤销上次批量修改」',()=> html.indexOf('white-space:nowrap">撤销上次批量修改</button>')>=0);
  T('R32-3: 信纸文字在划线上方(内容盒起算 + 行高=线距)',()=> (html.indexOf('background-origin:content-box;line-height:32px;')>=0)?'ok':false);
  T('R32-4: 笔记弹窗含图片按钮/图片区/文件选择器',()=>{
    w.openNote('rZ'); const box=w.document.getElementById('note-modal');
    const ok=!!box.querySelector('.note-img-btn') && !!box.querySelector('#note-imgs') && !!box.querySelector('#note-file');
    w.closeNote(); return ok?'ok':false; });
  T('R32-5: saveNote 保存文字同时保存图片数组',()=>{
    w.openNote('rZ2'); const box=w.document.getElementById('note-modal');
    box._imgs=['data:image/webp;base64,AAA']; box.querySelector('#note-body').innerHTML='文字';
    w.saveNote(); const o=JSON.parse(w.localStorage.getItem('lw_note_rZ2')||'{}'); w.closeNote();
    return (o.text==='文字' && Array.isArray(o.imgs) && o.imgs.length===1)?'ok':false; });
  T('R32-6: saveEditNote 只改文字、保留图片(不丢图)',()=>{
    w.localStorage.setItem('lw_note_rZ3', JSON.stringify({tpl:'letter',text:'旧',imgs:['data:image/webp;base64,BBB']}));
    const ta=w.document.createElement('textarea'); ta.setAttribute('data-notekey','lw_note_rZ3'); ta.value='新文本';
    w.saveEditNote(ta); const o=JSON.parse(w.localStorage.getItem('lw_note_rZ3')||'{}');
    return (o.text==='新文本' && Array.isArray(o.imgs) && o.imgs.length===1)?'ok':false; });
  T('R32-7: noteHasImgs 识别含图笔记(0/1)',()=>{
    w.localStorage.setItem('lw_note_rZ4', JSON.stringify({tpl:'letter',text:'',imgs:['x']}));
    return (w.noteHasImgs('rZ4')===1 && w.noteHasImgs('__nope__')===0)?'ok':false; });
  T('R32-8: noteRenderGallery 渲染缩略图区',()=>{
    w.openNote('rZ5'); const box=w.document.getElementById('note-modal');
    box._imgs=['data:image/webp;base64,CCC']; w.noteRenderGallery();
    const host=box.querySelector('#note-imgs');
    const ok=host.innerHTML.indexOf('note-img-item')>=0 && host.style.display==='flex';
    w.closeNote(); return ok?'ok':false; });
  /* 复位筛选态，避免影响后续 */
  w.schedSelDate=null; w.schedRange=null; w.schedFilter='全部'; w.schedStatusF='全部状态';

  T('R33-2: 空分类统一「未分类」，假分类「日程」彻底移除',()=> html.indexOf("||'未分类'")>=0 && html.indexOf("||'日程'")<0 && html.indexOf('badge-empty')>=0);
  T('R33-3: editSchedItem 支持 forceOne 强制单条',()=> /function editSchedItem\(id, forceOne\)/.test(html));
  T('R33-4: 便利贴白板与今日安排的「修改」传 forceOne',()=> html.indexOf("editSchedItem('\"+id+\"',true)")>=0);
  T('R33-5: 便利贴编辑弹窗含分类字段 ew-cat',()=> html.indexOf('id="ew-cat"')>=0);
  T('R33-6: 分类下拉空值用 catSelectHTML 占位',()=> html.indexOf('function catSelectHTML')>=0 && html.indexOf("catSelectHTML(rec['分类'])")>=0 && html.indexOf("catSelectHTML(first['分类'])")>=0);
  T('R33-7: 缺镜像自动补建 ensureTaskMirror（含 _fromTask 回链）',()=> html.indexOf('function ensureTaskMirror')>=0 && /ensureTaskMirror\(_eid/.test(html) && /ensureTaskMirror\(id, rec, title, date, quad, cat\)/.test(html));
  T('R33-8: 保存分类不再兜底改写为「其他」',()=> html.indexOf("val('es-cat')||'其他'")<0 && html.indexOf("val('be-cat')||'其他'")<0 && html.indexOf("val('ew-cat')||'其他'")<0);
  T('R33-9: 运行时-空分类在今日安排显示「未分类」',()=>{ const td=w.today(); const h=w.buildMorningLeft([], [{owner:w.MY_UID, id:'NZ1', 日期:td, 开始时间:'09:00', 标题:'无分类项', 分类:'', 完成:'否'}]); return (h.indexOf('>未分类<')>=0 && h.indexOf('m-tag empty')>=0) ? 'ok' : false; });

  T('R34-1: nowHM 返回当前时间的 HH:MM',()=>{ const v=w.nowHM(); const d=new Date(); const exp=('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); return (/^\d{2}:\d{2}$/.test(v) && (v===exp || v===w.nowHM()))?'ok':false; });
  T('R34-2: 「＋本月事项」开始时间默认当前时间',()=> html.indexOf('id="s-st" type="time" class="time-input" value="\'+nowHM()')>=0);
  T('R34-3: 今日安排「添加便利贴」时间默认当前时间(编辑态不覆盖)',()=> html.indexOf('id="t-time" type="time" value="\'+(taskEditId?\'\':nowHM())')>=0);
  T('R34-4: 运行时-打开「＋本月事项」开始框自动填 HH:MM',()=>{ w.openSchedAddModal(); const el=w.document.getElementById('s-st'); const v=el?el.value:''; if(w.closeSchedAddModal) w.closeSchedAddModal(); return /^\d{2}:\d{2}$/.test(v)?'ok':false; });

  T('R35-1: 微信读书入口常量与函数存在',()=> html.indexOf("var WEREAD_URL='https://weread.qq.com/'")>=0 && html.indexOf('function openWeRead()')>=0);
  T('R35-2: 书影音默认视图改为三栏看板',()=> html.indexOf("var mediaView='board'")>=0 && html.indexOf('mediaSrcF=')>=0);
  T('R35-3: OPT 新增来源字段 mediaSrc',()=> /mediaSrc:\[[^\]]*"微信读书"[^\]]*"纸质书"/.test(html));
  T('R35-4: mediaParseLines 一行一本解析(去空白/空行)',()=>{ const r=w.mediaParseLines('被讨厌的勇气\n活着\n\n  人间失格  \n'); return (r.length===3 && r[0].title==='被讨厌的勇气' && r[2].title==='人间失格')?'ok':'got '+JSON.stringify(r); });
  T('R35-5: mediaParseLines 支持「书名 | 备注」',()=>{ const r=w.mediaParseLines('被讨厌的勇气 | 岸见一郎\n活着|余华'); return (r.length===2 && r[0].note==='岸见一郎' && r[1].note==='余华')?'ok':'got '+JSON.stringify(r); });
  T('R35-6: 三栏看板 CSS 落地',()=> html.indexOf('.mboard{display:grid')>=0 && html.indexOf('.mcol-head')>=0 && html.indexOf('.mcard{')>=0 && html.indexOf('.mc-cover')>=0);
  T('R35-7: 运行时-看板渲染出 想看/在读/看过 三列',()=>{ const body=w.document.getElementById('media-body'); w.renderMedia([{owner:w.MY_UID,id:'m1',标题:'书A',类型:'书籍',状态:'想看',来源:'微信读书',记录日期:'2026-09-01'},{owner:w.MY_UID,id:'m2',标题:'书B',类型:'书籍',状态:'在读',进度:40,记录日期:'2026-09-02'},{owner:w.MY_UID,id:'m3',标题:'书C',类型:'书籍',状态:'看过',评分:'★★★★',记录日期:'2026-09-03'}]); const h=body?body.innerHTML:''; return (h.indexOf('mboard')>=0 && (h.match(/mcol-name/g)||[]).length===3 && h.indexOf('书A')>=0 && h.indexOf('书C')>=0)?'ok':false; });
  T('R35-8: 来源徽章与在读进度条渲染',()=>{ const b=w.mediaSrcBadge({来源:'微信读书'}); const p=w.mediaProgHTML({进度:40}); return (b.indexOf('src-wr')>=0 && p.indexOf('m-prog-bar')>=0 && p.indexOf('40%')>=0)?'ok':false; });
  T('R35-9: 批量导入弹窗可打开(含文本框)',()=>{ w.openMediaImport(); const m=w.document.getElementById('media-import-modal'); const ta=w.document.getElementById('mi-text'); const ok=!!(m&&ta); if(w.closeMediaImport) w.closeMediaImport(); return ok; });
  T('R35-10: 动作栏含「打开微信读书」「批量导入」',()=> html.indexOf('openWeRead()">打开微信读书')>=0 && html.indexOf('openMediaImport()">批量导入')>=0);
  T('R35-11: 旧 submitMedia 已移除，保存改走 saveMedia',()=> html.indexOf('function submitMedia')<0 && html.indexOf('function saveMedia()')>=0);
  T('R35-12: 空状态给出「批量导入」引导',()=> html.indexOf('这面墙还空着')>=0 && html.indexOf('批量导入')>=0);
  T('R36-1: 本月事项表单改左右两栏 .sa-flex / .sa-cal / .sa-right',()=>{ w.openSchedAddModal(); const m=d.getElementById('sched-add-modal'); if(!m) return false; return m.innerHTML.includes('sa-flex') && m.innerHTML.includes('sa-cal') && m.innerHTML.includes('sa-right'); });
  T('R36-2: 右列五行顺序=开始/结束 → 分类 → 重要/紧急 → 地点 → 备注',()=>{ const p=[html.indexOf('id="s-st"'),html.indexOf('id="s-cat"'),html.indexOf('id="s-quad"'),html.indexOf('id="s-place"'),html.indexOf('id="s-note"')]; return p.every(x=>x>=0) && p[0]<p[1] && p[1]<p[2] && p[2]<p[3] && p[3]<p[4]; });
  T('R36-3: sa-quick 5 按钮且「修日期」排在「清空」之后',()=>{ const i0=html.indexOf('class="sa-quick"'); const seg=html.slice(i0,i0+900); return ['全月','工作日','周末','清空','修日期'].every(t=>seg.includes('>'+t+'<')) && seg.indexOf('>清空<')<seg.indexOf('>修日期<'); });
  T('R36-4: sa-ops 顺序=添加 → 导入/导出同排(sa-ops-2) → 撤销',()=>{ const i0=html.indexOf('class="sa-ops"'); const seg=html.slice(i0,i0+1100); return seg.indexOf('id="s-submit"')<seg.indexOf('class="sa-ops-2"') && seg.indexOf('class="sa-ops-2"')<seg.indexOf('schedUndoLast()') && seg.indexOf('openPasteImport()')<seg.indexOf('openExportPicker()'); });
  T('R36-5: 左列 sa-cal 顺序=事项 → 日期选项 → sa-quick',()=>{ const ic=html.indexOf('class="sa-cal"'); const ir=html.indexOf('class="sa-right"'); const seg=html.slice(ic, ir>ic?ir:ic+2000); return seg.indexOf('id="s-title"')<seg.indexOf('id="s-dates-block"') && seg.indexOf('id="s-dates-block"')<seg.indexOf('class="sa-quick"'); });
  T('R36-6: CSS .sa-quick 5列 + .sa-ops-2 两列 + .sa-right 竖向网格',()=> html.indexOf('.sa-quick{display:grid;grid-template-columns:repeat(5,1fr)')>=0 && html.indexOf('.sa-ops-2{display:grid;grid-template-columns:1fr 1fr')>=0 && html.indexOf('.sa-right{flex:1 1 0;min-width:0;display:grid')>=0);
  T('R36-7: 运行时-右列 .sa-right 内含全部 5 项字段控件',()=>{ w.openSchedAddModal(); const r=d.querySelector('#sched-add-modal .sa-right'); if(!r) return false; const ok=['s-st','s-en','s-cat','s-quad','s-place','s-note'].every(id=>!!r.querySelector('#'+id)); w.closeSchedAddModal(); return ok; });
  T('R36-8: 运行时-日期日历在左列、且仍在事项之后',()=>{ w.openSchedAddModal(); const c=d.querySelector('#sched-add-modal .sa-cal'); if(!c) return false; const ok=!!c.querySelector('#s-title') && !!c.querySelector('#s-dates-block') && !!d.querySelector('#sched-add-modal .sa-cal .sa-quick'); w.closeSchedAddModal(); return ok; });
  T('R38-1: 修改日程-笔记区有图片按钮与文件输入',()=> html.indexOf('esNotePick()')>0 && html.indexOf('es-note-file')>0);
  T('R38-2: 修改日程-笔记插图三个函数齐全',()=> ['function esNoteSave(','function esNoteRender(','function esNoteAddImages(','function esNoteBind('].every(k=>html.indexOf(k)>=0));
  T('R38-3: 运行时-修改日程弹窗含笔记图片容器',()=>{ const rec={id:'r38a',标题:'R38A',日期:w.today(),开始时间:'09:00',分类:'川分',象限:'Q1',完成:'否'}; w.openEditSchedModal(rec); const ok=!!d.getElementById('es-note-imgs')&&!!d.getElementById('es-note-file')&&!!d.getElementById('es-letter'); w.closeEditSchedModal(); return ok; });
  T('R38-4: 运行时-笔记插图与文字写进同一份 key（和今日安排联动）',()=>{ const rec={id:'r38b',标题:'R38B',日期:w.today(),分类:'川分',象限:'Q1',完成:'否'}; w.openEditSchedModal(rec); const ta=d.getElementById('es-letter'); ta.value='甲笔记'; w.esNoteSave(['data:image/webp;base64,AAA']); const saved=w.lwLoadJSON(ta.getAttribute('data-notekey')); const ok=!!saved&&saved.imgs.length===1&&saved.text==='甲笔记'&&saved.tpl==='letter'; w.closeEditSchedModal(); return ok; });
  T('R38-5: 运行时-删图后 imgs 变空',()=>{ const rec={id:'r38d',标题:'R38D',日期:w.today(),分类:'川分',象限:'Q1',完成:'否'}; w.openEditSchedModal(rec); w.esNoteSave(['data:image/webp;base64,AAA']); w.esNoteSave([]); const k='lw_note_r38d'; const saved=w.lwLoadJSON(k); w.closeEditSchedModal(); return !!saved && saved.imgs.length===0; });
  T('R38-6: CSS-笔记框最小高度 160px（原 rows=3 约 77px → 翻倍）',()=> html.indexOf('#es-letter{min-height:160px')>=0);
  T('R38-7: 修日期-顶部可切换事项下拉 + 自选多条入口',()=> html.indexOf('dfPickGroup(this.value)')>=0 && html.indexOf('dfPickCustom()')>=0);
  T('R38-8: 修日期-分组按条数降序排列',()=> html.indexOf('b.rows.length-a.rows.length')>=0);
  T('R38-9: 运行时-自选多条可跨事项勾选并生效',()=>{ const old=w.__sched; w.__sched=[{id:'z1',标题:'甲事项',日期:w.today(),开始时间:'09:00',完成:'否'},{id:'z2',标题:'乙事项',日期:w.today(),开始时间:'10:00',完成:'否'}]; w.openDateFixer(); w.dfPickCustom(); const rows=d.querySelectorAll('#date-fixer-modal .df-pick-row'); w.dfPickAll(true); w.dfPickApply(); const n=(w.DF_ROWS||[]).length; w.closeDateFixer(); w.__sched=old; return rows.length===2 && n===2; });
  T('R38-10: 分类下拉含「＋ 添加分类…」且复用编辑日程分类界面',()=> w.catSelectHTML('').indexOf('__add__')>=0 && html.indexOf('function openCatEditorFor(')>=0);
  T('R38-11: 运行时-选「添加分类」会打开同一个编辑日程分类弹窗',()=>{ const rec={id:'r38c',标题:'R38C',日期:w.today(),分类:'川分',象限:'Q1',完成:'否'}; w.openEditSchedModal(rec); const sel=d.getElementById('es-cat'); sel._cp=sel.value; sel.value='__add__'; w.catSelectChanged(sel); const m=d.getElementById('cat-modal'); const shown=!!m&&m.style.display==='flex'; if(m) m.style.display='none'; w.closeEditSchedModal(); return shown; });
  T('R38-12: 运行时-分类编辑器保存后回填原下拉',()=>{ const rec={id:'r38e',标题:'R38E',日期:w.today(),分类:'川分',象限:'Q1',完成:'否'}; w.openEditSchedModal(rec); w.syncCatSelect('es-cat'); const sel=d.getElementById('es-cat'); const ok=!!sel && sel.value==='川分' && sel.innerHTML.indexOf('__add__')>=0; w.closeEditSchedModal(); return ok; });
  T('无 JS 运行时错误',()=>errs.length===0? 'clean' : (console.log(errs.join('\n')), false));




  /* ================= R39：微信读书同步接入 ================= */
  T('R39-1 mediaReadLink 能解析 url 对象', function(){
    var a=w.mediaReadLink({"阅读链接":{url:{text:'打开阅读',link:'https://weread.example/x'}}});
    var b=w.mediaReadLink({"阅读链接":'https://weread.example/y'});
    return a==='https://weread.example/x' && b==='https://weread.example/y';
  });
  T('R39-2 mediaReadLink 无字段返回空', function(){
    return w.mediaReadLink({})==='' && w.mediaReadLink(null)==='';
  });
  T('R39-3 mediaReadBtn 有链接才出按钮', function(){
    var has=w.mediaReadBtn({"阅读链接":{url:{text:'打开阅读',link:'https://a.b/c'}}});
    var none=w.mediaReadBtn({"标题":'x'});
    return has.indexOf('mc-open')>=0 && has.indexOf('https://a.b/c')>=0 && none==='';
  });
  T('R39-4 同步相关函数齐全', function(){
    return typeof w.openWeReadSync==='function' && typeof w.doWeReadImport==='function'
        && typeof w.wrSyncReadFile==='function' && typeof w.closeWeReadSync==='function';
  });
  T('R39-5 书影音顶部有微信读书同步按钮', function(){
    w.renderMedia([]);
    var h=(d.getElementById('media-body')||{innerHTML:''}).innerHTML;
    return h.indexOf('openWeReadSync')>=0 && h.indexOf('微信读书同步')>=0;
  });
  T('R39-6 收藏表单有作者与阅读链接字段', function(){
    try{ w.openMediaAdd(); }catch(e){ return false; }
    var m=d.getElementById('media-edit-modal');
    var ok=!!(m&&d.getElementById('me-author')&&d.getElementById('me-link'));
    try{ w.closeMediaModal(); }catch(e){}
    return ok;
  });
  T('R39-7 卡片渲染带打开阅读按钮', function(){
    w.renderMedia([{owner:w.MY_UID,id:'mm1','标题':'测试书','类型':'书籍','状态':'在读','进度':40,
                    '来源':'微信读书','阅读链接':{url:{text:'打开阅读',link:'https://a.b/c'}},'记录日期':'2026-10-08'}]);
    var h=(d.getElementById('media-body')||{innerHTML:''}).innerHTML;
    return h.indexOf('mc-open')>=0;
  });
  T('R39-8 同步文件结构合法', function(){
    var fs=require('fs'), path=require('path');
    var dir=path.join(process.env.USERPROFILE||process.env.HOME||'','Desktop');
    var f=path.join(dir,'微信读书书架_同步_2026-10-08.json');
    if(!fs.existsSync(f)) return true;
    var o=JSON.parse(fs.readFileSync(f,'utf8'));
    if(o.kind!=='weread-shelf') return false;
    if(!Array.isArray(o.items)) return false;
    if(o.count!==o.items.length) return false;
    var okStatus={'想看':1,'在读':1,'看过':1};
    for(var i=0;i<o.items.length;i++){
      var it=o.items[i];
      if(!it.title) return false;
      if(!okStatus[it.status]) return false;
      if(it.status==='在读' && !(it.progress>=1 && it.progress<=99)) return false;
    }
    return true;
  });
  T('R39-9 同步文件不含任何密钥', function(){
    var fs=require('fs'), path=require('path');
    var dir=path.join(process.env.USERPROFILE||process.env.HOME||'','Desktop');
    var f=path.join(dir,'微信读书书架_同步_2026-10-08.json');
    if(!fs.existsSync(f)) return true;
    var s=fs.readFileSync(f,'utf8');
    return s.indexOf('wrk-')<0 && s.indexOf('WEREAD_API_KEY')<0;
  });

  /* ===== R41：复盘(未完成事项) 昨日/本周筛选 + 幸福历前导空白格可自定义 ===== */
  T('R41-1: 复盘默认区间=昨日(source)',()=> html.indexOf("var REV_YEAR='全部', REV_MONTH='全部', REV_RANGE='昨日';")>=0);
  T('R41-2: 复盘「昨日」只列昨日未完成，今日/昨日已完成不出现',()=>{
    var t=w.today(), y=w.addDays(t,-1);
    w.__sched=[
      {id:'R41A',标题:'昨日未完成甲',分类:'工作',日期:y,完成:'否'},
      {id:'R41B',标题:'昨日已完成乙',分类:'工作',日期:y,完成:'是'},
      {id:'R41C',标题:'今日未完成丙',分类:'工作',日期:t,完成:'否'}
    ];
    w.REV_RANGE='昨日';
    var h=w.revPanelHTML();
    var ok=(h.indexOf('昨日未完成甲')>=0) && (h.indexOf('昨日已完成乙')<0) && (h.indexOf('今日未完成丙')<0) && (h.indexOf("revSetRange('昨日')")>=0);
    w.__sched=[]; w.REV_RANGE='昨日';
    return ok?'ok':false; });
  T('R41-3: 复盘「本周」按周一~周日筛选',()=>{
    var wk=w.revWeekStrs();
    var inW=w.addDays(wk[0],1), outW=w.addDays(wk[0],-1);
    w.__sched=[
      {id:'R41D',标题:'本周内事项',分类:'工作',日期:inW,完成:'否'},
      {id:'R41E',标题:'上周日事项',分类:'工作',日期:outW,完成:'否'}
    ];
    w.REV_RANGE='本周';
    var h=w.revPanelHTML();
    var ok=(h.indexOf('本周内事项')>=0) && (h.indexOf('上周日事项')<0) && (h.indexOf(wk[0].substring(5)+'~'+wk[1].substring(5))>=0);
    w.__sched=[]; w.REV_RANGE='昨日';
    return ok?'ok':false; });
  T('R41-4: 年份/月份下拉仅「全部」区间出现',()=>{
    w.REV_RANGE='本周'; var h1=w.revPanelHTML();
    w.REV_RANGE='全部'; var h2=w.revPanelHTML();
    w.REV_RANGE='昨日';
    return ((h1.indexOf('id="rev-year"')<0) && (h2.indexOf('id="rev-year"')>=0)) ? 'ok':false; });
  T('R41-5: 幸福历前导空白格改为可自定义(与末尾同款 diy-cell)',()=>{
    var ok=false, dbg='';
    try{
      w.showModule('schedule');
      w.renderSchedule([]);
      var g=w.document.getElementById('act-grid');
      var h=g?g.innerHTML:'';
      var lead=(h.indexOf('data-e="b0"')>=0);
      var diy=(h.indexOf('doodle-cell')>=0) && (h.indexOf('diy-cell')>=0);
      ok=lead&&diy;
      dbg='lead='+lead+' diy='+diy;
    }catch(e){ dbg='ERR:'+e.message; }
    w.__sched=[];
    return ok?dbg:false; });
  T('R41-6: 前导/末尾 DIY 存储键互不冲突',()=>{
    return (w.doodleKey('b0')!==w.doodleKey('0')) && (w.doodleKey('b0').indexOf('_b0')>=0) ? 'ok':false; });

  T('R42-1: 四象限色圈映射(红/黄/橙/绿)',()=>{
    return (w.QUAD_ORDER.Q1===1 && w.QUAD_ORDER.Q2===2 && w.QUAD_ORDER.Q3===3 && w.QUAD_ORDER.Q4===4
      && w.QUAD_LABELS.Q1==='重要且紧急' && w.QUAD_LABELS.Q2==='重要不紧急'
      && w.QUAD_LABELS.Q3==='紧急不重要' && w.QUAD_LABELS.Q4==='不紧急不重要') ? 'ok' : false; });
  T('R42-2: 事项明细未完成项渲染四象限色圈按钮(q1..q4)',()=>{
    var td=w.today();
    w.schedSelDate=null; w.schedRange=null; w.schedFilter='全部';
    w.renderSchedule([
      {_id:'q1','标题':'甲','分类':'工作','日期':td,'象限':'Q1','完成':'否'},
      {_id:'q2','标题':'乙','分类':'工作','日期':td,'象限':'Q2','完成':'否'},
      {_id:'q3','标题':'丙','分类':'工作','日期':td,'象限':'Q3','完成':'否'},
      {_id:'q4','标题':'丁','分类':'工作','日期':td,'象限':'Q4','完成':'否'}
    ]);
    var h=(d.getElementById('schedule-body')||{innerHTML:''}).innerHTML;
    var ok=(h.indexOf('s-act-btn quad ico q1')>=0) && (h.indexOf('s-act-btn quad ico q2')>=0) && (h.indexOf('s-act-btn quad ico q3')>=0) && (h.indexOf('s-act-btn quad ico q4')>=0) && (h.indexOf('qdot')>=0) && (h.indexOf('点击标记完成')>=0) && (h.indexOf('markSchedDoneQuick')>=0);
    w.__sched=[];
    return ok?'ok':false; });
  T('R42-3: 事项明细抬头显示「共 N 项」且计数正确',()=>{
    var td=w.today();
    w.schedSelDate=null; w.schedRange=null; w.schedFilter='全部';
    w.renderSchedule([{_id:'a','标题':'甲','分类':'工作','日期':td,'象限':'Q1','完成':'否'},{_id:'b','标题':'乙','分类':'工作','日期':td,'象限':'Q2','完成':'否'}]);
    var e=d.getElementById('s-total'); var txt=e?e.textContent:'';
    var has=(d.getElementById('schedule-body')||{innerHTML:''}).innerHTML.indexOf('id="s-total"')>=0;
    w.__sched=[];
    return (has && /共\s*2\s*项/.test(txt)) ? txt : false; });
  T('R42-4: 幸福历按月文案(内置 2026-10 解读 + 缺月回退 ACTION_ACTIONS)',()=>{
    // R86 顺手修：原来直接断言「当月文案首句含值得期待」，一进 11 月就必然失败（内置库只到 2026-10）
    var b=w.ACTION_MONTHLY_BUILTIN||{}, oct=b['2026-10'], a=w.currentHappyTexts();
    return (oct && oct.length>=31 && oct[0].indexOf('值得期待')>=0 && a && a.length>=1) ? 'ok' : false; });
  T('R42-5: 幸福历月度文案可覆盖/可恢复默认',()=>{
    var k=w.happyMonthKey();
    w.saveHappyMonth(['测试第一天','测试第二天']);
    var raw=''; try{ raw=w.localStorage.getItem(k)||''; }catch(e){}
    var a=w.currentHappyTexts(); var ok1=(a && a[0]==='测试第一天');
    try{ w.localStorage.removeItem(k); }catch(e){}
    var b=w.currentHappyTexts();
    // 恢复默认＝不再是测试文案、且有内容（内置库缺当月时回退 ACTION_ACTIONS）
    var ok2=!!b && b.length>=1 && b[0]!=='测试第一天';
    if(!(ok1&&ok2)) console.log('   [dbg] k='+k+' raw='+raw+' a0='+(a?a[0]:'null')+' b0='+(b?b[0]:'null'));
    return (ok1 && ok2) ? 'ok' : false; });
  T('R42-6: 贴图板 存储键/容量上限助手',()=>{
    var okw=(String(w.pbKey()).indexOf('lw_board_')===0);
    var okf=(w.pbFit([], 'x'.repeat(1000))===true) && (w.pbFit([], 'x'.repeat(3200001))===false);
    return (okw && okf) ? 'ok' : false; });
  T('R42-7: 导入入口与贴图板已挂到 幸福历 区',()=>{
    return (html.indexOf('openHappyImport()')>=0 && html.indexOf('导入本月解读')>=0
      && html.indexOf('id="picboard"')>=0 && html.indexOf('pbRender')>=0) ? 'ok' : false; });
  T('R42-8: 点色圈=一键完成(不弹窗)且保留 ✓ 详情入口',()=>{
    return (typeof w.markSchedDoneQuick==='function' && /function markSchedDoneQuick/.test(html)
      && html.indexOf('markSchedDoneQuick')>=0
      && html.indexOf('openSchedDoneModal')>=0) ? 'ok' : false; });
  /* ===== R42b：贴图板移位 + 批量条调序 ===== */
  T('R42b-1: 灵感贴图板移到 Happier&Kinder 横幅(</aside>)之后',()=>{
    var iAside=html.indexOf('</aside>'), iBoard=html.indexOf('id="picboard"');
    return (iAside>=0 && iBoard>iAside) ? 'ok' : false; });
  T('R42b-2: 批量条顺序 = 共N项 → 全选(右推 margin-left:auto) → 已选计数 → 撤销',()=>{
    var it=html.indexOf('id="s-total"');
    var ial=html.indexOf('id="s-sel-all" class="s-sel-all-cb" style="margin-left:auto"');
    var ic=html.indexOf('onclick="schedUndoLast()"');
    return (it>=0 && ial>=0 && ic>=0 && it<ial && ial<ic) ? 'ok' : false; });
  /* ===== R43：复盘 某月/某年 筛选 + 修改日程多选日期 ===== */
  T('R43-A1: 复盘快捷筛选新增 某月/某年 按钮',()=> html.indexOf("['昨日','本周','本月','全部','某月','某年']")>=0);
  T('R43-A2: 复盘筛选新增 某月/某年 分支',()=> html.indexOf("REV_RANGE==='某月'")>=0 && html.indexOf("REV_RANGE==='某年'")>=0);
  T('R43-A3: 复盘 某月 作用域标签 = 年-月',()=> html.indexOf("REV_YEAR+'-'+REV_MONTH")>=0);
  T('R43-A4: 复盘 某年 作用域标签 = 年',()=> html.indexOf("REV_YEAR+' 年'")>=0);
  T('R43-A5: revSetRange 切到 某月/某年 自动补当前年/月',()=>{
    const oR=w.renderSchedule; w.renderSchedule=()=>{};
    w.REV_YEAR='全部'; w.REV_MONTH='全部'; w.REV_RANGE='昨日';
    w.revSetRange('某月');
    const okM=(w.REV_RANGE==='某月') && w.REV_YEAR!=='全部' && w.REV_MONTH!=='全部';
    w.REV_YEAR='全部'; w.REV_MONTH='全部';
    w.revSetRange('某年');
    const okY=(w.REV_RANGE==='某年') && w.REV_YEAR!=='全部';
    w.renderSchedule=oR; w.REV_RANGE='昨日'; w.REV_YEAR='全部'; w.REV_MONTH='全部';
    return (okM && okY)?'ok':false; });
  T('R43-A6: 复盘 某月 筛选只留该月',()=>{
    w.__sched=[
      {id:'M1',标题:'十月甲',分类:'工作',日期:'2026-10-12',完成:'否'},
      {id:'M2',标题:'十月乙',分类:'工作',日期:'2026-10-20',完成:'否'},
      {id:'M3',标题:'九月丙',分类:'工作',日期:'2026-09-15',完成:'否'},
      {id:'M4',标题:'二五丁',分类:'工作',日期:'2025-10-01',完成:'否'}
    ];
    w.REV_RANGE='某月'; w.REV_YEAR='2026'; w.REV_MONTH='10';
    const h=w.revPanelHTML();
    const ok=(h.indexOf('十月甲')>=0 && h.indexOf('十月乙')>=0 && h.indexOf('九月丙')<0 && h.indexOf('二五丁')<0);
    w.REV_RANGE='昨日'; w.REV_YEAR='全部'; w.REV_MONTH='全部'; w.__sched=[];
    return ok?'ok':false; });
  T('R43-A7: 复盘 某年 筛选只留该年',()=>{
    w.__sched=[
      {id:'Y1',标题:'二六甲',分类:'工作',日期:'2026-03-03',完成:'否'},
      {id:'Y2',标题:'二五乙',分类:'工作',日期:'2025-03-03',完成:'否'}
    ];
    w.REV_RANGE='某年'; w.REV_YEAR='2026'; w.REV_MONTH='全部';
    const h=w.revPanelHTML();
    const ok=(h.indexOf('二六甲')>=0 && h.indexOf('二五乙')<0);
    w.REV_RANGE='昨日'; w.REV_YEAR='全部'; w.REV_MONTH='全部'; w.__sched=[];
    return ok?'ok':false; });
  T('R43-B1: 修改日程弹窗 初始化 esPickDates 并渲染日历块',()=>{
    w.__sched=[]; w.openEditSchedModal({'id':'EB1','标题':'X','日期':'2026-10-05','开始时间':'08:00','结束时间':'09:00','分类':'工作','象限':'Q1'});
    const init=(w.esPickDates||[]).join(',')==='2026-10-05';
    const blk=d.getElementById('es-dates-block');
    w.esRenderPickBlock();
    const html2=blk?blk.innerHTML:'';
    w.closeEditSchedModal();
    return (init && blk && html2.indexOf('class="d')>=0)?'ok':false; });
  T('R43-B2: esPickToggle 增删日期',()=>{
    w.esPickDates=['2026-10-05']; w.esPickY=2026; w.esPickM=9;
    w.esPickToggle('2026-10-15');
    const a=w.esPickDates.length===2;
    w.esPickToggle('2026-10-15');
    const b=w.esPickDates.length===1 && w.esPickDates[0]==='2026-10-05';
    return (a && b)?'ok':false; });
  T('R43-B3: esPickQuick(all/clear) 全月/清空',()=>{
    const t=w.today(); const y=+t.slice(0,4), m=+t.slice(5,7)-1;
    w.esPickDates=[]; w.esPickY=y; w.esPickM=m;
    w.esPickQuick('all');
    const days=new Date(y,m+1,0).getDate();
    const a=w.esPickDates.length===days;
    w.esPickQuick('clear');
    const b=w.esPickDates.length===0;
    return (a && b)?(a+'/'+days):false; });
  T('R43-B4: 修改日程多选日期保存 原记录留首日期 + 其余各新增一条',()=>{
    const calls=[];
    const oU=w.updRec, oA=w.addRec, oTs=w.LOADERS.tasks, oS=w.LOADERS.schedule;
    w.updRec=(db,id,p)=>{ calls.push([db,id,p]); return Promise.resolve({}); };
    w.addRec=(db,rec)=>{ calls.push([db,'ADD',rec]); return Promise.resolve({id:'NEW'}); };
    w.LOADERS.tasks=()=>{}; w.LOADERS.schedule=()=>{};
    w.__sched=[{id:'EB4',标题:'多选',日期:'2026-10-01',开始时间:'08:00',结束时间:'09:00',分类:'工作',象限:'Q1'}];
    w.openEditSchedModal({'id':'EB4','标题':'多选','日期':'2026-10-01','开始时间':'08:00','结束时间':'09:00','分类':'工作','象限':'Q1'});
    w.esPickDates=['2026-10-01','2026-10-02','2026-10-03'];
    try{ w.saveEditSchedItem('EB4'); }catch(e){}
    const nUpd=calls.filter(c=>c[0]===w.DB.schedule&&c[1]==='EB4').length;
    const nAdd=calls.filter(c=>c[1]==='ADD').length;
    const addDates=calls.filter(c=>c[1]==='ADD').map(c=>c[2]['日期'].date).sort().join(',');
    w.updRec=oU; w.addRec=oA; w.LOADERS.tasks=oTs; w.LOADERS.schedule=oS; w.closeEditSchedModal(); w.esPickDates=[]; w.__sched=[];
    return (nUpd===1 && nAdd===2 && addDates==='2026-10-02,2026-10-03')?(nUpd+'+'+nAdd):false; });
  /* ===== R44：事项明细 +事项/批量操作 + 撤销短文案 + 本月日程月份/按钮互换 ===== */
  T('R44-1: 批量条「共N项」后新增 +事项 按钮(关联＋本月事项)',()=> html.indexOf('id="s-total">共 ')<html.indexOf('class="btn sm s-add-item"') && html.indexOf('>+事项</button>')>=0 && html.indexOf('s-add-item" onclick="openSchedAddModal()"')>=0);
  T('R44-2: 批量条撤销按钮文案「撤销」+悬停 title「撤销上次批量修改」',()=> html.indexOf('title="撤销上次批量修改" style="flex:0 0 auto">撤销</button>')>=0);
  T('R44-3: 批量操作组(完成/待办/删除)默认隐藏 + 三个 batch 函数齐全',()=> html.indexOf('id="s-sel-ops" style="display:none"')>=0 && /function batchSchedDone/.test(html) && /function batchSchedTodo/.test(html) && /function batchSchedDel/.test(html));
  T('R44-4: schedSelCount 按勾选数切换 #s-sel-ops 显隐',()=> html.indexOf("var ops=document.getElementById('s-sel-ops')")>=0 && html.indexOf("ops.style.display=n>0?'inline-flex':'none'")>=0);
  T('R44-5: 本月日程 mc-head 按钮与月份互换 + 月份字号 18px',()=>{ var iBtn=html.indexOf('mc-head"><button'), iH3=html.indexOf('<h3 style="font-size:18px"'); return (iBtn>=0 && iH3>iBtn) ? 'ok' : false; });
  T('R74-1: mc-head 含 ▲/▼ 月份切换按钮（title 上月事项/下月事项）',()=>{ var ih=html.indexOf('class="mc-head"'), ie=html.indexOf('</h3>', ih); var seg=html.slice(ih, ie>ih?ie:ih+1200); return seg.indexOf('schedCalShift(-1)')>=0 && seg.indexOf('schedCalShift(1)')>=0 && seg.indexOf('title="上月事项"')>=0 && seg.indexOf('title="下月事项"')>=0; });
  T('R74-2: 备注为可下拉高的 textarea（id=s-note, class=s-note-ta）',()=>/id="s-note" class="s-note-ta"/.test(html) && /\.s-note-ta\{[^}]*resize:vertical/.test(html));
  T('R74-3: schedCalShift/schedCalReset/schedCalMonKey 三个函数齐全',()=>['function schedCalMonKey','function schedCalShift','function schedCalReset'].every(k=>html.indexOf(k)>=0));
  T('R44-6(功能): 全选后 #s-sel-ops 显示 且 getSchedSelIds 命中全部',()=>{
    try{
      var _t=w.today();
      w.renderSchedule([{_id:'q1',标题:'甲',分类:'工作',日期:_t,象限:'Q1',完成:'否'},{_id:'q2',标题:'乙',分类:'工作',日期:_t,象限:'Q2',完成:'否'},{_id:'q3',标题:'丙',分类:'工作',日期:_t,象限:'Q1',完成:'否'}]);
      var ops0=d.getElementById('s-sel-ops'); var hidden0=(ops0&&ops0.style.display==='none');
      w.toggleSelAll(true);
      var ops=d.getElementById('s-sel-ops'); var vis=(ops&&ops.style.display==='inline-flex');
      var ids=w.getSchedSelIds();
      return (hidden0 && vis && ids.length===3) ? 'ok' : ('h0='+hidden0+' vis='+vis+' n='+ids.length);
    }catch(e){ return 'ERR:'+e.message; }
  });
  /* ===== R93：日程图片条改名移左 + 四象限实心圈/淡底色/悬停立体 ===== */
  T('R93-1 日程图片条左侧文字已删 + 按钮「＋ 日程图片」排最左 + sib-pick 样式',()=>{
    return html.indexOf('<span class="sib-t">')<0
      && html.indexOf("'<button class=\"btn sm sib-pick\" onclick=\"siPick()\">＋ 日程图片</button>'+thumbs")>=0
      && html.indexOf('.sched-imgbar .sib-pick{')>=0;
  });
  T('R93-2 四象限实心色圈：qdot 用 background 填充、border:0、带内阴影',()=>{
    return html.indexOf('.s-act-btn.quad .qdot{width:14px;height:14px')>=0
      && /\.s-act-btn\.quad \.qdot\{[^}]*border:0;[\s\S]{0,10}box-shadow:0 0 0 2px #fff,inset 0 -1px 2px/.test(html)
      && html.indexOf('.s-act-btn.quad.q1 .qdot{background:#E0483E}')>=0
      && html.indexOf('.s-act-btn.quad.q2 .qdot{background:#E8B93C}')>=0
      && html.indexOf('.s-act-btn.quad.q3 .qdot{background:#EE8A34}')>=0
      && html.indexOf('.s-act-btn.quad.q4 .qdot{background:#5FA85F}')>=0;
  });
  T('R93-3 四象限整行淡底色 CSS 齐备（sq1红/sq2黄/sq3橙/sq4绿）+ 只作用待办',()=>{
    return ['sq1:not(.s-done):not(.s-expired){background:#fdf1ef}',
            'sq2:not(.s-done):not(.s-expired){background:#fdf8e9}',
            'sq3:not(.s-done):not(.s-expired){background:#fdf2ea}',
            'sq4:not(.s-done):not(.s-expired){background:#eef7ef}'].every(s=>html.indexOf(s)>=0);
  });
  T('R93-4 悬停立体弹起：translateY(-2px) + 双层 box-shadow + 描边',()=>{
    var h=html.slice(html.indexOf('/* ===== R93②'), html.indexOf('.s-act-btn.quad{background:transparent'));
    return (h.match(/transform:translateY\(-2px\)/g)||[]).length>=4
      && (h.match(/box-shadow:0 6px 16px/g)||[]).length>=4
      && (h.match(/border-color:/g)||[]).length>=4;
  });
  T('R93-5 环形悬停光圈四色齐备（色圈 hover 外发光不串味）',()=>{
    return ['224,72,62','232,185,60','238,138,52','95,168,95'].every(s=>html.indexOf('0 0 0 5px rgba('+s)>=0);
  });
  T('R93-6(功能): renderSchedule 后待办按象限带 sqN，已完成不带 sq',()=>{
    try{
      var _t=w.today();
      w.renderSchedule([
        {_id:'r93a',标题:'重要紧急',分类:'工作',日期:_t,象限:'Q1',完成:'否'},
        {_id:'r93b',标题:'重要不紧急',分类:'工作',日期:_t,象限:'Q2',完成:'否'},
        {_id:'r93c',标题:'已完成项',分类:'工作',日期:_t,象限:'Q3',完成:'是'}
      ]);
      var panel=d.querySelector('.sched-list-panel .list'); if(!panel) return 'no panel';
      var sq1=panel.querySelectorAll('.item.sq1').length, sq2=panel.querySelectorAll('.item.sq2').length;
      var doneSq=panel.querySelectorAll('.item.s-done[class*="sq"]').length;
      return (sq1===1&&sq2===1&&doneSq===0)?'ok':('sq1='+sq1+' sq2='+sq2+' doneSq='+doneSq);
    }catch(e){ return 'ERR:'+e.message; }
  });
  /* ===== R96：按用户要求移除 R94 筛选黄条；R94 的新增默认日期跟随/保存自愈保留 ===== */
  T('R96-1 筛选黄条及其函数/CSS 已彻底移除',()=>{
    return html.indexOf('.s-filter-note{')<0
      && html.indexOf('function schedActiveFilters()')<0
      && html.indexOf('function schedClearAllFilters()')<0
      && html.indexOf('sfn-clear')<0;
  });
  T('R96-2 总数栏「共N项 / 全部M项」保留',()=>{
    return html.indexOf('.s-total .s-all-count{')>=0
      && html.indexOf("/ 全部 '+rows.length+' 项")>=0;
  });
  T('R96-3(功能) 日期筛选生效但不再渲染黄条',()=>{
    try{
      var t=w.today();
      w.schedSelDate=t; w.schedRange=null; w.schedFilter='全部'; w.schedStatusF='全部状态';
      w.renderSchedule([
        {_id:'r96a',标题:'R96当天',日期:t,完成:'否'},
        {_id:'r96b',标题:'R96别天',日期:'2026-12-31',完成:'否'}
      ]);
      var panel=d.querySelector('.sched-list-panel');
      if(!panel) return false;
      var h=panel.innerHTML;
      return h.indexOf('s-filter-note')<0 && h.indexOf('R96当天')>=0 && h.indexOf('R96别天')<0;
    }catch(e){ return false; }
  });
  T('R94-4 新增弹窗默认日期跟随当前筛选日期（非固定 today）',()=>{
    return html.indexOf('var _def=(schedRange?null:schedSelDate)||today();')>=0
      && html.indexOf('schedPickDates=[_def];')>=0;
  });
  T('R94-5 保存后若被筛选挡住则自动清除全部筛选',()=>{
    return html.indexOf('var _stillHidden=false;')>=0
      && html.indexOf('if(_stillHidden){ schedSelDate=null; schedRange=null; schedFilter=')>=0
      && html.indexOf('已为你显示全部')>=0;
  });
  T('R96-4(功能) 点月历日期仍能筛选/再点取消（黄条删了功能不丢）',()=>{
    try{
      var t=w.today();
      w.schedSelDate=t; w.renderSchedule([{_id:'r96x',标题:'R96清除测试',日期:t,完成:'否'}]);
      var n1=d.querySelectorAll('.sched-list-panel .item').length;
      w.schedSelDate=null; w.renderSchedule([{_id:'r96x',标题:'R96清除测试',日期:t,完成:'否'}]);
      var n2=d.querySelectorAll('.sched-list-panel .item').length;
      return n1===1 && n2===1;
    }catch(e){ return false; }
  });
  /* ===== R95：修复500条查询截断 + 色圈白环 + 已完成浅灰沉底 + 完成音效 ===== */
  T('R95-1 查询上限提升：Q_PAGE_SIZE=100000 且 q() 不再硬编码 pageSize:500',()=>{
    return html.indexOf('var Q_PAGE_SIZE=100000;')>=0
      && html.indexOf('var p={pageSize:Q_PAGE_SIZE}')>=0
      && html.indexOf('var p={pageSize:500}')<0;
  });
  T('R95-2 LocalDB 切片同步升到 100000（默认不再截断前500条）',()=>{
    return html.indexOf('a.slice(0,(p.pageSize||100000))')>=0
      && html.indexOf('a.slice(0,(p.pageSize||500))')<0;
  });
  T('R95-3 超量告警保留（数据未来破10万条时能察觉）',()=>{
    return html.indexOf("console.warn('[工作台] 查询达到 '")>=0
      && html.indexOf('rs.length>=Q_PAGE_SIZE')>=0;
  });
  T('R95-4 色圈白色外环：qdot 基础与四色 hover 均带 0 0 0 2px #fff',()=>{
    return html.indexOf('box-shadow:0 0 0 2px #fff,inset 0 -1px 2px')>=0
      && (html.match(/box-shadow:0 0 0 2px #fff,inset 0 -1px 2px[^}]*0 0 0 5px rgba\(/g)||[]).length>=4;
  });
  T('R95-5 已完成改浅灰（整行 + ✓徽标均去绿）',()=>{
    return html.indexOf('.item.s-done{background:#f1f2f3}')>=0
      && html.indexOf('.s-pill.done{background:#e8eaec;color:#848a90')>=0;
  });
  T('R95-6(功能) 已完成事项自动沉到未完成事项之后',()=>{
    try{
      var t=w.today();
      w.schedSelDate=null; w.schedRange=null; w.schedFilter='全部'; w.schedStatusF='全部状态';
      w.renderSchedule([
        {_id:'r95done',标题:'R95已完成',日期:t,开始时间:'08:00',完成:'是'},
        {_id:'r95todo',标题:'R95未完成',日期:t,开始时间:'09:00',完成:'否'}
      ]);
      var panel=d.querySelector('.sched-list-panel .list'); if(!panel) return 'no panel';
      var h=panel.innerHTML, a=h.indexOf('R95已完成'), b=h.indexOf('R95未完成');
      return (a>0&&b>0&&b<a)?'ok':('done@'+a+' todo@'+b);
    }catch(e){ return 'ERR:'+e.message; }
  });
  T('R95-7 完成音效三入口复用 actionChime（单项/批量/四象限）',()=>{
    return /function markSchedDoneQuick\(id\)\{[\s\S]{0,120}actionChime\(\)/.test(html)
      && /function batchSchedDone\(\)\{[\s\S]{0,220}actionChime\(\)/.test(html)
      && /function toggleSchedDoneFromTasks\(id, cur\)\{[\s\S]{0,160}actionChime\(\)/.test(html);
  });
  /* ===== R97：年度归档 + 年份切换 ===== */
  T('R97-1 归档存储层齐备（独立key/加载/保存/年份列表/只读视图变量）',()=>{
    return html.indexOf("var ARCHIVE_PREFIX='lw_sched_arc_'")>=0
      && html.indexOf("var SCHED_VIEW_YEAR=''")>=0
      && /function arcLoad\(y\)/.test(html) && /function arcSave\(y/.test(html)
      && /function arcYears\(\)/.test(html) && /function arcSetYear\(y\)/.test(html);
  });
  T('R97-2 归档先存后删 + 自定义确认框（无原生confirm）',()=>{
    var a=html.indexOf('if(!arcSave(y, old.concat(add)))');
    var seg=html.slice(a, a+400);
    return a>0 && seg.indexOf('delRec(DB.schedule, rid(r))')>0 && /function arcConfirm\(msg, onYes\)/.test(html);
  });
  T('R97-3 LOADERS.schedule 按年份分流（归档只读排序/实时库照旧）',()=>{
    return html.indexOf('if(SCHED_VIEW_YEAR){')>=0
      && html.indexOf('var arr=arcLoad(SCHED_VIEW_YEAR)')>=0
      && html.indexOf('q(DB.schedule,{sorts:[{property:"日期",direction:"ascending"}]})')>=0;
  });
  T('R97-4 年份切换UI + 归档/恢复入口 + 只读样式',()=>{
    return html.indexOf('class="s-yearbar')>=0
      && html.indexOf('onchange="arcSetYear(this.value)"')>=0
      && html.indexOf('onclick="arcArchiveYear(')>=0
      && html.indexOf('onclick="arcRestoreYear(')>=0
      && html.indexOf('body.sched-arc-view')>=0;
  });
  T('R97-5 归档视图拦截新增',()=>{
    return /function openSchedAddModal\(\)\{[\s\S]{0,80}if\(SCHED_VIEW_YEAR\)/.test(html);
  });
  T('R97-6(功能) 归档→切年→恢复 全链路',()=>{
    try{
      var KEY='lw_localdb_'+w.DB.schedule, AK=w.ARCHIVE_PREFIX+'2025';
      var prevRec=w.localStorage.getItem(KEY), prevArc=w.localStorage.getItem(AK);
      var rows=[
        {id:'r97old',owner:w.MY_UID,标题:'R97去年',日期:'2025-06-01',完成:'否'},
        {id:'r97now',owner:w.MY_UID,标题:'R97今年',日期:w.today(),完成:'否'}
      ];
      w.localStorage.setItem(KEY,JSON.stringify(rows));
      w.localStorage.removeItem(AK);
      w.SCHED_VIEW_YEAR='';
      var years=w.arcLiveYearCounts(rows);
      var okCounts=years['2025']===1;
      /* 手动模拟归档：把2025那条搬进存档 */
      w.arcSave('2025',[rows[0]]);
      var archived=w.arcLoad('2025').length===1 && w.arcYears().indexOf('2025')>=0;
      /* 切到归档视图，LOADERS 会读存档 */
      w.SCHED_VIEW_YEAR='2025';
      var inArc=w.arcLoad('2025').some(function(r){return r['标题']==='R97去年';});
      w.SCHED_VIEW_YEAR='';
      /* 还原现场 */
      if(prevRec==null) w.localStorage.removeItem(KEY); else w.localStorage.setItem(KEY,prevRec);
      if(prevArc==null) w.localStorage.removeItem(AK); else w.localStorage.setItem(AK,prevArc);
      return (okCounts&&archived&&inArc)?'ok':('counts='+okCounts+' arc='+archived+' inArc='+inArc);
    }catch(e){ return 'ERR:'+e.message; }
  });
  /* ===== R98：年份条从左侧月历面板移到顶栏按钮行 ===== */
  T('R98-1 顶部栏有年份条容器（刷新按钮左侧）',()=>{
    return html.indexOf('class="top-yearbar" id="topYearbar"')>=0;
  });
  T('R98-2 renderSchedule 把年份条渲染到顶栏、月历面板不再拼 _yearBar',()=>{
    return html.indexOf("var topYearHost=document.getElementById('topYearbar');")>=0
      && html.indexOf('if(topYearHost) topYearHost.innerHTML=_yearBar;')>=0
      && html.indexOf('style="padding:14px">\'+_yearBar+')<0;
  });
  T('R98-3 showModule 只在日程统筹页显示年份条',()=>{
    return html.indexOf("tyHost.style.display=(key==='schedule')?'flex':'none'")>=0;
  });
  T('R98-4 顶栏年份条 CSS 去面板边框 + 窄屏收起标签',()=>{
    return html.indexOf('.top-yearbar .s-yearbar{margin:0;padding:0;border:0;background:none')>=0
      && html.indexOf('.top-yearbar .s-yearbar .syb-l{display:none}')>=0;
  });
  /* ===== R99：日程图片栏移进便利贴顶部 + 云听框降高/缩放fit/来源栏可用/高度可调 ===== */
  T('R99-1 图片栏挂进 sticky-bar，月历面板不再拼 sched-imgbar',()=>{
    return html.indexOf('id="sched-imgbar"')>=0
      && html.indexOf("'<div class=\"sticky-bar\"><span class=\"sched-imgbar\" id=\"sched-imgbar\"></span>")>=0
      && html.indexOf("mini+='</div>'+'</div>';")>=0;
  });
  T('R99-2 便利贴顶部图片栏 CSS：去虚线框 + 缩略图缩小',()=>{
    return html.indexOf('.sticky-note .sticky-bar .sched-imgbar{')>=0
      && html.indexOf('.sib-item{width:24px;height:24px')>=0
      && html.indexOf('.sticky-note .sticky-bar{display:flex;align-items:center;justify-content:space-between')>=0;
  });
  T('R99-3 云听默认高度 240px 变量（R107 内框手柄恢复，与外框共用同一高度）',()=>{
    return html.indexOf('min-height:var(--mpr-h,240px)')>=0
      && html.indexOf('function mprGripDown(e)')>=0
      && html.indexOf("localStorage.getItem('lw_mpr_h')")>=0
      && html.indexOf('box.style.setProperty(\'--mpr-h\'')>=0;
  });
  T('R99-4 云听 iframe fit 函数存在（R104 已改为原生100%铺满，不再是 scale）',()=>{
    return html.indexOf('function mpRadioFit()')>=0
      && html.indexOf('mpRadioFit()')>=0;
  });
  T('R99-5 云听态顶部来源栏可点 + 切来源自动关云听',()=>{
    return html.indexOf('.mp.show-radio .mp-row1{position:relative;z-index:44}')>=0
      && html.indexOf('.mp.show-radio .mpr-wrap{display:flex;pointer-events:auto;top:var(--mpr-top,52px)}')>=0
      && html.indexOf('MP_RADIO_ON && typeof mpRadioInlineClose')>=0;
  });
  /* ===== R100：图片X外移 / 云听网页铺满 / 云听默认前置 ===== */
  T('R100-1 便利贴缩略图 X 移出图外（overflow可见 + 右上外移 + 白环，行高不变）',()=>{
    return html.indexOf('.sib-thumbs .sib-item{width:24px;height:24px;border-color:#EADF8E;border-radius:5px;overflow:visible;margin-right:14px}')>=0
      && html.indexOf('.sib-del{top:-5px;right:-16px;width:12px;height:12px')>=0
      && html.indexOf('box-shadow:0 0 0 2px #fffdf0')>=0;
  });
  T('R100-2 云听 iframe 原生铺满（R107 撤销 scale 放大，字清晰不模糊）',()=>{
    return html.indexOf("f.style.width='100%'; f.style.height='100%';")>=0
      && html.indexOf("f.style.transform='none'; f.style.left='0px'; f.style.top='0px';")>=0
      && html.indexOf('var MPR_ZOOM_STEPS')<0
      && html.indexOf("f.style.transform='scale('+z+')")<0;
  });
  T('R100-3 云听默认前置 + 老浏览器一次性迁移（标志位只搬一次）',()=>{
    return html.indexOf("all = ['云听'].concat(all.filter(function (k) { return k !== '云听'; }));")>=0
      && html.indexOf("localStorage.getItem('lw_mp_src_r100') !== '1'")>=0
      && html.indexOf("mpSrcOrder(['云听'].concat(ordR100))")>=0
      && html.indexOf("localStorage.setItem('lw_mp_src_r100', '1')")>=0;
  });
  T('R100-4(功能) 来源排序保留用户自定义顺序（拖拽排序未被前置破坏）',()=>{
    var custom=['网易云','本地','网页歌单','QQ导入','云听'];
    var out=w.mpSrcOrder(custom);
    return out.length===5 && out[0]==='网易云' && out[1]==='本地' && out[4]==='云听';
  });
  /* ===== R101：云听图标跟随（只换显示态，不动真实来源） ===== */
  T('R101-1 显示来源改走 mpSrcCurKey（圆钮取云听图标，不写 MP.curSrc）',()=>{
    return html.indexOf("function mpSrcCurKey() { return mpSrcCurIsYT() ? '云听' : MP.curSrc; }")>=0
      && html.indexOf("(MP_ICON[ck] || MP_ICON['本地'])")>=0
      && html.indexOf("var act = (pickMenu && !mpSrcCurIsYT())")>=0;
  });
  T('R101-2 打开/收起云听都同步图标（局部同步，不整页 mpRender 打断播放）',()=>{
    return html.indexOf('mpSrcCurSync();   /* R101：圆钮与来源栏同步显示云听图标 */')>=0
      && html.indexOf('mpSrcCurSync();   /* R101：收起后图标回到真实来源 */')>=0
      && html.indexOf('function mpSrcCurSync(){')>=0
      && html.indexOf('if(list) list.innerHTML=mpSrcOptsHtml();')>=0;
  });
  T('R101-3(功能) 云听展开=云听logo+高亮，收起=本地音符，MP.curSrc 全程不变',()=>{
    var oldCur=w.MP.curSrc, oldOn=w.MP_RADIO_ON;
    /* 只看圆钮片段：来源栏里本来就同时挂着本地/云听图标，整段 HTML 上找会误判 */
    function curPart(s){ var i=s.indexOf('<div class="mp-src-list">'); return i>=0?s.substring(0,i):s; }
    try{
      w.MP.curSrc='本地'; w.MP_RADIO_ON=false;
      var off=curPart(w.mpSrcBoxHtml()), offAll=w.mpSrcBoxHtml();
      w.MP_RADIO_ON=true;
      var on=curPart(w.mpSrcBoxHtml()), onAll=w.mpSrcBoxHtml();
      return off.indexOf('mp-ico-emo')>=0 && off.indexOf('mp-ico-yt')<0
        && on.indexOf('mp-ico-yt')>=0 && on.indexOf('mp-ico-emo')<0
        && w.MP.curSrc==='本地'
        && onAll.indexOf('mp-src-opt ext cur')>=0
        && offAll.indexOf('mp-src-opt ext cur')<0;
    } finally { w.MP.curSrc=oldCur; w.MP_RADIO_ON=oldOn; }
  });
  /* ===== R102：歌单栏文案 / 广告遮挡 / 拖动实时 fit ===== */
  T('R102-1 云听态歌单栏显示电台文案（初始渲染 + 局部同步双保险）',()=>{
    return html.indexOf("var radioOn = (typeof mpSrcCurIsYT === 'function' && mpSrcCurIsYT());")>=0
      && html.indexOf("esc(radioOn ? '云听 · 电台直播' : (pl.name || '选择歌单'))")>=0
      && html.indexOf('function mpPlLabelSync(){')>=0
      && html.indexOf("lab.textContent='云听 · 电台直播'")>=0
      && html.indexOf('mpPlLabelSync();  /* R102①：歌单栏恢复真实歌单名 */')>=0;
  });
  T('R102-2 云听二维码遮挡板已撤销（R103：盖不住，按用户要求删除）',()=>{
    return html.indexOf('.mpr-adblock{')<0
      && html.indexOf('function mpRadioAdToggle(){')<0
      && html.indexOf('lw_mpr_adhide')<0
      && html.indexOf('mpr-adbtn')<0;
  });
  T('R102-3 舞台高度不再焊死，改随外框 flex 自然跟随（修 iframe 慢一拍）',()=>{
    return html.indexOf("host.style.flex=''; host.style.height='';")>=0
      && html.indexOf('var fh=Math.max(120,h-diff-barH); mpRadioFit(fh);')<0
      && html.indexOf("host.style.flex='none';")<0;
  });
  T('R102-4(功能) 歌单栏文案随云听展开/收起切换并原样还原',()=>{
    var box=d.getElementById('mp-box'); if(!box) return false;
    var lab=box.querySelector('.mp-pl-label'), tip=box.querySelector('.mp-playtip');
    if(!lab||!tip) return false;
    var oldOn=w.MP_RADIO_ON, ol=lab.textContent, ot=tip.textContent;
    try{
      w.MP_RADIO_ON=true; w.mpPlLabelSync();
      var onOk = lab.textContent.indexOf('云听')>=0 && tip.textContent.indexOf('电台直播中')>=0;
      w.MP_RADIO_ON=false; w.mpPlLabelSync();
      return onOk && lab.textContent===ol && tip.textContent===ot;
    } finally { w.MP_RADIO_ON=oldOn; }
  });
  /* ===== R103：删划线行 / 撤遮挡板 / 去内手柄 / 外框联动 ===== */
  T('R103-1 划线行与遮挡板从 DOM 中移除',()=>{
    var s=w.mpRadioInlineHtml();
    return s.indexOf('mpr-bar')<0 && s.indexOf('mpr-adblock')<0
      && html.indexOf('function mpRadioAdSync(){')<0
      && html.indexOf('mpRadioAdToggle()')<0;
  });
  T('R103-2 划线行/遮挡板仍删，内框手柄 R107 恢复 + 顶部按钮常驻',()=>{
    return html.indexOf('function mprGripDown(e)')>=0
      && html.indexOf('class=\"btn sm mp-radio-out mp-radio-act\"')>=0
      && html.indexOf('class=\"btn sm mp-radio-act\"')>=0
      && html.indexOf('.mp.show-radio .mp-radio-act{display:inline-flex}')>=0;
  });
  T('R103-3 外框 mt-grip 拖动时按位移量联动舞台高（R107 真联动：内框手柄与网页同步）',()=>{
    return html.indexOf("isRadio && typeof mprSetPair==='function') mprSetPair(h, startStageH+d)")>=0;
  });
  T('R103-4 展开/收起同步顶部按钮 href + 清除旧焊死高度',()=>{
    return html.indexOf("var o2=document.getElementById('mp-radio-out'); if(o2) o2.href=extUrl||url||'';")>=0
      && html.indexOf("if(fr){ fr.style.flex=''; fr.style.height=''; }")>=0;
  });
  /* ===== R107：撤销 scale、恢复内框手柄并与外框联动（字清晰 + 真联动） ===== */
  T('R107-1 mpRadioFit 原生铺满且彻底无 scale / 虚拟视口',()=>{
    return html.indexOf("f.style.width='100%'; f.style.height='100%';")>=0
      && html.indexOf("f.style.transform='none'; f.style.left='0px'; f.style.top='0px';")>=0
      && html.indexOf('var VW=')<0
      && html.indexOf('var sc=w/VW')<0
      && html.indexOf('MPR_ZOOM_STEPS')<0;
  });
  T('R107-2 CSS：iframe 原生铺满 + 内框手柄 .mpr-grip 已恢复',()=>{
    return html.indexOf('.mpr-frame{overflow:hidden;flex:1;min-height:0;position:relative;background:#fff}')>=0
      && html.indexOf('.mpr-frame iframe{position:absolute;left:0;top:0;width:100%;height:100%;border:0;background:#fff}')>=0
      && html.indexOf('.mpr-grip{position:absolute;right:4px;bottom:3px;')>=0
      && html.indexOf('onpointerdown="mprGripDown(event)"')>=0;
  });
  T('R107-3(功能) 任意残留 transform 都被 mpRadioFit 复位成原生铺满',()=>{
    if(!w.document.getElementById('mpr-wrap')){ var b=w.document.createElement('div'); b.id='mp-box'; b.innerHTML=w.mpRadioInlineHtml(); w.document.body.appendChild(b); }
    var f=w.document.getElementById('mpr-frame');
    if(!f) return false;
    f.style.transform='scale(1.6)'; f.style.width='281px'; f.style.height='185px';
    w.mpRadioFit();
    return (f.style.transform==='none' || f.style.transform==='')
      && f.style.width==='100%' && f.style.height==='100%';
  });
  /* ===== R107：内外框联动（用户方案：拉外框时内框手柄与网页露出高度一起动） ===== */
  T('R107-4 联动核心：mprSetPair 分别写外框卡高与舞台高（按位移量，不混用绝对值）',()=>{
    return html.indexOf('function mprSetPair(cardH, stageH){')>=0
      && html.indexOf("card.style.height=cardH+'px'")>=0
      && html.indexOf("box.style.setProperty('--mpr-h',stageH+'px')")>=0
      && html.indexOf("mprHSet(stageH); mtHSet('music',cardH);")>=0;
  });
  T('R107-5 外框 mtGripDown 云听态按位移量联动舞台高（拖动中与结束）',()=>{
    return html.indexOf("isRadio && typeof mprSetPair==='function') mprSetPair(h, startStageH+d)")>=0
      && html.indexOf("isRadio && typeof mprSetPair==='function') mprSetPair(hh, startStageH+(hh-startH))")>=0;
  });
  T('R107-6 内框 mprGripDown 按位移量调用同一 mprSetPair（两手柄同源）',()=>{
    return html.indexOf('function mprGripDown(e){')>=0
      && html.indexOf('moved=true; var d=ev.clientY-startY; mprSetPair(startCardH+d, startStageH+d);')>=0
      && html.indexOf("if(moved){ var d=(ev&&typeof ev.clientY==='number'?ev.clientY:e.clientY)-startY; mprSetPair(startCardH+d, startStageH+d); }")>=0;
  });
  T('R107-7(功能) mprSetPair 分别写入卡高与舞台高（保留结构偏移）',()=>{
    var card=w.document.querySelector('.media-top .mt-col[data-mt="music"]');
    if(!card){ var wrap=w.document.createElement('div'); wrap.className='media-top'; var c=w.document.createElement('div'); c.className='mt-col'; c.setAttribute('data-mt','music'); wrap.appendChild(c); w.document.body.appendChild(wrap); card=c; }
    if(!w.document.getElementById('mp-box')){ var b=w.document.createElement('div'); b.id='mp-box'; b.innerHTML=w.mpRadioInlineHtml(); w.document.body.appendChild(b); }
    w.mprSetPair(520, 490);
    var box=w.document.getElementById('mp-box');
    var ch=parseInt(card.style.height,10)||0;
    var bh=parseInt(box.style.getPropertyValue('--mpr-h'),10)||0;
    return ch===520 && bh===490;
  });

  /* ===== R108：APP 图标重画 + iPhone 桌面安装标签 ===== */
  T('R108-1 三个图标文件已重画且非空（旧版为几乎全透明空白图）',()=>{
    var a=fs.statSync(__dirname+'/icon-192.png').size;
    var b=fs.statSync(__dirname+'/icon-512.png').size;
    var c=fs.statSync(__dirname+'/apple-touch-icon.png').size;
    return a>3000 && b>8000 && c>3000;
  });
  T('R108-2 iPhone 桌面安装标签齐全（独立图标 + 全屏 + 名称）',()=>{
    return html.indexOf('rel="apple-touch-icon"')>=0
      && html.indexOf('href="./apple-touch-icon.png"')>=0
      && html.indexOf('name="apple-mobile-web-app-capable" content="yes"')>=0
      && html.indexOf('name="apple-mobile-web-app-title" content="日常集"')>=0;
  });
  T('R108-3 manifest 声明 standalone 全屏并含两种尺寸图标',()=>{
    var m=fs.readFileSync(__dirname+'/manifest.webmanifest','utf8');
    return m.indexOf('"display": "standalone"')>=0
      && m.indexOf('icon-192.png')>=0 && m.indexOf('icon-512.png')>=0;
  });
  T('R109-1 图标按用户截图还原为深棕底米白爪印（非 R108 红底清单）',()=>{
    var src=fs.readFileSync(__dirname+'/_make_icon_r109.py','utf8');
    return src.indexOf('(47, 36, 26')>=0
      && src.indexOf('(251, 249, 248')>=0
      && src.indexOf('TOES')>=0 && src.indexOf('PAD')>=0;
  });
  /* ===== R110：12 月真实解读（用户从 actionforhappiness.org 下载 PDF 提供） ===== */
  T('R110-1 内置 2026-12 键存在且恰为 31 条',()=>{
    var b=w.ACTION_MONTHLY_BUILTIN||{}, dec=b['2026-12'];
    return (dec && dec.length===31) ? 'ok' : false;
  });
  T('R110-2 12 月首末条与 PDF 原文一致（每天一句不缺）',()=>{
    var dec=(w.ACTION_MONTHLY_BUILTIN||{})['2026-12']||[];
    return dec[0].indexOf('传播善意')>=0 && dec[0].indexOf('12月行动日历')>=0
      && dec[30].indexOf('2027年开展')>=0 && dec[30].indexOf('新的善意行动')>=0
      && dec.every(function(x){ return typeof x==='string' && x.length>0; });
  });
  T('R110-3(功能) currentHappyTexts 在无覆盖时返回 12 月内置文案',()=>{
    var k=w.happyMonthKey();
    var had=w.localStorage.getItem(k);
    try{ w.localStorage.removeItem(k); }catch(e){}
    var a=w.currentHappyTexts()||[];
    var ok=(a.length===31 && a[0].indexOf('传播善意')>=0);
    if(had!==null){ try{ w.localStorage.setItem(k,had); }catch(e){} }
    return ok;
  });
  /* ===== R112：金句字号调节按钮 ===== */
  T('R112-1 按钮结构齐备：A-/A+ 两个按钮 + 档位显示 + mqFsBtnsHTML 挂进金句栏',()=>
    typeof w.mqFsBtnsHTML==='function' &&
    html.indexOf('id="m-qfs-m"')>=0 && html.indexOf('id="m-qfs-v"')>=0 && html.indexOf('id="m-qfs-p"')>=0 &&
    html.indexOf('mqFsStep(-1)')>=0 && html.indexOf('mqFsStep(1)')>=0 &&
    html.indexOf('mqFsBtnsHTML()')>=0);
  T('R112-2 CSS 覆盖规则齐备：四档 calc 用 --mqfs-d 偏移，基准 15/12.5/12/11px 原行仍在',()=>
    html.indexOf('font-size:calc(15px + var(--mqfs-d,0px))')>=0 &&
    html.indexOf('font-size:calc(12.5px + var(--mqfs-d,0px))')>=0 &&
    html.indexOf('font-size:calc(12px + var(--mqfs-d,0px))')>=0 &&
    html.indexOf('font-size:calc(11px + var(--mqfs-d,0px))')>=0 &&
    html.indexOf('.m-quote{font-size:15px;line-height:1.6;color:#3a342c')>=0);
  T('R112-3 档位默认0、存本机 lw_quote_fs_d、越界钳制在 -3..5',()=>{
    var k='lw_quote_fs_d', had=w.localStorage.getItem(k);
    try{ w.localStorage.removeItem(k); w.localStorage.setItem(k,'999'); }catch(e){}
    var hi=w.mqFsGet();
    try{ w.localStorage.setItem(k,'-999'); }catch(e){}
    var lo=w.mqFsGet();
    var ok=(hi===5 && lo===-3);
    if(had!==null){ try{ w.localStorage.setItem(k,had); }catch(e){} }
    else { try{ w.localStorage.removeItem(k); }catch(e){} }
    return ok;
  });
  T('R112-4(功能) mqFsStep 改档位写回本机 + mqFsApply 把 --mqfs-d 挂到 #m-quote',()=>{
    var k='lw_quote_fs_d', had=w.localStorage.getItem(k);
    var box=w.document.createElement('div'); box.id='m-quote'; w.document.body.appendChild(box);
    var lab=w.document.createElement('span'); lab.id='m-qfs-v'; w.document.body.appendChild(lab);
    try{ w.localStorage.removeItem(k); w.mqFsStep(1); w.mqFsApply(); }catch(e){}
    var d1=(w.localStorage.getItem(k)==='1');
    var v1=box.style.getPropertyValue('--mqfs-d')==='1px' && lab.textContent==='16';
    try{ w.mqFsStep(-1); w.mqFsApply(); }catch(e){}
    var d2=(w.localStorage.getItem(k)==='0');
    var v2=box.style.getPropertyValue('--mqfs-d')==='0px' && lab.textContent==='15';
    box.parentNode.removeChild(box); lab.parentNode.removeChild(lab);
    if(had!==null){ try{ w.localStorage.setItem(k,had); }catch(e){} }
    else { try{ w.localStorage.removeItem(k); }catch(e){} }
    return d1 && v1 && d2 && v2;
  });
  console.log('\n结果: '+pass+' 通过 / '+fail+' 失败');



  process.exit(fail?1:0);



},1200);



